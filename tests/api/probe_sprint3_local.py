"""Run one Sprint 3 scenario with a new private MySQL instance and an API-mode build."""
import argparse
from contextlib import ExitStack
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
from tempfile import TemporaryDirectory
import time
from urllib.request import urlopen


TESTS = Path(__file__).resolve().parent


def free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return str(sock.getsockname()[1])


def stop(process):
    if process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=15)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


def wait_for(process, ready, label):
    deadline = time.monotonic() + 90
    while process.poll() is None and time.monotonic() < deadline:
        try:
            if ready():
                return
        except OSError:
            pass
        time.sleep(0.5)
    raise RuntimeError(f"{label} did not start on its private port")


def check_sql_fixture(mysql):
    # These synthetic inserts only exercise the schema. The session rolls back both rows.
    results = mysql("""USE an_cu_sprint1;
        SET @r=(SELECT id FROM receivables), @u=(SELECT id FROM app_users WHERE username='demo_ketoan');
        START TRANSACTION;
        INSERT INTO receivable_payments
          (receivable_id,receipt_code,amount_vnd,paid_after_vnd,client_request_id,recorded_at_utc,recorded_by)
          VALUES (@r,'PT-QA-1',300000,300000,'qa-1',UTC_TIMESTAMP(6),@u);
        SELECT r.amount_vnd-SUM(p.amount_vnd) FROM receivables r JOIN receivable_payments p
          ON p.receivable_id=r.id GROUP BY r.id;
        INSERT INTO receivable_payments
          (receivable_id,receipt_code,amount_vnd,paid_after_vnd,client_request_id,recorded_at_utc,recorded_by)
          VALUES (@r,'PT-QA-2',190000,490000,'qa-2',UTC_TIMESTAMP(6),@u);
        SELECT r.amount_vnd-SUM(p.amount_vnd) FROM receivables r JOIN receivable_payments p
          ON p.receivable_id=r.id GROUP BY r.id;
        SELECT p.receipt_code,p.amount_vnd,p.paid_after_vnd,r.amount_vnd-p.paid_after_vnd
          FROM receivable_payments p JOIN receivables r ON r.id=p.receivable_id
          ORDER BY p.recorded_at_utc,p.id;
        ROLLBACK;
        SELECT COUNT(*) FROM receivable_payments;""").splitlines()
    if results != ["190000", "0", "PT-QA-1\t300000\t300000\t190000", "PT-QA-2\t190000\t490000\t0", "0"]:
        raise AssertionError("Unexpected MySQL fixture balances, receipt snapshots or rollback")
    print("PASS SQL fixture only | " + " | ".join(results), flush=True)


