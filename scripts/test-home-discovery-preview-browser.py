"""Offline Chromium regression for the native homepage Discovery sample.

Build the usual Pages artifact, then run:
    bash scripts/prepare-pages-out.sh
    python3 scripts/test-home-discovery-preview-browser.py out

The browser serves only files from that artifact and aborts all external or
non-GET requests. It never opens a form, submits data, or connects to production.
"""
import mimetypes
import sys
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright

ORIGIN = "https://zion-offline.test"
PATHS = {"/": "en", "/en/": "en", "/pt/": "pt-BR", "/es/": "es",
         "/fr/": "fr", "/de/": "de"}


def local_request(artifact, route):
    url = urlsplit(route.request.url)
    if route.request.method != "GET" or f"{url.scheme}://{url.netloc}" != ORIGIN:
        route.abort()
        return
    path = (artifact / unquote(url.path).lstrip("/")).resolve()
    if path.is_dir():
        path = (path / "index.html").resolve()
    if not path.is_relative_to(artifact):
        route.abort()
    elif not path.is_file():
        route.fulfill(status=404, body="Artifact route not found")
    else:
        mime = mimetypes.guess_type(path)[0] or "application/octet-stream"
        content_type = mime + "; charset=utf-8" if mime.startswith("text/") else mime
        route.fulfill(path=str(path), content_type=content_type)


def settle(page):
    page.evaluate("""async () => {
        await document.fonts.ready;
        const summary = document.querySelector('details#discovery-preview > summary');
        if (!summary) return;
        await new Promise(resolve => {
            const began = performance.now();
            let previous, stable = 0;
            function sample(now) {
                const current = summary.getBoundingClientRect().top;
                stable = current === previous ? stable + 1 : 0;
                previous = current;
                // Let initial target navigation begin, then require stable native geometry.
                if ((now - began >= 200 && stable >= 6) || now - began > 1500) resolve();
                else requestAnimationFrame(sample);
            }
            requestAnimationFrame(sample);
        });
    }""")


def inspect(page, path, language, *, mobile):
    width = 390 if mobile else 1363
    page.goto(f"{ORIGIN}{path}#discovery-preview", wait_until="load")
    settle(page)
    expect(page.locator("html")).to_have_attribute("lang", language)
    expect(page).to_have_url(f"{ORIGIN}{path}#discovery-preview")
    preview = page.locator("details#discovery-preview")
    summary = preview.locator(":scope > summary")
    expect(summary).to_have_count(1)
    expect(preview).to_have_js_property("open", False)
    geometry = summary.evaluate("""el => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const bars = [...document.querySelectorAll('header')].flatMap(header => {
            const edges = [];
            for (let node = header; node && node !== document.body; node = node.parentElement) {
                if (['fixed', 'sticky'].includes(getComputedStyle(node).position)) {
                    const rect = node.getBoundingClientRect();
                    if (rect.top <= r.top && rect.bottom > 0) edges.push(rect.bottom);
                }
            }
            return edges;
        });
        return {top: r.top, bottom: r.bottom, width: innerWidth, height: innerHeight,
                headerBottom: Math.max(0, ...bars), hittable: hit === el || el.contains(hit)};
    }""")
    assert geometry["width"] == width, (path, geometry)
    assert (geometry["headerBottom"] - 1 <= geometry["top"] < geometry["bottom"]
            <= geometry["height"] and geometry["hittable"]), (path, geometry)

    if mobile:
        summary.tap()
        expect(preview).to_have_js_property("open", True)
        expect(preview.locator("p").first).to_be_visible()
        expect(preview.locator("p").first).to_be_in_viewport()
        summary.tap()
        expect(preview).to_have_js_property("open", False)
    else:
        if not summary.evaluate("el => el === document.activeElement"):
            page.keyboard.press("Tab")
        expect(summary).to_be_focused()
        page.keyboard.press("Enter")
        expect(preview).to_have_js_property("open", True)
        expect(preview.locator("p").first).to_be_in_viewport()
        page.keyboard.press("Space")
        expect(preview).to_have_js_property("open", False)
        summary.click()
        expect(preview).to_have_js_property("open", True)
        expect(summary).to_be_focused()
        page.keyboard.press("Enter")
        expect(preview).to_have_js_property("open", False)
    expect(page).to_have_url(f"{ORIGIN}{path}#discovery-preview")
    print(f"PASS {path} {width}px: summary top={geometry['top']:.1f}; "
          f"sticky bottom={geometry['headerBottom']:.1f}; native disclosure")


def main(artifact):
    if not artifact.is_dir():
        raise SystemExit(f"Missing canonical Pages artifact: {artifact}")
    failures = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for mobile in (True, False):
            viewport = {"width": 390, "height": 640} if mobile else {"width": 1363, "height": 936}
            emulation = pw.devices["Pixel 7"] if mobile else {}
            context = browser.new_context(**{**emulation, "viewport": viewport, "service_workers": "block"})
            context.route("**/*", lambda route: local_request(artifact, route))
            for path, language in PATHS.items():
                page = context.new_page()
                page.set_default_timeout(4000)
                try:
                    inspect(page, path, language, mobile=mobile)
                except Exception as exc:
                    failures.append(f"{path} {viewport['width']}px: {exc}")
                finally:
                    page.close()
            context.close()
        browser.close()
    if failures:
        raise SystemExit("\n".join(["Discovery preview browser regressions:", *failures]))
    print("PASS 12/12 cases: six homepages, five locales, two viewports")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(f"Usage: {sys.argv[0]} PAGES_ARTIFACT_PATH")
    main(Path(sys.argv[1]).resolve())
