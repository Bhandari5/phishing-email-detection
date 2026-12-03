"""Automated tests for the Phishing Email Detector.

Run from the project folder with:
    python -m unittest discover -s tests -v
"""
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import app  # noqa: E402

PHISHING_EMAIL = ("Dear Customer, your account has been suspended. Verify your password "
                  "immediately at http://secure-login.com to avoid closure.")
LEGIT_EMAIL = ("Hi team, attached are the notes from today's meeting. "
               "Let me know if anything is missing. Thanks, John")


class TestPreprocessing(unittest.TestCase):
    """T01-T05: text cleaning must match the notebook."""

    def test_T01_url_replaced(self):
        self.assertIn("urltoken", app.clean_text("click http://bad-site.com now"))

    def test_T02_email_address_replaced(self):
        self.assertIn("emailtoken", app.clean_text("contact support@fake.com today"))

    def test_T03_numbers_symbols_and_stop_words_removed(self):
        self.assertEqual(app.clean_text("The 2008 offer!!! is for you"), "offer")

    def test_T04_lemmatisation(self):
        self.assertEqual(app.clean_text("accounts passwords"), "account password")

    def test_T05_long_email_capped(self):
        cleaned = app.clean_text("word " * 5000)
        self.assertLessEqual(len(cleaned.split()), app.MAX_WORDS)


class TestPrediction(unittest.TestCase):
    """T06-T10: the model's output."""

    def setUp(self):
        self.client = app.app.test_client()

    def analyse(self, text):
        return self.client.post("/api/analyse", json={"email": text})

    def test_T06_phishing_email_detected(self):
        data = self.analyse(PHISHING_EMAIL).get_json()
        self.assertEqual(data["label"], "Phishing")
        self.assertGreaterEqual(data["prob"], 50)

    def test_T07_legitimate_email_detected(self):
        data = self.analyse(LEGIT_EMAIL).get_json()
        self.assertEqual(data["label"], "Legitimate")
        self.assertLess(data["prob"], 50)

    def test_T08_probability_in_range(self):
        data = self.analyse(PHISHING_EMAIL).get_json()
        self.assertTrue(0 <= data["prob"] <= 100)

    def test_T09_explanation_returned(self):
        data = self.analyse(PHISHING_EMAIL).get_json()
        self.assertTrue(len(data["words"]) > 0)
        for key in ("label", "prob", "risk", "words", "segments", "signals", "stats"):
            self.assertIn(key, data)

    def test_T10_unknown_words_handled(self):
        data = self.analyse("12345 !!! ???").get_json()
        self.assertEqual(data["stats"]["known_features"], 0)
        self.assertEqual(data["words"], [])


class TestInputValidationAndSecurity(unittest.TestCase):
    """T11-T17: invalid input and security checks (OWASP input validation)."""

    def setUp(self):
        self.client = app.app.test_client()

    def test_T11_all_pages_load(self):
        for page in ("/", "/detector", "/model", "/how-it-works", "/api-docs", "/about", "/api/health"):
            r = self.client.get(page)
            self.assertEqual(r.status_code, 200, page)
            self.assertEqual(r.headers.get("X-Content-Type-Options"), "nosniff", page)   # security headers
        self.assertEqual(self.client.get("/no-such-page").status_code, 404)

    def test_T12_empty_input_rejected(self):
        r = self.client.post("/api/analyse", json={"email": ""})
        self.assertEqual(r.status_code, 400)
        self.assertIn("error", r.get_json())

    def test_T13_whitespace_only_rejected(self):
        r = self.client.post("/api/analyse", json={"email": "   \n\t  "})
        self.assertEqual(r.status_code, 400)

    def test_T14_invalid_request_body_rejected(self):
        r = self.client.post("/api/analyse", data="not json", content_type="text/plain")
        self.assertEqual(r.status_code, 400)

    def test_T15_oversized_request_rejected(self):
        r = self.client.post("/api/analyse", json={"email": "a" * 200_000})
        self.assertEqual(r.status_code, 413)

    def test_T16_long_input_truncated(self):
        r = self.client.post("/api/analyse", json={"email": "word " * 5000})  # 25,000 characters
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.get_json()["stats"]["characters"], app.MAX_CHARS)

    def test_T17_script_injection_not_executed(self):
        payload = "<script>alert('xss')</script> verify your account"
        r = self.client.post("/api/analyse", json={"email": payload})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.mimetype, "application/json")   # returned as data, never as HTML
        self.assertNotIn(b"<script>alert", self.client.get("/").data)

    def test_T18_path_traversal_blocked(self):
        self.assertEqual(self.client.get("/figures/..%2Fapp.py").status_code, 404)
        self.assertEqual(self.client.get("/figures/not_a_chart.png").status_code, 404)


class TestWarningSigns(unittest.TestCase):
    """T19-T21: rule-based warning signs (heuristics, not machine learning)."""

    def names(self, text):
        return [s["name"] for s in app.find_signals(text)]

    def test_T19_ip_address_link_flagged(self):
        self.assertIn("Link uses a raw IP address", self.names("Log in at http://192.168.1.5/login"))

    def test_T20_shortened_link_flagged(self):
        self.assertIn("Shortened link", self.names("Pay here: https://bit.ly/abc123"))

    def test_T21_normal_email_has_no_signals(self):
        self.assertEqual(self.names(LEGIT_EMAIL), [])


if __name__ == "__main__":
    unittest.main(verbosity=2)