def provision_payments_database(mysql, database, account_sql, app_pwd, mode):
    # Match the payments fixture in scripts/provision-docker-demo.sh.
    for number in ("01", "02", "05", "06", "07", "08", "10", "12", "13"):
        migration = next(database.glob(number + "_*.sql")).read_text(encoding="utf-8")
        mysql(migration if number == "01" else "USE an_cu_sprint1;\n" + migration)
    payment_seed = next(database.glob("09_*.sql")).read_text(encoding="utf-8")
    mysql("USE an_cu_sprint1;\n" + account_sql + "\n" + payment_seed)
    mysql(f"CREATE USER 'ancu_s3'@'localhost' IDENTIFIED BY '{app_pwd}';"
          "GRANT SELECT ON an_cu_sprint1.* TO 'ancu_s3'@'localhost';")
    if mode in ("flow", "race"):
        mysql("GRANT UPDATE ON an_cu_sprint1.billing_period_fees TO 'ancu_s3'@'localhost';"
              "GRANT INSERT ON an_cu_sprint1.receivable_payments TO 'ancu_s3'@'localhost';"
              "GRANT INSERT ON an_cu_sprint1.payment_voids TO 'ancu_s3'@'localhost';")
    if mode == "flow":
        mysql("GRANT UPDATE ON an_cu_sprint1.billing_periods TO 'ancu_s3'@'localhost';")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("candidate", type=Path, help="checkout with current migrations, verified JAR and API-mode frontend/dist")
    parser.add_argument("--mysql-bin", type=Path, required=True, help="directory containing mysqld and mysql")
    parser.add_argument("--mode", choices=["probe", "flow", "race"], default="probe")
    args = parser.parse_args()
    candidate = args.candidate.resolve()
    jar, = (candidate / "backend/target").glob("*.jar")
    dist = candidate / "frontend/dist"
    if not (dist / "index.html").is_file():
        parser.error("build the API-mode frontend first")
    mysql_bin = args.mysql_bin.resolve()
    suffix = ".exe" if os.name == "nt" else ""
    server, client = (str(mysql_bin / (name + suffix)) for name in ("mysqld", "mysql"))
    port = free_port()
    root_pwd, app_pwd = secrets.token_hex(24), secrets.token_hex(24)
    env = {**os.environ, "S3_MYSQL_CLIENT": client, "S3_MYSQL_PORT": port, "S3_DATABASE": "an_cu_sprint1",
           "DB_USER": "ancu_s3", "DB_PASSWORD": app_pwd, "ANCU_DISPOSABLE_DEMO": "1",
           "DB_URL": f"jdbc:mysql://127.0.0.1:{port}/an_cu_sprint1?allowPublicKeyRetrieval=true&useSSL=false",
           "AN_CU_BQL_PASSWORD": secrets.token_hex(24), "AN_CU_ACCOUNTANT_PASSWORD": secrets.token_hex(24)}
    env.pop("S3_MYSQL_CONTAINER", None)

    def mysql(query):
        result = subprocess.run([client, "--no-defaults", "--protocol=TCP", "-h127.0.0.1", "-P" + port,
                                 "-uroot", "-N", "-B", "--default-character-set=utf8mb4"],
                                env={**env, "MYSQL_PWD": root_pwd}, input=query, text=True, encoding="utf-8",
                                capture_output=True, timeout=30)
        if result.returncode:
            # Do not echo SQL, which can contain account hashes or generated passwords.
            raise OSError("private mysql client failed: " + result.stderr.partition(":")[0][:80])
        return result.stdout.strip()

    with TemporaryDirectory(prefix="ancu-s3-") as tmp, ExitStack() as stack:
        folder = Path(tmp)
        data = "--datadir=" + str(folder / "data")
        subprocess.run([server, "--no-defaults", "--initialize-insecure", data], check=True)
        init = folder / "firstboot.sql"
        init.write_text(f"ALTER USER 'root'@'localhost' IDENTIFIED BY '{root_pwd}';\n", encoding="utf-8")
        db = subprocess.Popen([server, "--no-defaults", data, "--port=" + port, "--bind-address=127.0.0.1",
                               "--mysqlx=0", "--init-file=" + str(init), "--log-error=" + str(folder / "db.log")])
        stack.callback(stop, db)
        wait_for(db, lambda: mysql("SELECT 1") == "1", "MySQL")
        init.unlink()
        print("Private MySQL", mysql("SELECT VERSION()"), flush=True)
        account_sql = subprocess.check_output(["java", "-Dloader.main=com.example.backend.auth.DemoAccountSql",
                                               "-cp", str(jar), "org.springframework.boot.loader.launch.PropertiesLauncher"],
                                              env=env, text=True, encoding="utf-8")
        provision_payments_database(mysql, candidate / "database", account_sql, app_pwd, args.mode)
        web_port = free_port()
        url = env["AN_CU_API_URL"] = "http://127.0.0.1:" + web_port
        log = stack.enter_context((folder / "app.log").open("w"))
        app = subprocess.Popen(["java", "-jar", str(jar), "--server.address=127.0.0.1", "--server.port=" + web_port,
                                "--spring.web.resources.static-locations=" + dist.as_uri() + "/"],
                               env=env, stdout=log, stderr=subprocess.STDOUT)
        stack.callback(stop, app)

        def web_ready():
            with urlopen(url, timeout=2) as response:
                return response.status == 200

        wait_for(app, web_ready, "Spring Boot")
        result = subprocess.run([sys.executable, "-B", str(TESTS / "sprint3_payments.py"), "probe"], env=env)
        subprocess.run(["node", str(TESTS / "sprint3-issued-browser.mjs")], env=env, check=True)
        check_sql_fixture(mysql)
        if result.returncode == 0 and args.mode != "probe":
            result = subprocess.run([sys.executable, "-B", str(TESTS / "sprint3_payments.py"), args.mode], env=env)
        mysql("SHUTDOWN;")
        db.wait(timeout=30)
        return result.returncode


if __name__ == "__main__":
    sys.exit(main())
