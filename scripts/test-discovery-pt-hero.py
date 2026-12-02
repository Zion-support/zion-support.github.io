"""Regression cases for the exact Portuguese Discovery hero proof."""
import importlib.util
from pathlib import Path
import unittest

MODULE = Path(__file__).with_name('verify-discovery-pt-hero.py')
SPEC = importlib.util.spec_from_file_location('proof', MODULE)
PROOF = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PROOF)


class DiscoveryPTProofTest(unittest.TestCase):
    def setUp(self):
        self.changed = set(PROOF.PT)
        self.pages = {}
        for path in PROOF.PT:
            self.pages['base', path] = b'outside hero\n' + PROOF.OLD + b'\n<form>fixed</form>'
            self.pages['head', path] = b'outside hero\n' + PROOF.NEW + b'\n<form>fixed</form>'
        for path in PROOF.OTHER:
            page = b'<main id="main"><a href="#dq">Free</a><section>information</section>'
            self.pages['base', path] = self.pages['head', path] = page

    def valid(self):
        return PROOF.verify(self.changed, lambda ref, path: self.pages[ref, path], 'base', 'head')

    def test_exact_transition(self):
        self.assertTrue(self.valid())

    def test_no_mirror_missing(self):
        self.changed.remove(PROOF.PT[-1])
        self.assertFalse(self.valid())

    def test_mirror_content_must_match(self):
        self.pages['head', PROOF.PT[-1]] += b'\n'
        self.assertFalse(self.valid())

    def test_shared_runtime_or_form_drift_is_not_an_exception(self):
        for path in PROOF.PT:
            self.pages['head', path] += b'<script>changedRuntime()</script>'
        self.assertFalse(self.valid())

    def test_no_generator_or_new_guard_in_same_diff(self):
        for path in ('scripts/render-discovery-locales.cjs', str(MODULE.name)):
            with self.subTest(path=path):
                self.changed.add(path)
                self.assertFalse(self.valid())
                self.changed.remove(path)

    def test_other_locale_parity_even_if_claimed_unchanged(self):
        for path in PROOF.OTHER:
            with self.subTest(path=path):
                self.pages['head', path] += b'\n'
                self.assertFalse(self.valid())
                self.pages['head', path] = self.pages['base', path]

    def test_ambiguous_old_section_fails(self):
        for path in PROOF.PT:
            self.pages['base', path] += PROOF.OLD
        self.assertFalse(self.valid())

    def test_another_locale_with_chips_requires_review(self):
        path = PROOF.OTHER[0]
        page = self.pages['base', path].replace(b'<section>', b'<p class="chips">Paid</p><section>')
        self.pages['base', path] = self.pages['head', path] = page
        self.assertFalse(self.valid())


if __name__ == '__main__':
    unittest.main()
