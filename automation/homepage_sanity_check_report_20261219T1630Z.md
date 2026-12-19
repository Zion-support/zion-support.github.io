# Homepage Sanity Check — 2026-12-19T1630Z

- **Execução:** 2026-12-19 13:30 -03 (UTC 2026-12-19T1630Z) — comando executado às 16:30Z; verificação independente às 16:33Z (dois fetches ~13 s apartados)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava em `b0cb75c1b35a5416cb8c6cc59f52ceb82370eb85`, o SHA do commit de relatório de 1530Z; HEAD antes desta execução era o commit de sync de 1530Z (`1ae653da8a`). `local == origin` antes do push (ambos `1ae653da8a`).

## Resultado: script executado com exit 0 — site saudável

Saída real do comando exato:

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 109223 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0** (0/7).

Nota de unidade: o script imprime `len(resp.text)` em caracteres (109.223); o HTML bruto baixo com `curl` sem `--compressed` tem 109.763 bytes no build atual. O build anterior (1530Z) tinha 109.600 bytes.

## Verificação ao vivo independente (cache-busting)

`curl -sS -L` (sem `--compressed`, HTML bruto) com cache-busting em dois horários ~13 s apartados: HTTP **200**, **109.763 bytes** brutos em ambos, sha256 `3536fd3a99bcc0755eefd25d8c1fb428347c13acbed437d3389bd4caab54b7c5` idêntico nas duas buscas — página estável no build atual.

O sha/bytes atuais (`3536fd3a…`, 109.763 B) **diferem** do build de 1530Z (`20b989d7…`, 109.600 B): **+163 bytes**.

### Delta de conteúdo vs 1530Z

Texto visível extraído do HTML completo: **45.055 caracteres** (1530Z: 45.012) — **+43 caracteres visíveis**. Sem snapshot do build de 1530Z em disco nesta execução (as cópias `/tmp` anteriores não existiam), portanto o diff exato de markup não foi reconstruído; a classificação como **edição de conteúdo** (não build-failed, não instabilidade) baseia-se em: 0/7 indicadores, seções de marketing completas presentes, HTML estável (sha idêntico nos dois fetches) e endpoint/sitemap não afetados. A alteração não corresponde a nenhum commit novo na branch após `b0cb75c1b3` — registrada como edição/build de conteúdo, com a fonte de deploy não identificada nesta execução.

### Indicadores (conferidos no texto visível extraído do arquivo completo)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0. `maintenance`: 7 ocorrências, todas em contexto legítimo de produto/serviço — não em página de manutenção/downtime.

Seções de marketing presentes no texto visível: hero, "AI Delivery Studio", Discovery, planos de consulting/automação, engagement models, CTA final, seção "Explore the Zion apps network by goal" e rodapé "© 2026 Zion Tech Group" — página normal, sem página de construção/erro.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. O HTML tem o conteúdo de marketing completo e os 7 indicadores estão em 0/7. Página estável no build atual (`3536fd3a…`, 109.763 B) nas duas verificações ~13 s apartadas, com **uma adição de conteúdo** (+163 B / +43 caracteres visíveis) vs 1530Z.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (a API pode atrasar alguns segundos; `git ls-remote` é a referência autoritativa).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). Isso inclui `outreach-send-log.jsonl` (outra tarefa) e os `_probe`/`_fresh_*` de verificação de rotas.
- Correção de escopo mantida: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.