"""CLI regressions for auditing the checkout that contains the script."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

AUDITOR = Path(__file__).with_name("internal_link_audit.py")


class InternalLinkAuditTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="zion-audit-")
        self.addCleanup(temporary.cleanup)
        self.base = Path(temporary.name)
        self.repo = self.base / "checkout with spaces"
        self.script = self.repo / "scripts" / AUDITOR.name
        self.script.parent.mkdir(parents=True)
        self.script.write_bytes(AUDITOR.read_bytes())
        self.outside = self.base / "unrelated-working-directory"
        self.outside.mkdir()

    def run_audit(self, cwd=None):
        return subprocess.run(
            [sys.executable, str(self.script)],
            cwd=cwd or self.outside,
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )

    def test_audits_script_checkout_independently_of_working_directory(self):
        app = self.repo / "app"
        (app / "dedicated-route").mkdir(parents=True)
        (app / "dedicated-route" / "page.tsx").write_text(
            "export default function Page() { return null; }",
            encoding="utf-8",
        )
        (app / "page.tsx").write_text(
            '<a href="/dedicated-route/?mode=review#details">Known</a>\n'
            '<a href="/unlisted-destination/?mode=review#details">Broken</a>\n'
            '<a href="/contact/">Alias</a>\n'
            '<a href="https://example.invalid/">External</a>\n',
            encoding="utf-8",
        )
        result = self.run_audit()
        self.assertEqual(result.returncode, 0, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report["checked_files"], 1)
        self.assertEqual(report["links_found"], 3)
        self.assertEqual(report["broken_count"], 1)
        self.assertIn("/dedicated-route", report["known_routes_sample"])
        self.assertEqual(
            report["broken_links"],
            [{
                "file": str(Path("app") / "page.tsx"),
                "href": "/unlisted-destination/?mode=review#details",
                "normalized": "/unlisted-destination",
                "issue": "route_not_found",
            }],
        )
        from_repo = self.run_audit(cwd=self.repo)
        self.assertEqual(from_repo.returncode, 0, from_repo.stderr)
        self.assertEqual(json.loads(from_repo.stdout), report)

    def test_missing_app_directory_does_not_emit_a_clean_report(self):
        result = self.run_audit()
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(result.stdout, "")
        self.assertIn("Expected Next.js app directory:", result.stderr)
        self.assertIn(str(self.repo / "app"), result.stderr)

    def test_app_file_is_rejected_as_an_invalid_source(self):
        (self.repo / "app").write_text("not a directory", encoding="utf-8")
        result = self.run_audit()
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(result.stdout, "")
        self.assertIn("Expected Next.js app directory:", result.stderr)

    def test_existing_empty_app_keeps_the_report_contract(self):
        (self.repo / "app").mkdir()
        result = self.run_audit()
        self.assertEqual(result.returncode, 0, result.stderr)
        report = json.loads(result.stdout)
        self.assertEqual(report["checked_files"], 0)
        self.assertEqual(report["links_found"], 0)
        self.assertEqual(report["broken_count"], 0)
        self.assertEqual(report["broken_links"], [])
        self.assertIn("/contact", report["known_routes_sample"])


if __name__ == "__main__":
    unittest.main()
