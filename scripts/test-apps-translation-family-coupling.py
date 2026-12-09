#!/usr/bin/env python3
"""Exercise the actual translation workflow program with offline Git fixtures."""
import contextlib
import io
import os
from pathlib import Path
import subprocess
import textwrap
import unittest
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[1]
WORKFLOW = Path(os.environ.get(
    'COUPLING_WORKFLOW_UNDER_TEST',
    ROOT / '.github/workflows/apps-translation-family-coupling.yml',
))
TEXT = WORKFLOW.read_text(encoding='utf-8')
PROGRAM = textwrap.dedent(TEXT.split("python3 - <<'PY'\n", 1)[1].split('\n          PY', 1)[0])
PT = 'public/pt/apps/index.html'
HUBS = {PT, 'public/apps/index.html', 'public/es/apps/index.html',
        'public/fr/apps/index.html', 'public/de/apps/index.html'}
BEFORE = ('<html lang="pt-BR"><body><p>Texto preservado.</p>\n'
          '<a href="/pt/discovery/#dq">Discovery</a>\n'
          '<a class="btn" href="/pt/discovery/">Continuar</a>\n'
          '<a href="/pt/apps/">Apps</a></body></html>')
AFTER = BEFORE.replace('href="/pt/discovery/', 'href="/discovery/')
FORM = ('<html lang="pt-BR"><head>'
        '<link rel="canonical" href="https://ziontechgroup.com/discovery/">'
        '</head><body><form id="dq"></form></body></html>')


class CouplingDecisions(unittest.TestCase):
    def run_workflow(self, changed=(PT,), before=BEFORE, after=AFTER,
                     canonical=FORM, alias=FORM, event='pull_request', parents='base head'):
        sources = {
            f'HEAD^1:{PT}': before, f'HEAD:{PT}': after,
            'HEAD:public/discovery/index.html': canonical,
            'HEAD:public/pt/discovery/index.html': alias,
        }

        def git(args, *, text=False):
            if args == ['git', 'show', '-s', '--format=%P', 'HEAD']:
                return parents
            if args == ['git', 'diff', '--name-only', 'HEAD^1', 'HEAD']:
                return '\n'.join(changed)
            if args[:2] == ['git', 'show'] and len(args) == 3:
                value = sources.get(args[2])
                if value is None:
                    raise subprocess.CalledProcessError(128, args)
                self.assertFalse(text, 'Source equality must preserve original line endings')
                return value.encode('utf-8')
            self.fail(f'Unexpected command: {args}')

        output = io.StringIO()
        with patch.dict(os.environ, {'EVENT_NAME': event}), \
                patch('subprocess.check_output', side_effect=git), \
                contextlib.redirect_stdout(output):
            try:
                exec(compile(PROGRAM, str(WORKFLOW), 'exec'), {})
            except SystemExit as exc:
                return exc.code or 0, output.getvalue()
            except subprocess.CalledProcessError as exc:
                return exc.returncode, output.getvalue()
        return 0, output.getvalue()

    def test_exact_anchor_normalization_passes(self):
        code, output = self.run_workflow()
        self.assertEqual(code, 0, output)
        self.assertIn('canonical alias only', output)

    def test_all_locale_updates_still_pass(self):
        self.assertEqual(self.run_workflow(changed=HUBS, after='New translated content')[0], 0)

    def test_no_family_change_still_passes(self):
        self.assertEqual(self.run_workflow(changed=('README.md',))[0], 0)

    def test_other_partial_locale_change_still_fails(self):
        self.assertNotEqual(self.run_workflow(changed=('public/es/apps/index.html',))[0], 0)

    def test_additional_locale_change_is_not_covered_by_alias_exception(self):
        self.assertNotEqual(self.run_workflow(changed=(PT, 'public/es/apps/index.html'))[0], 0)

    def test_partial_discovery_or_operations_changes_still_fail(self):
        for path in ('public/discovery/index.html',
                     'public/apps/operations-reliability-ai-2026.html'):
            with self.subTest(path=path):
                self.assertNotEqual(self.run_workflow(changed=(PT, path))[0], 0)

    def test_text_script_and_other_url_changes_fail(self):
        for after in (AFTER.replace('Texto preservado.', 'Novo texto.'),
                      AFTER.replace('</body>', '<script>alert(1)</script></body>'),
                      AFTER.replace('href="/pt/apps/"', 'href="/es/apps/"'),
                      AFTER.replace('href="/discovery/#dq"', 'href="/en/discovery/#dq"')):
            with self.subTest(after=after):
                self.assertNotEqual(self.run_workflow(after=after)[0], 0)

    def test_href_text_inside_script_is_not_normalized(self):
        before = BEFORE.replace('</body>', '<script>const sample=\'<a href="/pt/discovery/">\';</script></body>')
        after = before.replace('href="/pt/discovery/', 'href="/discovery/')
        self.assertNotEqual(self.run_workflow(before=before, after=after)[0], 0)

    def test_href_text_inside_comment_is_not_normalized(self):
        before = BEFORE + '<!-- <a href="/pt/discovery/"> -->'
        after = before.replace('href="/pt/discovery/', 'href="/discovery/')
        self.assertNotEqual(self.run_workflow(before=before, after=after)[0], 0)

    def test_no_actual_alias_normalization_does_not_receive_exception(self):
        self.assertNotEqual(self.run_workflow(before=AFTER, after=AFTER + '\n')[0], 0)

    def test_alias_must_match_canonical_source_exactly(self):
        self.assertNotEqual(self.run_workflow(alias=FORM.replace('id="dq"', 'id="other"'))[0], 0)

    def test_alias_line_endings_must_match_exactly(self):
        self.assertNotEqual(self.run_workflow(canonical=FORM + '\n', alias=FORM + '\r\n')[0], 0)

    def test_missing_destination_fails(self):
        for missing in ({'canonical': None}, {'alias': None}):
            with self.subTest(missing=missing):
                self.assertNotEqual(self.run_workflow(**missing)[0], 0)

    def test_language_canonical_and_questionnaire_are_required(self):
        for invalid in (FORM.replace('lang="pt-BR"', 'lang="en"'),
                        FORM.replace('https://ziontechgroup.com/discovery/',
                                     'https://ziontechgroup.com/pt/discovery/'),
                        FORM.replace('<form id="dq"></form>', ''),
                        FORM.replace('</body>', '<form id="dq"></form></body>')):
            with self.subTest(invalid=invalid):
                self.assertNotEqual(self.run_workflow(canonical=invalid, alias=invalid)[0], 0)

    def test_ambiguous_git_parentage_still_fails(self):
        self.assertNotEqual(self.run_workflow(parents='one-parent')[0], 0)

    def test_duplicate_contract_attributes_are_rejected(self):
        for invalid in (FORM.replace('lang="pt-BR"', 'lang="en" lang="pt-BR"'),
                        FORM.replace('href="https://', 'href="/different/" href="https://'),
                        FORM.replace('rel="canonical"', 'rel="stylesheet" rel="canonical"'),
                        FORM.replace('id="dq"', 'id="other" id="dq"')):
            with self.subTest(invalid=invalid):
                self.assertNotEqual(self.run_workflow(canonical=invalid, alias=invalid)[0], 0)

    def test_non_pull_request_policy_is_unchanged(self):
        for event in ('push', 'workflow_dispatch'):
            with self.subTest(event=event):
                self.assertEqual(self.run_workflow(event=event, canonical=None)[0], 0)


if __name__ == '__main__':
    unittest.main()
