# Homepage Sanity Check — 2026-12-19T1500Z

- **Execução:** 2026-12-19 12:01 -03 (UTC 2026-12-19T1501Z) — comando executado às 15:01Z
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava em `4bda5f3a32902642c783481f239ed00010727b3e`, o SHA do commit de relatório de 1400Z; HEAD antes desta execução era o commit de sync de 1400Z (`b24f802cc3`). `local == origin` antes do push.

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

Nota de unidade: o script imprime `len(resp.text)` em caracteres (108.925); o HTML bruto baixo com `curl` sem `--compressed` tem 109.463 bytes.

## Verificação ao vivo independente (cache-busting)

`curl -sS` (sem `--compressed`, HTML bruto) com cache-busting em dois horários ~13 s apartados: HTTP **200**, **109.463 bytes** brutos em ambos, sha256 `1ff5e76a8311d9102b62496c8fbb87e84d9da4f398df8caddec249e11ed59610` idêntico nas duas buscas — página estável no build atual.

O sha/bytes atuais (`1ff5e76a…`, 109.463 B) **diferem** do build de 1400Z (`2e6edbf5…`, 108.884 B). Diff normalizado de espaços entre o HTML salvo de 1401Z (`/tmp/zion_1401.html`) e o atual (`/tmp/hp_1500.html`) mostra exatamente **duas adições, nenhuma remoção**, somando **+579 bytes**:

1. `<details id="discovery-preview">` — bloco "See a fictional example (no signup)" com exemplo fictício (3 de 12 relatórios de visita de campo faltavam foto obrigatória; exemplo, não resultado personalizado; sem e-mail necessário).
2. `<p data-home-smart-dispatch>` dentro do artigo "Choose the right field ticket" — "Fictional example. See why the nearest technician may not qualify", linkando `/smart-dispatch-optimizer/#dispatch-example`.

Ambos os endpoints novos respondem **200**: `/smart-dispatch-optimizer/` → 4602 bytes; `/apps/field-ticket-types.html` → 6420 bytes (o link antigo permanece íntegro). As adições são conteúdo de marketing/disclaimer (sem `<script>`, `<iframe>` ou URL externa), vindas de edição de conteúdo — **edição confirmada, não build-failed e não estabilidade** (registro como edição, conforme a janela atual).

### Indicadores (conferidos no texto visível extraído do arquivo completo)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0. `maintenance`: 7 ocorrências, todas em contexto legítimo de produto/serviço (janela de manutenção para engenheiro de campo, manutenção preditiva na indústria, multi-vendor maintenance, Patch Window Planner) — não em página de manutenção/downtime. Texto visível: 63.617 caracteres.

Seções de marketing presentes no texto visível: hero, "AI Delivery Studio", Discovery, planos de consulting/automação, engagement models, CTA final, seção "Explore the Zion apps network by goal" e rodapé "© 2026 Zion Tech Group" — página normal, sem página de construção/erro.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. O HTML tem o conteúdo de marketing completo e os 7 indicadores estão em 0/7. Página estável no build atual (`1ff5e76a…`, 109.463 B) nas duas verificações ~13 s apartadas, com **duas adições de conteúdo** vs 1400Z (+579 B), endpoints válidos.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (a API pode atrasar alguns segundos; `git ls-remote` é a referência autoritativa).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). Isso inclui `outreach-send-log.jsonl` (outra tarefa) e os `_probe`/`_fresh_*` de verificação de rotas.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.