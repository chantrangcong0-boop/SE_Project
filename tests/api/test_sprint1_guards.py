import unittest

from test_sprint1 import NoRedirect, api_base, incorrect_password


class SmokeGuardTest(unittest.TestCase):
    def test_loopback(self):
        for url in ("http://127.0.0.1:8080", "http://localhost", "https://[::1]:65535"):
            self.assertEqual(api_base(url + "/"), url + "/api/v1")

    def test_reject_untrusted_origins(self):
        for url in ("https://example.org", "http://localhost.example.org",
                    "http://localhost@example.org", "http://localhost:0",
                    "http://localhost:65536", "http://localhost/path",
                    "http://localhost?query", "http://localhost#fragment", "file://localhost"):
            with self.assertRaises(ValueError):
                api_base(url)

    def test_no_redirect(self):
        with self.assertRaises(RuntimeError):
            NoRedirect().redirect_request(None, None, 302, "", {}, "https://example.org")

    def test_wrong_password_at_utf8_limit(self):
        for value in ("a" * 72, "!" * 72, "đ" * 36):
            wrong = incorrect_password(value)
            self.assertNotEqual(value, wrong)
            self.assertLessEqual(len(wrong.encode()), 72)


if __name__ == "__main__":
    unittest.main()
