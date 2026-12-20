import json
import os
import re
import unittest
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener


def api_base(origin):
    match = re.fullmatch(r"https?://(127\.0\.0\.1|localhost|\[::1\])(?::([0-9]{1,5}))?/?", origin)
    if not match or (match[2] and not 1 <= int(match[2]) <= 65535):
        raise ValueError("AN_CU_API_URL must be a loopback HTTP(S) origin")
    return origin.rstrip("/") + "/api/v1"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise RuntimeError("Sprint 1 smoke does not follow redirects")


OPENER = build_opener(ProxyHandler({}), NoRedirect())
BASE_URL = api_base(os.getenv("AN_CU_API_URL", "http://127.0.0.1:8080"))
APARTMENTS = "/apartments"
ACCOUNTS = (
    ("BQL", "demo_bql", "AN_CU_BQL_PASSWORD"),
    ("ACCOUNTANT", "demo_ketoan", "AN_CU_ACCOUNTANT_PASSWORD"),
)
A101 = {"id": 101, "code": "A101", "areaM2": 70, "version": 0}


def request(method, path, *, token=None, payload=None):
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    data = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload).encode("utf-8")
    req = Request(BASE_URL + path, data=data, headers=headers, method=method)
    try:
        response = OPENER.open(req, timeout=10)
    except HTTPError as error:
        response = error
    with response:
        return response.status, json.load(response)


def incorrect_password(password):
    # Replace one character with a different ASCII character without increasing UTF-8 length.
    return ("!" if password[:1] != "!" else "?") + password[1:]


class Sprint1ApiTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        missing = [env for _, _, env in ACCOUNTS if not os.getenv(env)]
        if missing:
            raise RuntimeError("Set the demo password environment variables: " + ", ".join(missing))
        cls.tokens = {}
        for role, username, env in ACCOUNTS:
            status, response = request("POST", "/auth/login", payload={
                "username": username, "password": os.environ[env],
            })
            if status != 200:
                raise AssertionError(f"{role} login expected HTTP 200, got {status}")
            user = response.get("user", {})
            if user.get("username") != username or user.get("role") != role:
                raise AssertionError(f"Expected the demo username and role for {role}")
            token = response.get("accessToken")
            if response.get("tokenType") != "Bearer" or not token or response.get("expiresIn", 0) <= 0:
                raise AssertionError(f"Expected a valid Bearer session for {role}")
            cls.tokens[role] = token

    def assert_api_error(self, response, status, code):
        actual_status, body = response
        self.assertEqual(actual_status, status)
        self.assertEqual(body.get("code"), code)
        self.assertNotIn("accessToken", body)
        return body

    def test_ac_01_3_incorrect_password(self):
        wrong_password = incorrect_password(os.environ["AN_CU_BQL_PASSWORD"])
        response = request("POST", "/auth/login", payload={"username": "demo_bql", "password": wrong_password})
        self.assert_api_error(response, 401, "INVALID_CREDENTIALS")

    def test_ac_01_4_missing_credentials(self):
        for field in ("username", "password"):
            with self.subTest(field=field):
                payload = {"username": "demo_bql", "password": os.environ["AN_CU_BQL_PASSWORD"]}
                del payload[field]
                error = self.assert_api_error(request("POST", "/auth/login", payload=payload), 400, "VALIDATION_ERROR")
                self.assertEqual(error.get("field"), field)

    def test_ac_02_1_all_read_routes_require_login(self):
        for path in (APARTMENTS, APARTMENTS + "?code=A101", APARTMENTS + "/101", APARTMENTS + "/101/residents"):
            with self.subTest(path=path):
                self.assert_api_error(request("GET", path), 401, "UNAUTHENTICATED")

    def test_ac_02_4_accountant_write_is_denied_and_a101_is_unchanged(self):
        token = self.tokens["ACCOUNTANT"]
        path = APARTMENTS + "/101"
        before = request("GET", path, token=token)
        self.assertEqual(before, (200, A101))
        denied = request("PATCH", path, token=token, payload={"areaM2": 71.5})
        self.assert_api_error(denied, 403, "FORBIDDEN")
        self.assertEqual(request("GET", path, token=token), before)

    def test_ac_04_1_both_roles_can_list_apartments(self):
        for role, token in self.tokens.items():
            with self.subTest(role=role):
                status, apartments = request("GET", APARTMENTS, token=token)
                self.assertEqual(status, 200)
                self.assertEqual({apartment["code"] for apartment in apartments}, {"A101", "A102", "B201"})

    def test_ac_05_search_uses_full_normalized_code(self):
        expected = {"A101": [A101], " a101 ": [A101], "Z999": [], "A10": []}
        for role, token in self.tokens.items():
            for code, matches in expected.items():
                with self.subTest(role=role, code=code):
                    path = APARTMENTS + "?" + urlencode({"code": code})
                    self.assertEqual(request("GET", path, token=token), (200, matches))
        blank = request("GET", APARTMENTS + "?code=%20", token=self.tokens["BQL"])
        self.assertEqual(self.assert_api_error(blank, 400, "VALIDATION_ERROR").get("field"), "code")

    def test_ac_06_apartment_detail_and_missing_id(self):
        for role, token in self.tokens.items():
            with self.subTest(role=role):
                self.assertEqual(request("GET", APARTMENTS + "/101", token=token), (200, A101))
                missing = request("GET", APARTMENTS + "/999", token=token)
                self.assert_api_error(missing, 404, "APARTMENT_NOT_FOUND")

    def test_ac_09_residents_are_scoped_to_apartment(self):
        for role, token in self.tokens.items():
            for apartment_id, resident_ids in ((101, {1001, 1002}), (102, set()), (103, {1003})):
                with self.subTest(role=role, apartment=apartment_id):
                    status, residents = request("GET", f"{APARTMENTS}/{apartment_id}/residents", token=token)
                    self.assertEqual(status, 200)
                    self.assertEqual(len(residents), len(resident_ids))
                    self.assertEqual({resident["id"] for resident in residents}, resident_ids)
                    for resident in residents:
                        self.assertEqual(resident["apartmentId"], apartment_id)
                        self.assertTrue(resident["fullName"].strip())
            with self.subTest(role=role, apartment=999):
                missing = request("GET", APARTMENTS + "/999/residents", token=token)
                self.assert_api_error(missing, 404, "APARTMENT_NOT_FOUND")


if __name__ == "__main__":
    unittest.main(verbosity=2)
