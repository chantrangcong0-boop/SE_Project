"""HTTP smoke test against a freshly seeded local Sprint 2 demo DB."""

import json
import os
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen


BASE_URL = os.environ.get("ANCU_SPRINT2_URL", "http://127.0.0.1:8080").rstrip("/")
API = "/api/v1/receivables"
DEMO = {"periodId": 1, "feeTypeId": 1}


def call(path, token=None, body=None):
    headers = {"Content-Type": "application/json"} if body is not None else {}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    request = Request(BASE_URL + path, data=None if body is None else json.dumps(body).encode(), headers=headers)
    try:
        with urlopen(request, timeout=10) as response:
            return response.status, json.load(response)
    except HTTPError as error:
        with error:
            return error.code, json.load(error)


class Sprint2HttpTest(unittest.TestCase):
    def login(self, username, password_variable):
        status, body = call("/api/v1/auth/login", body={
            "username": username,
            "password": os.environ[password_variable],
        })
        self.assertEqual(status, 200)
        return body["accessToken"]

    def test_fresh_demo_issuance(self):
        self.assertEqual(os.environ.get("ANCU_DISPOSABLE_DEMO"), "1", "Use the disposable smoke-image runner.")
        parsed_url = urlsplit(BASE_URL)
        self.assertEqual(parsed_url.scheme, "http")
        self.assertIn(parsed_url.hostname, ("127.0.0.1", "localhost"))
        bql = self.login("demo_bql", "AN_CU_BQL_PASSWORD")
        accountant = self.login("demo_ketoan", "AN_CU_ACCOUNTANT_PASSWORD")
        self.assertEqual(call(API + "?periodId=1", bql), (200, []), "Requires a fresh demo seed")
        self.assertEqual(call(API + "?periodId=2", bql), (200, []), "Requires a fresh demo seed")

        status, preview = call(API + "/preview", accountant, DEMO)
        self.assertEqual(status, 200)
        self.assertEqual(preview["issues"], [])
        self.assertEqual(preview["unitPriceVnd"], 7000)
        self.assertEqual(
            [(row["apartmentCode"], row["areaM2"], row["amountVnd"]) for row in preview["items"]],
            [("A101", 70, 490000), ("A102", 62.5, 437500)],
        )
        self.assertEqual(preview["totalVnd"], 927500)
        self.assertEqual(call(API + "?periodId=1", accountant), (200, []))
        print("TC-S2-03 preview A101 70 × 7000 = 490000; no rows written")

        self.assertEqual(call(API + "/issue", body=DEMO)[0], 401)
        status, error = call(API + "/issue", bql, {"periodId": 0})
        self.assertEqual((status, error["field"]), (400, "periodId"))
        self.assertEqual(call(API + "?periodId=1", bql), (200, []))
        print("TC-S2-06/07 no session -> 401; invalid period -> 400; still zero rows")

        barrier = threading.Barrier(2, timeout=5)

        def issue(token):
            barrier.wait()
            return call(API + "/issue", token, DEMO)

        with ThreadPoolExecutor(max_workers=2) as executor:
            results = sorted(executor.map(issue, (bql, accountant)), key=lambda result: result[0])
        (first, issued), (second, conflict) = results
        self.assertEqual((first, second, conflict["code"]), (201, 409, "ALREADY_ISSUED"))
        self.assertEqual(len(issued), 2)
        row = issued[0]
        self.assertEqual((row["apartmentCode"], row["amountVnd"], row["status"]), ("A101", 490000, "UNPAID"))
        self.assertEqual(call(API + "?periodId=1", bql), (200, issued))
        self.assertEqual(call(API + "?periodId=2", accountant), (200, []))
        status, repeated = call(API + "/issue", accountant, DEMO)
        self.assertEqual((status, repeated["code"]), (409, "ALREADY_ISSUED"))
        self.assertEqual(call(API + "?periodId=1", accountant), (200, issued))
        print("TC-S2-03/04/05 persisted 2 rows; concurrent 201/409; repeat 409; records unchanged")

        status, fixed = call(API + "/issue", accountant, {"periodId": 1, "feeTypeId": 2})
        self.assertEqual(status, 201)
        self.assertEqual((fixed[0]["apartmentCode"], fixed[0]["amountVnd"], fixed[0].get("areaM2")),
                         ("A101", 120000, None))
        self.assertEqual(call(API + "/issue", bql, {"periodId": 2, "feeTypeId": 1})[0], 201)
        print("TC-S2-01/04/06 fixed 120000; both roles issued; second period independent")


if __name__ == "__main__":
    unittest.main(verbosity=2)
