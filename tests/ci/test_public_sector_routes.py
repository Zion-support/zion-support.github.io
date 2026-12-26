"""Fixture-only tests: no network, form POST, or production dependency."""

from contextlib import redirect_stdout
from email.message import Message
from io import BytesIO, StringIO
from urllib.error import HTTPError
from unittest import TestCase

from scripts import check_public_sector_routes as guard


HEALTH = "/solutions/healthcare/"
FINANCE = "/industries/financial-services/"
CTA = '<a href="/en/discovery/#dq">Start <strong>Free Discovery</strong></a>'
HEADINGS = {HEALTH: "Healthcare technology planning", FINANCE: "Financial services technology planning"}
COPY = {HEALTH: "Plan reliable IT for clinics and hospitals.", FINANCE: "Plan reliable IT for banks and insurers."}


class Response(BytesIO):
    status = 200

    def __init__(self, body, mime="text/html", **extra):
        super().__init__(body.encode())
        self.headers = Message()
        self.headers["Content-Type"] = mime
        for key, value in extra.items():
            self.headers[key] = value


def page(path, cta=CTA):
    return f"<main><h1>{HEADINGS[path]}</h1><p>{COPY[path]}</p>{cta}</main>"


class SectorRoutesTests(TestCase):
    def classify(self, path, body, **extra):
        with Response(body, **extra) as response:
            return guard.classify(path, response.status, response.headers, response.read())

    def test_both_routes_accept_sector_copy_and_exact_questionnaire_link(self):
        for path in (HEALTH, FINANCE):
            with self.subTest(path=path):
                self.assertEqual(self.classify(path, page(path)).code, "sector_200")

    def test_html_refresh_wins_even_over_convincing_content(self):
        for path in (HEALTH, FINANCE):
            with self.subTest(path=path):
                meta = '<head><meta content="0; url=/services/" HTTP-EQUIV=" ReFrEsH "></head>'
                self.assertEqual(self.classify(path, meta + page(path)),
                                 guard.Outcome("refresh_200", "0; url=/services/"))

    def test_header_refresh_and_http_redirect_are_distinguished(self):
        self.assertEqual(self.classify(HEALTH, page(HEALTH), Refresh="0; url=/services/").code,
                         "refresh_200")
        headers = Message()
        headers["Location"] = "/services/"

        def get(request, timeout):
            raise HTTPError(request.full_url, 302, "Found", headers, BytesIO())

        self.assertEqual(guard.probe(HEALTH, get), guard.Outcome("http_redirect", "/services/"))

    def test_generic_services_or_wrong_sector_never_passes(self):
        generic = "<main><h1>Serviços de IA e TI</h1><p>Todos os serviços.</p>" + CTA + "</main>"
        for path in (HEALTH, FINANCE):
            with self.subTest(path=path):
                self.assertEqual(self.classify(path, generic).code, "generic_200")
        self.assertEqual(self.classify(HEALTH, page(FINANCE)).code, "generic_200")
        self.assertEqual(self.classify(HEALTH, f"<main><h1>Healthcare</h1>{CTA}</main>").code,
                         "generic_200")

    def test_wrong_missing_or_navigation_only_cta_cannot_pass(self):
        false_ctas = [
            "",
            '<a href="/en/discovery/">Free Discovery</a>',
            '<a href="/en/discovery/#about">Free Discovery</a>',
            '<a href="/services/#dq">Free Discovery</a>',
            '<a href="/discovery/#dq">Free Discovery</a>',
            '<a href="/pt/discovery/#dq">Free Discovery</a>',
            '<a href="https://example.com/en/discovery/#dq">Free Discovery</a>',
            '<a href="/en/discovery/#dq">Pay for Discovery</a>',
            '<a hidden href="/en/discovery/#dq">Free Discovery</a>',
            f"<nav>{CTA}</nav>",
            f"<footer>{CTA}</footer>",
        ]
        for cta in false_ctas:
            with self.subTest(cta=cta):
                self.assertEqual(self.classify(HEALTH, page(HEALTH, cta)).code,
                                 "missing_discovery_cta")

    def test_unexpected_mime_never_passes(self):
        self.assertEqual(self.classify(HEALTH, page(HEALTH), mime="application/json").code,
                         "wrong_content_type")

    def test_public_entrypoint_gets_only_both_routes_and_reports_known_red(self):
        requests = []
        paths = [HEALTH, FINANCE]

        def get(request, timeout):
            self.assertEqual(request.get_method(), "GET")
            self.assertIsNone(request.data)
            self.assertEqual(timeout, 10)
            requests.append(request.full_url)
            return Response('<meta http-equiv="refresh" content="0;url=/services/">')

        output = StringIO()
        with redirect_stdout(output):
            self.assertEqual(guard.main(get), 0)
        self.assertEqual(requests, [guard.ORIGIN + path for path in paths])
        self.assertEqual(output.getvalue().count("refresh_200"), 2)
