# Homepage Sanity Check — 2026-12-19T0901Z

- **Execução:** 2026-12-19 06:01 -03 (UTC 2026-12-19T0901Z) — comando executado às 09:01:28Z, conclusão em 09:05Z
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava no SHA do commit de relatório de 0831Z, igual ao estado de `origin` antes desta execução.

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0; `git status --short --branch` → exit 0). Saída real do comando exato:

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 107860 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0** (0/7).

Nota de unidade: o script imprime `len(resp.text)` em caracteres (107.860); o HTML bruto baixo com `curl` sem `--compressed` tem 108.398 bytes.

## Verificação ao vivo independente (cache-busting)

`curl -sS 'https://ziontechgroup.com/?v=20261219T0901Z'` (sem `--compressed`, HTML bruto) e leitura do arquivo salvo: HTTP **200**, **108.398 bytes** brutos, 107.860 caracteres, sha256 `3e38887aa6ba3da1d102a50677d8f2ee93e080b20e46142dd69c096cf16ee8d0`. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions".

### Edição de conteúdo vs 0831Z

Diff de HTML bruto: **+88 bytes / +88 caracteres** contra o ciclo de 0831Z (108.310 B / 107.772 chars, sha `af6340f1…`). Duas edições confirmadas, ambas legítimas:

1. **CTA adicionado** após a seção de ferramentas de infraestrutura: `<p><a href="/ai-model-cost-calculator/" hreflang="en">Compare AI model costs</a></p>` (84 chars). Endpoint `https://ziontechgroup.com/ai-model-cost-calculator/` → **200** (26.464 B), sha256 `a115292f9cfc9325089cfa7c3d8f303222033bcef03851cc95313219eae0be83`.
2. **Renomeação de heading:** `<h3>Token Cost Calculator</h3>` → `<h3>Token Cost Planning Guide</h3>` (+4 chars).

Nenhuma outra diferença no diff. Registrada como **edição de conteúdo**, não como estabilidade nem como falha.

### Indicadores (conferidos no arquivo completo salvo)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0. `under construction`: 0.

Nuances de rigor: `error` sem dois-pontos apenas em frase legítima de copy; `fallback` aparece como copy de produto ("Multi-model routing, fallback, cost optimization"), não como página de fallback; `maintenance` só em contexto legítimo de produto/serviço. Nenhum marcador real.

Seções de marketing presentes no texto completo salvo: hero, "AI Delivery Studio", Discovery, planos de consulting/automação, engagement models, CTA final, seção "Explore the Zion apps network by goal" e rodapé "© 2026 Zion Tech Group" — página normal, sem página de construção/erro.

### Endpoints referenciados (regressão de link)

- `https://ziontechgroup.com/ai-model-cost-calculator/` → **200** (26.464 B)
- `https://ziontechgroup.com/zion-app-network/app-to-pilot-paths-2026.html` → **200** (12.173 B)

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. O HTML tem o conteúdo de marketing completo e os 7 indicadores estão em 0/7. Houve edição de conteúdo vs 0831Z (CTA + heading), ambas com endpoint 200.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`).
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.