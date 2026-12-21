"""Sprint 3 acceptance probes for a freshly provisioned, disposable localhost stack."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import json
import os
from pathlib import Path
import subprocess
from threading import Barrier
from urllib.request import Request, urlopen
from urllib.parse import urlsplit
from uuid import uuid4

from test_sprint1 import ACCOUNTS, BASE_URL, request


FIXTURE = json.loads(Path(__file__).with_name("fixtures").joinpath("sprint3-a101.json").read_text())
STAGES = FIXTURE["stages"]


def expect(actual, expected, label):
    if actual != expected:
        raise AssertionError(f"{label}: expected {expected!r}, got {actual!r}")


def sql(query):
    # Query only the private instance explicitly named by the caller. Never print credentials.
    args = [os.getenv("S3_MYSQL_CLIENT", "mysql"), "--no-defaults", "--protocol=TCP",
            "--host=127.0.0.1", "--port=" + os.environ["S3_MYSQL_PORT"],
            "--user=" + os.environ["DB_USER"], "--batch", "--skip-column-names",
            "--default-character-set=utf8mb4", os.environ["S3_DATABASE"]]
    if container := os.getenv("S3_MYSQL_CONTAINER"):
        args = ["docker", "exec", "-i", "-e", "MYSQL_PWD", container, "mysql", *args[1:]]
    result = subprocess.run(args, input=query, capture_output=True, text=True, encoding="utf-8",
                            timeout=10, env={**os.environ, "MYSQL_PWD": os.environ["DB_PASSWORD"]})
    if result.returncode:
        raise RuntimeError("MySQL cross-check failed; check test instance, client, schema and grants")
    return [line.split("\t") for line in result.stdout.splitlines()]


def login(role):
    _, username, variable = next(a for a in ACCOUNTS if a[0] == role)
    status, body = request("POST", "/auth/login", payload={"username": username, "password": os.environ[variable]})
    expect(status, 200, f"{role} login")
    expect(body["user"]["role"], role, "role")
    return body["accessToken"]


def get(path, token):
    status, data = request("GET", path, token=token)
    expect(status, 200, f"GET {path}")
    return data


class Scenario:
    def __init__(self):
        self.sessions = {role: login(role) for role, _, _ in ACCOUNTS}
        accountant = self.sessions["ACCOUNTANT"]
        period, = [r for r in get("/billing/periods", accountant) if r["periodCode"] == FIXTURE["periodCode"]]
        self.period = int(period["id"])
        self.balances = f"/receivables/balances?periodId={self.period}"
        issued = get(f"/receivables?periodId={self.period}", accountant)
        item, = [r for r in issued if all(r[k] == FIXTURE[k] for k in ("apartmentCode", "feeCode", "periodCode"))]
        expect(item["amountVndExact"], FIXTURE["receivableAmountVndExact"], "issued amount")
        self.rid = int(item["id"])
        self.history = f"/receivables/{self.rid}/payments"
        self.original = self.snapshot()
        expect(len(self.original), 1, "DB issued snapshot")
        self.ledger(0)
        print("PASS TC-S3-01 | two logins, issued A101 490000, MySQL ledger empty")

    def snapshot(self):
        return sql(f"""SELECT r.* FROM receivables r JOIN apartments a ON a.id=r.apartment_id
            JOIN billing_periods b ON b.id=r.billing_period_id JOIN fee_types f ON f.id=r.fee_type_id
            WHERE r.id={self.rid} AND a.code='A101' AND b.period_code='2026-10'
            AND f.code='DEMO-AREA' AND r.amount_vnd=490000 AND r.status='UNPAID'""")

    def ledger(self, stage):
        expect(self.snapshot(), self.original, "issued DB snapshot")
        rows = sql(f"""SELECT p.id, p.amount_vnd, p.paid_after_vnd, p.receipt_code, u.username,
                   p.client_request_id, p.recorded_at_utc, p.recorded_by, p.note
            FROM receivable_payments p JOIN app_users u ON u.id=p.recorded_by
            WHERE p.receivable_id={self.rid} ORDER BY p.recorded_at_utc, p.id""")
        expect([r[1] for r in rows], STAGES[stage]["amounts"], "DB amounts")
        expect([r[2] for r in rows], [s["paid"] for s in STAGES[1:stage+1]], "DB cumulative amounts")
        expect([r[4] for r in rows], ["demo_ketoan"] * stage, "DB recorded by")
        return rows

    def verify(self, stage):
        rows = self.ledger(stage)
        for role, token in self.sessions.items():
            balance, = [r for r in get(self.balances, token) if r["receivableId"] == self.rid]
            for key in ("apartmentCode", "periodCode", "feeCode", "receivableAmountVndExact"):
                expect(balance[key], FIXTURE[key], role + " " + key)
            for key, expected in [("paidVndExact", "paid"), ("remainingVndExact", "remaining"),
                                  ("paymentStatus", "status")]:
                expect(balance[key], STAGES[stage][expected], role + " " + key)
            history = get(self.history, token)
            expect(len(history), stage, "history length")
            for i, (entry, row) in enumerate(zip(history, rows), 1):
                receipt = get(f"/payments/{int(row[0])}/receipt", token)
                for data in (entry, receipt):
                    for key, value in {"receivableId": self.rid, "paymentId": int(row[0]),
                                       "paymentAmountVndExact": row[1], "paidAfterVndExact": row[2],
                                       "remainingAfterVndExact": STAGES[i]["remaining"],
                                       "receiptCode": row[3], "recordedByUsername": row[4]}.items():
                        expect(data[key], value, key)
                for key in ("recordedAt", "recordedBy"):
                    expect(receipt[key], entry[key], key)
                for key in ("apartmentCode", "periodCode", "feeCode", "receivableAmountVndExact"):
                    expect(receipt[key], FIXTURE[key], key)
        expect(self.ledger(stage), rows, "read leaves ledger unchanged")
        print(f"API + MySQL | {STAGES[stage]['status']} | paid={STAGES[stage]['paid']} "
              f"remaining={STAGES[stage]['remaining']} receipts={stage}")

    def post(self, token, amount, key):
        return request("POST", self.history, token=token, payload={
            "clientRequestId": key, "amountVndExact": amount, "paymentMethod": "CASH"
        })

    def rejection(self, tc, token, amount, key, status, stage):
        before = self.ledger(stage)
        actual, data = self.post(token, amount, key)
        expect(actual, status, tc)
        code = {400: "VALIDATION_ERROR", 401: "UNAUTHENTICATED", 403: "FORBIDDEN",
                409: "DUPLICATE_PAYMENT_REQUEST" if tc == "TC-S3-07" else "PAYMENT_EXCEEDS_BALANCE"}[status]
        expect(data.get("code"), code, tc)
        self.verify(stage)
        expect(self.ledger(stage), before, tc + " saved payments")
        print(f"PASS {tc} | HTTP {status} {code} | ledger unchanged")

    def collect(self, amount, key, stage):
        status, data = self.post(self.sessions["ACCOUNTANT"], amount, key)
        expect(status, 201, "record payment")
        self.verify(stage)
        row = self.ledger(stage)[-1]
        for field, value in {"paymentId": int(row[0]), "receiptCode": row[3], "paymentAmountVndExact": amount,
                             "paymentMethod": "CASH",
                             "paidVndExact": STAGES[stage]["paid"], "remainingVndExact": STAGES[stage]["remaining"],
                             "receivableAmountVndExact": "490000", "paymentStatus": STAGES[stage]["status"]}.items():
            expect(data[field], value, "POST response " + field)
        print(f"HTTP 201 | paymentId={row[0]} receipt={row[3]} amount={amount}")

    def flow(self):
        self.verify(0)
        token = self.sessions["ACCOUNTANT"]
        revoked = login("ACCOUNTANT")
        logout = Request(BASE_URL + "/auth/logout", method="POST", headers={"Authorization": "Bearer " + revoked})
        with urlopen(logout, timeout=10) as response:
            expect(response.status, 204, "logout")
        missing_receivable = int(sql("SELECT COALESCE(MAX(id), 0) + 1 FROM receivables")[0][0])
        missing_payment = int(sql("SELECT COALESCE(MAX(id), 0) + 1 FROM receivable_payments")[0][0])
        for path in (self.balances, self.history, f"/payments/{missing_payment}/receipt"):
            for absent in (None, revoked):
                expect(request("GET", path, token=absent)[0], 401, "read without active session")
        for session in self.sessions.values():
            for path in (f"/receivables/{missing_receivable}/payments", f"/payments/{missing_payment}/receipt"):
                expect(request("GET", path, token=session)[0], 404, "missing record")
        path = f"/receivables/{missing_receivable}/payments"
        expect(request("POST", path, token=token, payload={
            "clientRequestId": str(uuid4()), "amountVndExact": "1", "paymentMethod": "CASH"
        })[0], 404, "unknown receivable")
        self.verify(0)
        print("PASS TC-S3-11 | missing records")
        for actor, status in ((None, 401), (revoked, 401), (self.sessions["BQL"], 403)):
            self.rejection("TC-S3-05", actor, "300000", str(uuid4()), status, 0)
        expect(request("POST", self.history, token=token, payload={
            "clientRequestId": str(uuid4()), "paymentMethod": "CASH"
        })[0],
               400, "TC-S3-06 missing amount")
        self.verify(0)
        for amount in ("", "0", "-1", "1.5", 1):
            self.rejection("TC-S3-06", token, amount, str(uuid4()), 400, 0)
        key = str(uuid4())
        self.collect("300000", key, 1)
        print("PASS TC-S3-02 | first payment")
        self.rejection("TC-S3-03", token, FIXTURE["overpayment"], str(uuid4()), 409, 1)
        for amount in ("300000", "1"):
            self.rejection("TC-S3-07", token, amount, key, 409, 1)
        self.collect("190000", str(uuid4()), 2)
        print("PASS TC-S3-04/09 | settled, both roles read two distinct receipts")
        self.rejection("TC-S3-03", token, "1", str(uuid4()), 409, 2)

        self.closed_period_flow()

    def closed_period_flow(self):
        accountant = self.sessions["ACCOUNTANT"]
        bql = self.sessions["BQL"]
        close = f"/billing/periods/{self.period}/close"
        expect(request("POST", close, token=accountant)[0], 403, "close denied")
        expect(request("POST", close, token=bql)[0], 200, "close")
        expect(request("POST", close, token=bql)[0], 409, "duplicate close")
        first = self.ledger(2)[0][0]
        path = f"/payments/{first}/void"
        reason = {"reason": "HT3.03 test"}
        expect(request("POST", path, token=bql, payload=reason)[0], 403, "void denied")
        status, data = request("POST", path, token=accountant, payload=reason)
        expect(status, 200, "void after close")
        expect(data["paidVndExact"], "190000", "keep second payment")
        expect(data["remainingVndExact"], "300000", "restore first payment")
        expect(request("POST", path, token=accountant, payload=reason)[0], 409, "duplicate void")
        status, data = request("POST", self.history, token=accountant, payload={
            "clientRequestId": str(uuid4()), "amountVndExact": "300000", "paymentMethod": "TRANSFER"
        })
        expect(status, 201, "recollect")
        expect(data["remainingVndExact"], "0", "settled after void")
        expect(sql("SELECT payment_method FROM receivable_payments ORDER BY id DESC LIMIT 1"),
               [["TRANSFER"]], "persisted method")
        expect(self.snapshot(), self.original, "issued snapshot unchanged")
        print("PASS HT3.03 | close, void once, preserve second payment, recollect by transfer")

    def race(self):
        self.verify(0)
        tokens = [self.sessions["ACCOUNTANT"], login("ACCOUNTANT")]
        barrier = Barrier(2, timeout=10)

        def collect(token):
            key = str(uuid4())
            barrier.wait()
            status, data = self.post(token, "300000", key)
            if status == 409:
                expect(data.get("code"), "PAYMENT_EXCEEDS_BALANCE", "race conflict")
            return status

        with ThreadPoolExecutor(max_workers=2) as pool:
            expect(sorted(pool.map(collect, tokens)), [201, 409], "concurrent statuses")
        self.verify(1)
        print("PASS TC-S3-08 | distinct sessions and keys, one payment")
        payment_id = self.ledger(1)[0][0]
        path = f"/payments/{payment_id}/void"

        def cancel(token):
            barrier.wait()
            return request("POST", path, token=token, payload={"reason": "Concurrent void"})

        with ThreadPoolExecutor(max_workers=2) as pool:
            results = dict(pool.map(cancel, tokens))
        expect(sorted(results), [200, 409], "concurrent void statuses")
        expect(results[409]["code"], "PAYMENT_ALREADY_VOIDED", "duplicate void")
        expect(results[200]["remainingVndExact"], "490000", "balance restored once")
        status, data = self.post(tokens[0], "300000", str(uuid4()))
        expect(status, 201, "payment after concurrent void")
        expect(data["remainingVndExact"], "190000", "balance after recollection")
        print("PASS HT3.03 | concurrent void, balance restored once, recollection")
        self.readings_and_issue_race()

    def readings_and_issue_race(self):
        """One role saves meter readings while the other issues the same fee: 200/201/409, never a deadlock 500."""
        bql, accountant = self.sessions["BQL"], self.sessions["ACCOUNTANT"]

        def write(path, payload, token=bql):
            status, data = request("POST", path, token=token, payload=payload)
            expect(status in (200, 201), True, f"POST {path} -> {status}")
            return data

        apartments = [row["id"] for row in get("/apartments", bql)]
        fee = write("/billing/fees", {"code": "RACE-DIEN", "name": "Race", "calculationMethod": "per_unit",
                                      "active": True})["id"]
        write(f"/billing/fees/{fee}/rates", {"unitPriceVnd": 3500, "effectiveFrom": "2020-01-01", "version": 0})
        taken = {row["periodCode"] for row in get("/billing/periods", bql)}
        today = date.today()
        months = [divmod(today.year * 12 + today.month - 1 + offset, 12) for offset in range(1, 13)]
        rounds = 0
        for year, index in months:
            code = f"{year}-{index + 1:02d}"
            if code in taken:
                continue
            following = f"{year + (index == 11)}-{(index + 1) % 12 + 1:02d}-01"
            period = write("/billing/periods", {
                "periodCode": code, "startsOn": code + "-01", "endsBefore": following,
                "fees": [{"feeTypeId": fee, "apartmentIds": apartments}]})["id"]
            path = f"/billing/periods/{period}/fees/{fee}/readings"
            values = {"readings": [{"apartmentId": item, "quantity": "9"} for item in apartments]}
            write(path, values, accountant)
            barrier = Barrier(2, timeout=10)

            def send(call):
                barrier.wait()
                return request("POST", call[0], token=call[1], payload=call[2])[0]

            with ThreadPoolExecutor(max_workers=2) as pool:
                saved, issued = pool.map(send, [
                    (path, accountant, values),
                    ("/receivables/issue", bql, {"periodId": period, "feeTypeId": fee})])
            expect(saved in (200, 409), True, f"readings during issue, {code} -> {saved}")
            expect(issued, 201, f"issue during readings, {code}")
            rounds += 1
        expect(rounds >= 8, True, f"enough race rounds ({rounds})")
        print(f"PASS readings and issue race | {rounds} rounds without a server error")

    def probe(self):
        ready = True
        for path in (self.balances, self.history):
            expect(request("GET", path)[0], 401, "anonymous read")
            for role, token in self.sessions.items():
                status = request("GET", path, token=token)[0]
                print(f"TC-S3-10 | {role} GET {path} -> {status} (expected 200)")
                ready = ready and status == 200
        self.ledger(0)
        if not ready:
            print("PENDING TC-S3-10 | authenticated read unavailable")
            return 2
        self.verify(0)
        return 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["probe", "flow", "race"])
    mode = parser.parse_args().mode
    url = urlsplit(BASE_URL)
    if os.getenv("ANCU_DISPOSABLE_DEMO") != "1" or url.scheme != "http" or url.hostname not in ("127.0.0.1", "localhost"):
        parser.error("Use an explicit disposable local Sprint 3 stack")
    scenario = Scenario()
    if mode == "probe":
        return scenario.probe()
    if mode == "flow":
        scenario.flow()
    else:
        scenario.race()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
