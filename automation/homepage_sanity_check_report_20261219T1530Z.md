# Homepage Sanity Check — 2026-12-19T1530Z

- **Execução:** 2026-12-19 12:32 -03 (UTC 2026-12-19T1532Z) — comando executado às 15:32Z
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava em `6abde5fe93807f6cc7b5dcbbde105d125df5bafc`, o SHA do commit de relatório de 1500Z; HEAD antes desta execução era o commit de sync de 1500Z (`5316e09938`). `local == origin` antes do push.

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0; `git status --short` → exit 0). Saída real do comando exato:

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 108925 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0** (0/7).

Nota de unidade: o script imprime `len(resp.text)` em caracteres (108.925); o HTML bruto baixo com `curl` sem `--compressed` tem 109.600 bytes no build atual (109.463 no build anterior). O script leu o build anterior (108.925 caracteres / 109.463 B, sha `1ff5e76a…`, idêntico ao de 1500Z); a refetch independente às 15:36Z leu o build atual, que inclui uma adição de conteúdo descrita abaixo. Ambos os builds estão saudáveis.

## Verificação ao vivo independente (cache-busting)

`curl -sS -L` (sem `--compressed`, HTML bruto) com cache-busting em dois horários ~13 s apartados: HTTP **200**, **109.600 bytes** brutos / 109.060 caracteres em ambos, sha256 `20b989d7118f3ca6a12f4fef7863c6a36efc2ba8eaaa7e6830e8f68bdccb9c05` idêntico nas duas buscas — página estável no build atual.

O sha/bytes atuais (`20b989d7…`, 109.600 B) **diferem** do build de 1500Z (`1ff5e76a…`, 109.463 B). Diff normalizado de espaços entre o HTML salvo de 1501Z (`/tmp/hp_1500.html`) e o atual (`/tmp/home_1536_1.html`) mostra exatamente **uma adição, nenhuma remoção**, somando **+137 bytes / +135 caracteres**:

1. `<p data-home-rma-example><a href="/zion-ai-rma-tracker/#rma-example">Fictional example: delivery isn’t acceptance</a></p>` — dentro do artigo sobre retorno de ativos ("For a drive leaving service…"), um CTA de marketing/disclaimer com exemplo fictício, linkando `/zion-ai-rma-tracker/#rma-example`.

O endpoint novo responde **200** (`/zion-ai-rma-tracker/` → 4.596 bytes) e contém `id="rma-example"` uma vez. A adição é conteúdo de marketing/disclaimer (sem `<script>`, `<iframe>` ou URL externa), vindas de edição de conteúdo — **edição confirmada, não build-failed e não estabilidade** (registro como edição, conforme a janela atual).

### Indicadores (conferidos no texto visível extraído do arquivo completo)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0. `maintenance`: 7 ocorrências, todas em contexto legítimo de produto/serviço (janela de manutenção para engenheiro de campo, manutenção preditiva na indústria, multi-vendor maintenance, Patch Window Planner) — não em página de manutenção/downtime. Texto visível: 45.012 caracteres.

Seções de marketing presentes no texto visível: hero, "AI Delivery Studio", Discovery, planos de consulting/automação, engagement models, CTA final, seção "Explore the Zion apps network by goal" e rodapé "© 2026 Zion Tech Group" — página normal, sem página de construção/erro.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. O HTML tem o conteúdo de marketing completo e os 7 indicadores estão em 0/7. Página estável no build atual (`20b989d7…`, 109.600 B) nas duas verificações ~13 s apartadas, com **uma adição de conteúdo** vs 1500Z (+137 B, CTA RMA) e endpoint válido.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (a API pode atrasar alguns segundos; `git ls-remote` é a referência autoritativa).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). Isso inclui `outreach-send-log.jsonl` (outra tarefa) e os `_probe`/`_fresh_*` de verificação de rotas.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.