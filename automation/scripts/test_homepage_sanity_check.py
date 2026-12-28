"""Offline CLI-contract checks for the homepage sanity probe."""

import contextlib
import io
from pathlib import Path
import runpy
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import requests


SCRIPT = Path(__file__).with_name("homepage_sanity_check.py")
HOMEPAGE = "https://ziontechgroup.com"
HEALTHY_PAGE = """
<!DOCTYPE html><html lang="pt-BR"><head><title>Zion Tech Group</title></head>
<body><main><h1>Suporte de TI</h1><p>Atendimento em todo o Brasil.</p></main></body></html>
"""


class HomepageSanityCheckTest(unittest.TestCase):
    def assert_probe(self, status, html, expected_exit, expected_message, error=None):
        with (
            patch("requests.Session") as session,
            contextlib.redirect_stdout(io.StringIO()) as output,
            self.assertRaises(SystemExit) as exc,
        ):
            get = session.return_value.get
            get.return_value = SimpleNamespace(
                status_code=status, text=html, url=HOMEPAGE,
                headers={"Content-Type": "text/html"},
            )
            get.side_effect = error
            runpy.run_path(str(SCRIPT), run_name="__main__")

        get.assert_called_once_with(HOMEPAGE, timeout=15, allow_redirects=True)
        self.assertEqual(exc.exception.code, expected_exit, output.getvalue())
        self.assertIn(expected_message, output.getvalue())
        self.assertEqual("Homepage OK" in output.getvalue(), expected_exit == 0)

    def test_healthy_localized_page(self):
        self.assert_probe(200, HEALTHY_PAGE, 0, "Homepage OK")

    def test_unexpected_http_responses(self):
        for status in (201, 204, 302, 401, 403, 429):
            with self.subTest(status=status):
                self.assert_probe(status, HEALTHY_PAGE, 1, f"UNEXPECTED HTTP STATUS ({status})")

    def test_not_found_preserves_diagnostic(self):
        self.assert_probe(404, "", 1, "PAGE NOT FOUND (404)")

    def test_server_error_preserves_diagnostic(self):
        self.assert_probe(503, "<body>Application error</body>", 1, "SERVER ERROR (status 503)")

    def test_build_fallback_preserves_diagnostic(self):
        self.assert_probe(200, "<body>Build failed</body>", 1, "BUILD-FAILED FALLBACK DETECTED")

    def test_suspicious_title_preserves_diagnostic(self):
        html = HEALTHY_PAGE.replace("Zion Tech Group", "Error at Zion")
        self.assert_probe(200, html, 1, "Suspicious title on 200 response")

    def test_missing_or_empty_title(self):
        for title in ("", "<title></title>", "<title> &nbsp; </title>"):
            with self.subTest(title=title):
                html = HEALTHY_PAGE.replace("<title>Zion Tech Group</title>", title)
                self.assert_probe(200, html, 1, "MISSING OR EMPTY PAGE TITLE")

    def test_missing_or_empty_body(self):
        for body in (
            "",
            "<body></body>",
            "<body> &nbsp; <!-- note --><script>renderApp()</script><style>p{color:red}</style></body>",
            "<body><template>Not rendered</template><noscript>Enable JavaScript</noscript></body>",
            "<body><section hidden>Hidden text<span hidden>Nested</span></section></body>",
            "<body hidden>Hidden body</body>",
        ):
            with self.subTest(body=body):
                html = f"<html><head><title>Zion Tech Group</title></head>{body}</html>"
                self.assert_probe(200, html, 1, "NO VISIBLE PAGE BODY TEXT")

    def test_connection_failure_preserves_exit_code(self):
        self.assert_probe(
            None, "", 2, "Cannot reach homepage", error=requests.exceptions.Timeout("fixture"),
        )


if __name__ == "__main__":
    unittest.main()
