"""Verify the one Portuguese-only Discovery hero transition recognized in CI."""
import subprocess
import sys

PT = (
    'public/discovery/index.html',
    'public/pt/discovery/index.html',
    'discovery/index.html',
)
OTHER = tuple(f'public/{lang}/discovery/index.html' for lang in ('en', 'es', 'fr', 'de'))
OLD = '''<p class="chips" aria-label="Planos e acesso online">
  <span class="chip">Free Discovery</span>
  <span class="chip">Consulting $499</span>
  <span class="chip">Starter $2.500</span>
  <span class="chip">Growth $8.000/mês</span>
  <span class="chip">Questionário online</span>
</p>'''.encode()
NEW = '''<p class="chips" aria-label="Acesso gratuito online">
  <span class="chip">Free Discovery</span>
  <span class="chip">Questionário online</span>
</p>'''.encode()


def verify(changed, read_regular_blob, base, head):
    # An unrelated change could affect generation, publication, or the guard.
    # Do not compose the exception with other edits, even to apparently unrelated files.
    if changed != set(PT):
        return False
    before = read_regular_blob(base, PT[0])
    if before.count(OLD) != 1 or NEW in before:
        return False
    after = before.replace(OLD, NEW, 1)
    if any(read_regular_blob(base, p) != before or read_regular_blob(head, p) != after for p in PT):
        return False
    # The old family does not list English; the parity proof deliberately does.
    for p in OTHER:
        previous = read_regular_blob(base, p)
        current = read_regular_blob(head, p)
        hero, section, _ = current.partition(b'<section>')
        if (previous != current or not section or b'<main id="main">' not in hero
                or b'href="#dq"' not in hero or b'class="chips"' in hero):
            return False
    return True


def git(*args):
    return subprocess.check_output(['git', *args])


def read_regular_blob(ref, path):
    entries = git('ls-tree', '-z', ref, '--', path).split(b'\0')
    # Refuse file modes other than ordinary nonexecutable blobs; git show
    # alone also accepts symlinks and mode-only modifications.
    if len(entries) != 2 or not entries[0].startswith(b'100644 blob '):
        raise ValueError(f'Expected a regular blob: {path}')
    return git('show', f'{ref}:{path}')


def main(base, head):
    try:
        changed = {
            p.decode('utf-8', errors='surrogateescape')
            for p in git('diff', '--no-renames', '--name-only', '-z', base, head).split(b'\0') if p
        }
        return 0 if verify(changed, read_regular_blob, base, head) else 1
    except (subprocess.CalledProcessError, ValueError) as error:
        print(f'Discovery locale-local proof failed: {error}', file=sys.stderr)
        return 1


if __name__ == '__main__':
    raise SystemExit(main(*sys.argv[1:]))
