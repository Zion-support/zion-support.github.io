"""Offline, Chromium regression tests for the five standalone supplier workbenches."""
import os
from pathlib import Path
from urllib.parse import urlsplit
import unittest

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "public"
ORIGIN = "https://ziontechgroup.com"
WORKBENCH = "/apps/supplier-quote-evidence-workbench"
GUIDE = "/apps/field-service-evidence-guide"
TAGS = {"": "en", ".pt-br": "pt-BR", ".es": "es", ".fr": "fr", ".de": "de"}
ASSETS = {
    "/assets/css/site.css", "/assets/js/supplier-quote-evidence.js",
    "/assets/js/supplier-quote-evidence-locales.js",
}
GATES = ("scope", "named", "availability", "written", "costs", "terms", "approval", "po", "zion")
OLD_SCRIPT = os.getenv("SUPPLIER_BASELINE_JS")
PATHS = {stem + suffix + ".html" for stem in (WORKBENCH, GUIDE) for suffix in TAGS}


class SupplierWorkbench(unittest.TestCase):
    def test_calculation_rendering_navigation_and_print_are_local(self):
        with sync_playwright() as playwright:
            executable_path = os.getenv("CHROMIUM")
            browser = playwright.chromium.launch(executable_path=executable_path)
            for width in (390, 1366):
                for suffix, lang in TAGS.items():
                    with self.subTest(lang=lang, width=width):
                        blocked = []
                        with browser.new_context(viewport={"width": width, "height": 768}) as context:
                            page = context.new_page()
                            use_legacy = False

                            def serve(route):
                                url = urlsplit(route.request.url)
                                if (url.netloc == urlsplit(ORIGIN).netloc
                                        and route.request.method == "GET" and url.path in PATHS | ASSETS):
                                    target = ROOT / url.path.removeprefix("/")
                                    if use_legacy and url.path == "/assets/js/supplier-quote-evidence.js":
                                        target = Path(OLD_SCRIPT)
                                    mime = {".html": "text/html", ".js": "text/javascript", ".css": "text/css"}
                                    route.fulfill(path=target, content_type=mime[target.suffix] + "; charset=utf-8")
                                else:
                                    blocked.append((route.request.method, route.request.url))
                                    route.abort()

                            page.route("**/*", serve)
                            url = ORIGIN + WORKBENCH + suffix + ".html"
                            guide = GUIDE + suffix + ".html"
                            self.assertEqual(page.goto(url).status, 200)
                            expect(page.locator("html")).to_have_attribute("lang", lang)
                            expect(page.locator('link[rel="canonical"]')).to_have_attribute("href", url)
                            for other, other_lang in TAGS.items():
                                path = WORKBENCH + other + ".html"
                                expect(page.locator(f'link[rel="alternate"][hreflang="{other_lang}"]')).to_have_attribute(
                                    "href", ORIGIN + path)
                            language_nav = page.locator("nav").filter(has=page.locator("a[hreflang]"))
                            expect(language_nav.locator('[aria-current="page"]')).to_have_attribute("hreflang", lang)
                            expect(page.locator(f'a[href="{guide}"]').first).to_be_visible()
                            page.keyboard.press("Tab")  # Skip link remains first.
                            expect(page.locator("a.skip")).to_be_focused()
                            for _ in range(6 if lang == "en" else 5):
                                page.keyboard.press("Tab")
                            link = language_nav.locator("a").nth(1)
                            expect(link).to_be_focused()
                            page.keyboard.press("Enter")
                            expect(page).to_have_url(ORIGIN + WORKBENCH + ".pt-br.html")
                            page.goto(url)

                            def fill_and_report():
                                page.locator("#currency").select_option("BRL")
                                page.locator("#a-base").fill("90.0")
                                page.locator("#a-nonrecoverable").fill("10.0")
                                page.locator("#client-tax").fill("10")
                                page.locator("#include-b").check()
                                page.locator("#b-base").fill("125")
                                page.locator('button[type="submit"]').press("Enter")
                                expect(page.locator("#export")).to_be_enabled()
                                return page.locator("#output").inner_text()

                            report = fill_and_report()
                            state = page.evaluate("""() => {
                                const row = {base:'90',travel:'0',freight:'0',nonrecoverable:'10',other:'0'};
                                return ZionQuoteEvidence.calculate(row,40,10,'BRL');
                            }""")
                            self.assertEqual([state[k] for k in ("cost","sell","clientTax","total")], [100,140,14,154])
                            self.assertEqual(state["missing"], list(GATES))
                            locale = "en-US" if lang == "en" else lang
                            for amount in (100, 140, 14, 154, 125, 175, 17.5, 192.5, 25):
                                value = page.evaluate(
                                    "([locale, n]) => new Intl.NumberFormat(locale,{style:'currency',currency:'BRL'}).format(n)",
                                    [locale, amount])
                                self.assertIn(value, report)
                            if lang == "en":
                                self.assertIn("HOLD — planning only", report)
                                self.assertIn("written client confirmation, applicable PO and separate Zion authorization", report)
                                if OLD_SCRIPT:
                                    use_legacy = True
                                    page.goto(url)
                                    previous = fill_and_report()
                                    use_legacy = False
                                    self.assertEqual(
                                        [line for line in report.splitlines() if not line.startswith("Generated: ")],
                                        [line for line in previous.splitlines() if not line.startswith("Generated: ")])
                                    page.goto(url)
                                    report = fill_and_report()
                            else:
                                copy = page.evaluate("(lang) => ZionQuoteEvidenceLocales[lang]", lang)
                                for k in ("hold", "internal", "clientTax", "authorization", "confidential"):
                                    self.assertIn(copy[k], report)
                            with page.expect_download() as downloaded:
                                page.locator("#export").press("Enter")
                            self.assertEqual(Path(downloaded.value.path()).read_text(encoding="utf-8"), report)
                            page.emulate_media(media="print")
                            expect(page.locator("#quote-form")).not_to_be_visible()
                            expect(page.locator("#output")).to_be_visible()
                            self.assertEqual(page.locator("#output").inner_text(), report)
                            page.emulate_media(media="screen")
                            for gate in GATES:
                                page.locator("#a-"+gate).check()
                            expect(page.locator("#export")).to_be_disabled()
                            page.locator('button[type="submit"]').press("Enter")
                            final_review = "All declared gates checked — final owner review still required"
                            if lang != "en":
                                final_review = copy["finalReview"]
                            self.assertIn(final_review, page.locator("#output").inner_text())
                            page.locator("#markup").fill("39")
                            page.locator('button[type="submit"]').press("Enter")
                            expect(page.locator("#export")).to_be_disabled()
                            self.assertFalse(page.locator("#markup").evaluate("(el) => el.validity.valid"))
                            if lang != "en":
                                expect(page.locator("#errors")).to_have_text(copy["errors"]["Markup must be between 40% and 500%."])
                            page.locator("#markup").fill("40")
                            page.locator("#a-base").fill("")
                            page.locator('button[type="submit"]').press("Enter")
                            expect(page.locator("#export")).to_be_disabled()
                            missing_cost = "Complete every cost field; use 0 only when confirmed not applicable."
                            expect(page.locator("#errors")).to_have_text(
                                missing_cost if lang == "en" else copy["errors"][missing_cost])
                            self.assertTrue(page.evaluate("localStorage.length === 0 && sessionStorage.length === 0"))
                            self.assertTrue(page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
                            self.assertEqual(blocked, [])
                            page.goto(ORIGIN + guide, wait_until="domcontentloaded")
                            expect(page.locator(f'a[href="{WORKBENCH}{suffix}.html"]').first).to_have_attribute(
                                "href", WORKBENCH + suffix + ".html")
            browser.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
