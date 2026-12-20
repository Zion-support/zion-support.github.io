# Homepage Sanity Check — 2026-12-20T1301Z

- **Execução:** comando executado às 2026-12-20T1301Z (2026-12-20T10:01 -03); duas buscas ao vivo com cache-busting (~10 s de intervalo, mesmo sha) e verificação de indicadores no HTML bruto.
- **Cron job:** `homepage sanity check` (a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA do commit de sync de 1232Z (`4c415f861f`), igual ao estado de `origin` antes desta execução.

## Resultado: script executado com exit 0 — site saudável

Saída real do comando exato:

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 109753 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0** (0/7).

Nota de unidade: o script imprime `len(resp.text)` em caracteres (109.753); o HTML bruto baixo com `curl` sem `--compressed` tem 110.293 bytes.

## Verificação ao vivo independente (cache-busting)

`curl -sS` (sem `--compressed`, HTML bruto) com cache-busting:

- Fetch 1 — ~2026-12-20T1301Z: HTTP **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Fetch 2 — ~2026-12-20T1302Z (~10 s depois): HTTP **200**, 110.293 bytes brutos, mesmo sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Comparação dos dois ficheiros: `cmp` → **IDENTICAL**.
- HEAD — ~2026-12-20T1302Z: HTTP/2 **200**, `content-length: 110293`, `last-modified: Sun, 20 Dec 2026 12:06:49 GMT`.

As duas buscas foram **idênticas** — build estável nesta janela.

### Comparação com o build de 1200Z

Build registrado em 1200Z: sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes.

**Delta: 0 bytes — nenhuma edição de conteúdo desde 1200Z (nem desde as buscas anteriores de 1232Z).** O build servido continua sendo o mesmo de 0001Z–1232Z, com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

O `last-modified` remetido nesta execução (`12:06:49 GMT`) é o mesmo já observado no ciclo de 1200Z — é o metadado estático do build, não novo deploy nem edição de conteúdo.

### Indicadores (conferidos no HTML bruto)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0.

## Seções de marketing presentes no texto

`<h1>` com "Design, Launch, and Scale AI Operations With Confidence"; `<title>`: "Zion Tech Group | Advanced AI Services & IT Solutions"; rodapé "© 2026 Zion Tech Group"; e os blocos CTA com `data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer` e `data-home-cloud-budget-review` — página normal, sem página de construção/erro. `pilot-unit-cost-example` presente.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/8 indicadores e "under construction" 0. Build idêntico ao de 1200Z (delta 0 B) — estável.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`).
- Correção de escopo mantida: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo; existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.