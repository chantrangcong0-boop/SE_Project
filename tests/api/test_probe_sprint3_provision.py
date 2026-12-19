"""Checks the SQL order and scoped grants of the local Sprint 3 runner."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from probe_sprint3_local import provision_payments_database


class ProvisionPaymentsDatabaseTest(unittest.TestCase):
    def test_migrations_precede_account_and_payment_seed(self):
        order = ("01", "02", "05", "06", "07", "08", "10", "12", "13", "09")
        with TemporaryDirectory() as folder:
            database = Path(folder)
            for number in order:
                (database / (number + "_fixture.sql")).write_text(number, encoding="utf-8")
            for mode in ("probe", "flow", "race"):
                with self.subTest(mode=mode):
                    statements = []
                    provision_payments_database(statements.append, database, "ACCOUNT_SQL", "fixture-only", mode)
                    self.assertEqual(statements[:9], ["01"] + [
                        "USE an_cu_sprint1;\n" + number for number in order[1:-1]
                    ])
                    self.assertEqual(statements[9], "USE an_cu_sprint1;\nACCOUNT_SQL\n09")
                    grants = " ".join(statements[10:])
                    self.assertIn("GRANT SELECT ON an_cu_sprint1.*", grants)
                    self.assertEqual("GRANT INSERT ON an_cu_sprint1.payment_voids" in grants, mode != "probe")
                    self.assertEqual("GRANT UPDATE ON an_cu_sprint1.billing_periods" in grants, mode == "flow")


if __name__ == "__main__":
    unittest.main()
