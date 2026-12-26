"""Offline regressions for the exact live Portuguese watchdog entry point."""
import importlib.util
from email.message import Message
from pathlib import Path
import unittest
from urllib.error import HTTPError
from io import BytesIO
from contextlib import redirect_stdout
from io import StringIO

spec = importlib.util.spec_from_file_location(
    "probe", Path(__file__).resolve().parents[2] / "scripts/check-public-pt-discovery.py"
)
smoke = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smoke)
BASE = smoke.ORIGIN


def page(canonical, heading, content, lang="pt-BR"):
    return (f'<html lang="{lang}"><head><link rel="canonical" href="{BASE}{canonical}"></head>'
            f'<body><h1>{heading}</h1>{content}</body></html>')


HOME = page("/pt/", "Serviços de TI", '<a href="/pt/discovery/#dq">Discovery</a>')
DISCOVERY = page("/discovery/", "Discovery online gratuito",
                 '<form id="dq" method="post"><input name="industry"><input name="challenge"></form>')


class Response(BytesIO):
    def __init__(self, body, mime="text/html"):
        super().__init__(body.encode())
        self.status = 200
        self.headers = Message()
        self.headers["Content-Type"] = mime


def redirect(url, location):
    headers = Message()
    headers["Location"] = location
    raise HTTPError(url, 301, "Moved", headers, BytesIO())


class PublicPortugueseDiscoveryTest(unittest.TestCase):
    def test_good_session_is_get_only_with_fixed_same_site_routes(self):
        seen = []

        def get(req, timeout):
            self.assertEqual(req.get_method(), "GET")
            self.assertIsNone(req.data)
            self.assertIsNone(req.get_header("Authorization"))
            self.assertEqual(timeout, 10)
            seen.append(req.full_url)
            return Response(HOME if req.full_url.endswith("/pt/") else DISCOVERY)

        with redirect_stdout(StringIO()):
            smoke.probe(get)
        self.assertEqual(seen, [BASE + x for x in (smoke.HOME, smoke.DISCOVERY, smoke.ALIAS)])

    def test_exact_alias_redirect_allowed(self):
        seen = []

        def get(req, timeout):
            seen.append(req.full_url)
            if req.full_url == BASE + smoke.ALIAS:
                redirect(req.full_url, "/discovery/")
            return Response(DISCOVERY)

        self.assertEqual(smoke.fetch_html(smoke.ALIAS, get), DISCOVERY)
        self.assertEqual(seen, [BASE + smoke.ALIAS, BASE + smoke.DISCOVERY])

    def test_other_redirects_stop_before_second_request(self):
        for path, dest in [
            (smoke.HOME, "/discovery/"), (smoke.DISCOVERY, "/"),
            (smoke.ALIAS, "/discovery/?next=1"), (smoke.ALIAS, "//external.example/discovery/"),
        ]:
            with self.subTest(path=path, dest=dest):
                seen = []

                def get(req, timeout):
                    seen.append(req.full_url)
                    redirect(req.full_url, dest)

                with self.assertRaisesRegex(smoke.ProbeError, "unexpected redirect"):
                    smoke.fetch_html(path, get)
                self.assertEqual(seen, [BASE + path])

    def test_http_200_fallback_cannot_pass(self):
        for path, content in [(smoke.HOME, DISCOVERY), (smoke.ALIAS, HOME),
                              (smoke.DISCOVERY, '<title>Not Found</title>')]:
            with self.subTest(path=path):
                with self.assertRaises(smoke.ProbeError):
                    smoke.check_content(path, content)

    def test_primary_heading_and_language_required(self):
        for body in [DISCOVERY.replace("gratuito", "pago"),
                     DISCOVERY.replace("pt-BR", "en"),
                     DISCOVERY.replace("<body>", "<body><h1>Another title</h1>")]:
            with self.subTest(body=body):
                with self.assertRaises(smoke.ProbeError):
                    smoke.check_content(smoke.DISCOVERY, body)

    def test_external_fake_and_unanchored_cta_rejected(self):
        for href in ['https://external.example/pt/discovery/#dq', '/pt/discovery/',
                     '/discovery/#pricing', '/pt/discovery/?next=/foo#dq']:
            with self.subTest(href=href):
                with self.assertRaisesRegex(smoke.ProbeError, "CTA missing"):
                    smoke.check_content(smoke.HOME, HOME.replace('/pt/discovery/#dq', href))

    def test_questionnaire_must_be_real_and_unique(self):
        for invalid in ['<div id="dq"></div>', '<form id="dq" method="get"></form>',
                        '<form id="dq" method="post"></form><div id="dq"></div>',
                        '<form id="dq" method="post"></form><form id="another"></form>',
                        '<script>let template = \'<form id="dq" method="post"></form>\';</script>']:
            with self.subTest(invalid=invalid):
                with self.assertRaisesRegex(smoke.ProbeError, "questionnaire form"):
                    smoke.check_content(smoke.DISCOVERY, page("/discovery/", "Discovery gratuito", invalid))

    def test_stub_form_without_questionnaire_fields_fails(self):
        stub = DISCOVERY.replace('<input name="industry"><input name="challenge">', '')
        with self.assertRaisesRegex(smoke.ProbeError, "questionnaire fields missing"):
            smoke.check_content(smoke.DISCOVERY, stub)

    def test_bad_media_empty_oversize_and_non_200(self):
        for body, mime in [(HOME, "application/json"), ("", "text/html"),
                           ("x" * (smoke.BODY_LIMIT + 1), "text/html")]:
            with self.subTest(length=len(body), mime=mime):
                with self.assertRaises(smoke.ProbeError):
                    smoke.fetch_html(smoke.HOME, lambda r, timeout: Response(body, mime))

        def unavailable(req, timeout):
            raise HTTPError(req.full_url, 503, "Unavailable", Message(), BytesIO())

        with self.assertRaisesRegex(smoke.ProbeError, "HTTP 503"):
            smoke.fetch_html(smoke.HOME, unavailable)


if __name__ == "__main__":
    unittest.main()
