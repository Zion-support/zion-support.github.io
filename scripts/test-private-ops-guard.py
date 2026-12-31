#!/usr/bin/env python3
"""Synthetic fixtures for the public-ops publication boundary."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
import shutil
import subprocess
import os
import json

spec = importlib.util.spec_from_file_location("privacy_guard", Path(__file__).with_name("assert-no-private-ops.py"))
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)


class GuardTests(unittest.TestCase):
    def fixture(self, rel, blocked):
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / rel
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text("synthetic fixture")
            self.assertEqual(bool(g.violations(td)), blocked, rel)

    def test_private_formats_blocked(self):
        for name in ("CEO-OPS.md", "STATUS.md", "state.json", "log.json", "agents.json", "notes.txt", "report.pdf"):
            with self.subTest(name=name):
                self.fixture("ops/comms/" + name, True)

    def test_allowed_only_index(self):
        self.fixture("ops/comms/index.html", False)

    def test_nested_language_root(self):
        self.fixture("pt/OPS/COMMS/CEO-OPS.MD", True)

    def test_nested_index_alias(self):
        self.fixture("ops/comms/private/index.html", True)

    def test_missing_root(self):
        self.assertTrue(g.violations("/missing-zion-privacy-test-root"))

    def test_symlink_named_index(self):
        with tempfile.TemporaryDirectory() as td:
            p = Path(td) / "ops" / "comms"
            p.mkdir(parents=True)
            (p / "index.html").symlink_to("/etc/passwd")
            self.assertTrue(g.violations(td))

    def test_irrelevant_files_allowed(self):
        self.fixture("apps/example.html", False)

    def test_symlink_root(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            (root / 'real').mkdir()
            (root / 'alias').symlink_to(root / 'real', target_is_directory=True)
            self.assertTrue(g.violations(root / 'alias'))

    def test_nested_symlink_directory(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            (root / 'ops').mkdir()
            (root / 'ops' / 'comms').symlink_to('/missing-synthetic-target')
            self.assertTrue(g.violations(root))

    def test_canonical_guards_final_artifact_before_upload(self):
        root = Path(__file__).resolve().parents[1]
        source = (root / '.github/workflows/canonical-pages.yml').read_text()
        prepare = source.index('run: bash scripts/prepare-pages-out.sh')
        guard = source.index('run: python3 scripts/assert-no-private-ops.py out')
        upload = source.index('uses: actions/upload-pages-artifact')
        self.assertLess(prepare, guard)
        self.assertLess(guard, upload)
        block = source.split('      - name: Validate final publication boundary\n', 1)[1].split('      - name:', 1)[0]
        self.assertNotIn('continue-on-error', block)
        self.assertNotIn('if:', block)
        self.assertNotIn('||', block)

    def test_missing_guard_fails_closed(self):
        with tempfile.TemporaryDirectory() as td:
            run = subprocess.run(['python3', 'scripts/assert-no-private-ops.py', 'out'],
                                 cwd=td, capture_output=True)
            self.assertNotEqual(run.returncode, 0)

    def copy_function(self):
        text = (Path(__file__).resolve().parent / 'prepare-pages-out.sh').read_text()
        return 'copy_public_file() {' + text.split('copy_public_file() {', 1)[1].split('\n}\n', 1)[0] + '\n}\n'

    def test_every_fallback_copy_uses_source_guard(self):
        text = (Path(__file__).resolve().parent / 'prepare-pages-out.sh').read_text()
        self.assertEqual(text.count('cp -a '), 1)
        self.assertEqual(text.count('copy_public_file '), 7)

    def test_fallback_regular_bytes_preserved_and_ancestor_links_blocked(self):
        paths = ['discovery/index.html', 'field-services/brazil/index.html',
                 'blog/customer/index.html', 'public/assets/css/site.css',
                 'assets/css/site.css', 'public/plans/index.html', 'plans/index.html']
        for rel in paths:
            with self.subTest(path=rel), tempfile.TemporaryDirectory() as td:
                root = Path(td)
                src = root / rel
                src.parent.mkdir(parents=True)
                src.write_bytes(b'synthetic regular bytes')
                env = dict(os.environ, SOURCE=rel)
                command = self.copy_function() + 'copy_public_file "$SOURCE" output'
                result = subprocess.run(['bash', '-c', command], cwd=root, env=env, capture_output=True)
                self.assertEqual(result.returncode, 0)
                self.assertEqual((root / 'output').read_bytes(), src.read_bytes())
                (root / 'output').unlink()
                # Move the source parent and leave a symlink ancestor in its place.
                hidden = root / 'hidden'
                src.parent.rename(hidden)
                src.parent.symlink_to(hidden, target_is_directory=True)
                result = subprocess.run(['bash', '-c', command], cwd=root, env=env, capture_output=True)
                self.assertNotEqual(result.returncode, 0)
                self.assertFalse((root / 'output').exists())
                self.assertEqual((hidden / src.name).read_bytes(), b'synthetic regular bytes')

    def test_fallback_invalid_missing_special_and_file_links_blocked(self):
        for kind in ['missing', 'fifo', 'symlink', 'directory', 'absolute', 'traversal']:
            with self.subTest(kind=kind), tempfile.TemporaryDirectory() as td:
                root = Path(td)
                rel = 'input'
                if kind == 'fifo':
                    os.mkfifo(root / rel)
                elif kind == 'symlink':
                    (root / 'target').write_text('fixture')
                    (root / rel).symlink_to('target')
                elif kind == 'directory':
                    (root / rel).mkdir()
                elif kind == 'absolute':
                    rel = str(root / 'input')
                    Path(rel).write_text('fixture')
                elif kind == 'traversal':
                    rel = '../input'
                result = subprocess.run(['bash', '-c', self.copy_function() + 'copy_public_file "$SOURCE" output'],
                                        cwd=root, env=dict(os.environ, SOURCE=rel), capture_output=True)
                self.assertNotEqual(result.returncode, 0)
                self.assertFalse((root / 'output').exists())

    def preparation_fixture(self):
        source = Path(__file__).resolve().parent
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        (root / 'scripts').mkdir()
        for name in ('prepare-pages-out.sh', 'assert-no-private-ops.py', 'export-public-pages.py',
                     'normalize-zion-contact.cjs', 'normalize-zion-contact.test.cjs',
                     'check-legacy-redirects.cjs', 'check-legacy-redirects.test.cjs',
                     'render-legacy-service-aliases.cjs', 'render-legacy-service-aliases.test.cjs',
                     'test-messaging-continuity.cjs'):
            shutil.copyfile(source / name, root / 'scripts' / name)
        for rel in ('public/.well-known/zion-contact.json', 'content/legacy-service-aliases.json'):
            target = root / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source.parent / rel, target)
        # Family renderers need the complete authored app tree and have their
        # own runtime/real-artifact suites. Keep them explicit fixture doubles
        # here; contact, redirects, aliases, export and privacy use real code.
        (root / 'scripts/connect-app-catalog.py').write_text(
            'import os\n'
            'import sys\n'
            'from pathlib import Path\n'
            'with Path(os.environ["ZION_FIXTURE_TRACE"]).open("a") as trace:\n'
            '    print("python3 scripts/connect-app-catalog.py", *sys.argv[1:], file=trace)\n'
        )
        real_node = shutil.which('node')
        self.assertIsNotNone(real_node)
        (root / 'bin').mkdir()
        node = root / 'bin/node'
        node.write_text('''#!/bin/sh
set -eu
printf '%s\\n' "$*" >> "$ZION_FIXTURE_TRACE"
if [ "$1" = scripts/render-finops-scenario.cjs ]; then
  if [ "${3:-}" = --tool-promotions-only ]; then exit 0; fi
  case "$ZION_FIXTURE_RENDER_MODE" in
    private) mkdir -p "$2/ops/comms"; printf synthetic > "$2/ops/comms/late.json" ;;
    fifo) mkfifo "$2/fifo" ;;
  esac
  exit 0
fi
case "$1" in
  scripts/render-discovery-locales.cjs|scripts/render-operational-tools.cjs|scripts/render-productivity-release.cjs|scripts/render-field-evidence-release.cjs|scripts/test-discovery-current-form.cjs|scripts/test-discovery-locales.cjs|scripts/verify-productivity-publication.cjs) exit 0 ;;
esac
"$ZION_FIXTURE_NODE_BIN" "$@"
if [ "$1" = scripts/render-legacy-service-aliases.cjs ] && [ "$ZION_FIXTURE_LATE_PRIVATE" = 1 ]; then
  mkdir -p "$2/ops/comms"
  printf synthetic > "$2/ops/comms/after-aliases.json"
fi
''')
        node.chmod(0o755)
        for rel in ('services/ai-automation/index.html', 'plans/index.html', 'discovery/index.html'):
            file = root / 'public' / rel
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text('<p>+1 302 464 0950</p>eVqcN6fck5dtfxZdW04ZR26' + 'x' * 6000)
        # Exercise the actual messaging contract against a minimal public fixture.
        messaging = root / 'public/services/api-integration-enterprise/index.html'
        messaging.parent.mkdir(parents=True)
        messaging.write_text(
            '<link rel="canonical" href="https://ziontechgroup.com/services/api-integration-enterprise/">'
            '<section id="messaging-continuity-discovery" lang="en">'
            '<h2>Messaging Continuity Discovery</h2>'
            '<p>ActiveMQ 5.18: March 15, 2027; RabbitMQ 3.13: June 15, 2027.'
            ' Clusters lose network access; implementation quoted separately.</p>'
            '<a href="/en/discovery/">Free online Discovery</a>'
            '<a href="https://docs.aws.amazon.com/amazon-mq/latest/developer-guide/activemq-version-management.html">AWS ActiveMQ</a>'
            '<a href="https://docs.aws.amazon.com/amazon-mq/latest/developer-guide/rabbitmq-313-end-of-support.html">AWS RabbitMQ</a>'
            '</section>'
        )
        english_discovery = root / 'public/en/discovery/index.html'
        english_discovery.parent.mkdir(parents=True)
        english_discovery.write_text(
            '<link rel="canonical" href="https://ziontechgroup.com/en/discovery/">'
            '<h1>Free online AI &amp; IT Discovery</h1>'
        )
        (root / 'public/services/index.html').write_text('<h1>Synthetic services catalog</h1>')
        for route in ('why-ai-consulting-firm', 'enterprise-ai-services', 'stripe'):
            file = root / 'public' / route / 'index.html'
            file.parent.mkdir()
            file.write_text('<link rel="canonical" href="https://ziontechgroup.com/services/">'
                            '<meta http-equiv="refresh" content="0; url=/services/">')
        env = dict(os.environ, PATH=str(root / 'bin') + os.pathsep + os.environ['PATH'],
                   ZION_FIXTURE_NODE_BIN=real_node, ZION_FIXTURE_TRACE=str(root / 'node-trace'),
                   ZION_FIXTURE_RENDER_MODE='none', ZION_FIXTURE_LATE_PRIVATE='0')
        return root, env

    def run_preparation(self, root, env, **extra):
        return subprocess.run(['bash', str(root / 'scripts/prepare-pages-out.sh')],
                              env=dict(env, **extra), capture_output=True, text=True)

    def test_prepare_synthetic_site_excludes_private_source(self):
        root, env = self.preparation_fixture()
        self.assertEqual(self.run_preparation(root, env).returncode, 0)
        self.assertTrue((root / 'out/plans/index.html').is_file())
        private = root / 'public/ops/comms/state.json'
        private.parent.mkdir(parents=True)
        private.write_text('SYNTHETIC_PRIVATE_FIXTURE')
        result = self.run_preparation(root, env)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn('SYNTHETIC_PRIVATE_FIXTURE', result.stdout + result.stderr)
        self.assertFalse((root / 'out/ops/comms/state.json').exists())
        # Reproduce the excluded-source alias through a root blog ancestor.
        hidden = root / 'public/ops/comms/private/index.html'
        hidden.parent.mkdir(parents=True)
        hidden.write_text('SYNTHETIC_PRIVATE_FIXTURE')
        (root / 'blog').mkdir()
        (root / 'blog/customer').symlink_to('../public/ops/comms/private', target_is_directory=True)
        result = self.run_preparation(root, env)
        self.assertNotEqual(result.returncode, 0)
        self.assertFalse((root / 'out/blog/customer/index.html').exists())
        self.assertEqual(hidden.read_text(), 'SYNTHETIC_PRIVATE_FIXTURE')
        (root / 'blog/customer').unlink()
        for mode, path in [('private', 'ops/comms/late.json'), ('fifo', 'fifo')]:
            result = self.run_preparation(root, env, ZION_FIXTURE_RENDER_MODE=mode)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn('private operational files cannot be published', result.stderr)
            self.assertIn(path, result.stderr)
            self.assertNotIn('SYNTHETIC_PRIVATE_FIXTURE', result.stdout + result.stderr)

    def test_current_transforms_preserve_source_and_run_before_final_boundary(self):
        root, env = self.preparation_fixture()
        before = {p.relative_to(root / 'public'): p.read_bytes()
                  for p in (root / 'public').rglob('*') if p.is_file()}
        result = self.run_preparation(root, env)
        self.assertEqual(result.returncode, 0, result.stderr)
        contact = json.loads((root / 'public/.well-known/zion-contact.json').read_text())
        page = (root / 'out/plans/index.html').read_text()
        self.assertIn(contact['phoneDisplay'], page)
        self.assertNotIn('+1 302 464 0950', page)
        self.assertEqual(before, {p.relative_to(root / 'public'): p.read_bytes()
                                 for p in (root / 'public').rglob('*') if p.is_file()})
        self.assertEqual((root / 'node-trace').read_text().splitlines(), [
            'scripts/render-discovery-locales.cjs out/',
            'scripts/render-operational-tools.cjs out/',
            'scripts/render-finops-scenario.cjs out/',
            '--test scripts/normalize-zion-contact.test.cjs',
            'scripts/normalize-zion-contact.cjs out/',
            '--test scripts/check-legacy-redirects.test.cjs',
            'scripts/check-legacy-redirects.cjs out/',
            '--test scripts/render-legacy-service-aliases.test.cjs',
            'scripts/render-legacy-service-aliases.cjs out/',
            'scripts/render-productivity-release.cjs out/',
            'scripts/render-field-evidence-release.cjs out/',
            'scripts/render-finops-scenario.cjs out/ --tool-promotions-only',
            'python3 scripts/connect-app-catalog.py out/',
            'scripts/normalize-zion-contact.cjs out/',
            'scripts/test-discovery-current-form.cjs out/discovery/index.html',
            'scripts/test-discovery-locales.cjs out/',
            'scripts/test-messaging-continuity.cjs out/',
            'scripts/verify-productivity-publication.cjs out',
        ])
        aliases = json.loads((root / 'content/legacy-service-aliases.json').read_text())
        for alias in aliases:
            html = (root / 'out/services' / alias['slug'] / 'index.html').read_text()
            self.assertIn('noindex, follow', html)
            self.assertIn('href="https://ziontechgroup.com/services/"', html)
        self.assertIn('OK: public ops/comms', result.stdout)

    def test_current_redirect_rejection_stops_preparation(self):
        root, env = self.preparation_fixture()
        (root / 'public/stripe/index.html').write_text(
            '<meta http-equiv="refresh" content="0; url=/stripe/">')
        result = self.run_preparation(root, env)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('Self-refresh loop', result.stderr)
        self.assertNotIn('Prepared out (', result.stdout)
        self.assertNotIn('scripts/render-legacy-service-aliases.cjs out/',
                         (root / 'node-trace').read_text())

    def test_final_guard_rejects_private_output_after_current_alias_renderer(self):
        root, env = self.preparation_fixture()
        result = self.run_preparation(root, env, ZION_FIXTURE_LATE_PRIVATE='1')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('scripts/render-legacy-service-aliases.cjs out/',
                      (root / 'node-trace').read_text())
        self.assertIn('ops/comms/after-aliases.json', result.stderr)
        self.assertIn('private operational files cannot be published', result.stderr)
        self.assertNotIn('Prepared out (', result.stdout)
        self.assertFalse((root / 'public/ops/comms/after-aliases.json').exists())


    def test_special_files_rejected_anywhere_in_artifact(self):
        with tempfile.TemporaryDirectory() as td:
            os.mkfifo(Path(td) / 'fifo')
            self.assertIn('fifo', g.violations(td))

    def test_directory_symlink_ancestors_rejected(self):
        for alias, hidden in (("ops", "comms/state.json"),
                              ("pt", "ops/comms/state.json"),
                              ("pt/OPS", "COMMS/state.json")):
            with self.subTest(alias=alias), tempfile.TemporaryDirectory() as td:
                root = Path(td)
                public = root / "public"
                public.mkdir()
                target = root / "target"
                private = target / hidden
                private.parent.mkdir(parents=True)
                private.write_text("synthetic private fixture")
                link = public / alias
                link.parent.mkdir(parents=True, exist_ok=True)
                link.symlink_to(target, target_is_directory=True)
                self.assertIn(alias, g.violations(public))

    def test_dangling_symlink_rejected(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            (root / "ops").symlink_to(root / "missing", target_is_directory=True)
            self.assertIn("ops", g.violations(root))

    def test_regular_file_symlink_rejected(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            target = root / "style.css"
            target.write_text("/* synthetic public asset */")
            (root / "alias.css").symlink_to(target)
            self.assertIn("alias.css", g.violations(root))


    def test_public_file_alias_to_private_external_tree_rejected(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            public = root / "public"
            public.mkdir()
            private = root / "ops/comms/state.json"
            private.parent.mkdir(parents=True)
            private.write_text("synthetic private fixture")
            (public / "alias.json").symlink_to("../ops/comms/state.json")
            self.assertIn("alias.json", g.violations(public))

if __name__ == "__main__":
    unittest.main()
