from backend.providers import consent_id
import json
import unittest
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient
from backend.app import app
from backend.math_worker import check, PASS, DIM, FAIL, UNKNOWN


class VerificationTests(unittest.TestCase):
    def test_supported(self):
        for eq in [r"(x+1)^2=x^2+2x+1", r"2*x+2=6\iff x=2",
                   r"\frac{d}{dx}(x^3)=3x^2", r"\int 2*x dx=x^2+C",
                   r"\lim_{x\to 0}\frac{\sin(x)}{x}=1", r"x^2|_{x=2}=4",
                   r"\begin{pmatrix}1&2\\3&4\end{pmatrix}*\begin{pmatrix}2\\1\end{pmatrix}=\begin{pmatrix}4\\10\end{pmatrix}"]:
            self.assertEqual(check(eq)["status"], PASS, eq)
        self.assertEqual(check("[N]=[kg*m/s^2]")["status"],DIM)

    def test_bad(self):
        for eq in [r"\frac{d}{dx}(x^2)=3x", r"x^2=4\iff x=2", "[J]=[kg*m/s]", "x^2|_{x=1}=3", "2+2=5"]:
            self.assertEqual(check(eq)["status"], FAIL, eq)

    def test_unknown(self):
        for eq in ["F=ma", "x=3", "x/x=1", "x**100=1", "2^99999=1",
                   "__import__('os')=0", "exp.__class__=42", r"\lim_{x\to 0}\frac{1}{x}=0"]:
            self.assertEqual(check(eq)["status"],UNKNOWN,eq)

    @patch("backend.app.complete",new_callable=AsyncMock)
    def test_retry(self, call):
        call.side_effect=[json.dumps({"answer":"$2+2=5$"}),json.dumps({"answer":"$2+2=4$"})]
        response=TestClient(app,base_url="http://localhost").post("/api/tutor",
            headers={"X-Physics-Client":"workspace","X-Physics-Consent":"tutor:"+consent_id(),"Origin":"http://localhost"},
            json={"question":"计算"})
        data=response.json()
        self.assertTrue(data["retried"])
        self.assertEqual(data["checks"][0]["status"],PASS)

    @patch("backend.app.complete",new_callable=AsyncMock)
    def test_unresolved_after_retry(self, call):
        call.return_value=json.dumps({"answer":"$2+2=5$","_verified":[{"status":PASS}]})
        response=TestClient(app,base_url="http://localhost").post("/api/tutor",
            headers={"X-Physics-Client":"workspace","X-Physics-Consent":"tutor:"+consent_id(),"Origin":"http://localhost"},
            json={"question":"计算"})
        self.assertEqual(call.await_count,2)
        self.assertEqual(response.json()["checks"][0]["status"],FAIL)
