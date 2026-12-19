# Homepage Sanity Check — 2026-12-19T1932Z

- **Execução:** comando executado às 2026-12-19T1931Z (16:31 -03); re-fetches ao vivo cache-busting em 19:32Z.
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava em `58918c96b5` (relatório de 1848Z), igual ao estado de `origin` antes desta execução (`local == origin == ls-remote == GitHub API`).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução. Saída real do comando exato:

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

Nota de unidade: o script imprime `len(resp.text)` em caracteres (109.753); o HTML bruto baixo com `curl` sem `--compressed` tem 110.293 bytes (build atual em 19:32Z).

## Verificação ao vivo independente (cache-busting)

`curl -sS` (sem `--compressed`, HTML bruto) com cache-busting:

- Fetch 1 — 2026-12-19T1932Z: HTTP **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Fetch 2 — 2026-12-19T1932Z: HTTP **200**, 110.293 bytes brutos, mesmo sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.

As duas buscas foram **idênticas** — build estável nesta janela.

### Comparação com o build de 1848Z

Build anterior registrado: sha256 `3ba91a005f7fb653e32165fe5b994b40cf8a6cc1e12323520cf4cde0d2a25c1e`, 110.133 bytes (1848Z). Delta atual: **+160 B, uma única inserção, zero remoções** — bloco `<p data-home-rollout-evidence>` com link `/deployment-guardian-ai/#rollout-example` ("Fictional example: incomplete observation is not approval").

- `/deployment-guardian-ai/` responde **200** (título "Deployment Guardian | Zion Tech Group") e o fragmento `#rollout-example` está presente no HTML.
- Os blocos anteriores (`data-home-illustrative-workload` e `data-home-procurement-scope`) continuam presentes, cada um com 1 ocorrência.
- Os blocos **não** estão em `app/page.tsx` (grep 0) — são edições publicadas por outro processo/sessão, não por build local.

**Classificação:** edição de conteúdo legítima (link para página existente, 200), **não** instabilidade e **não** falha de build. A página continua servindo o mesmo layout/marketing com um CTA adicional.

### Indicadores (conferidos no HTML bruto salvo em 19:32Z)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0 · `maintenance` 7 ocorrências, todas em contexto legítimo de produto/serviço, não em página de manutenção/downtime.

### Seções de marketing presentes no texto (45.283 caracteres)

Hero / "AI Delivery Studio", Discovery, planos de consulting/automação, pricing, "Explore the Zion apps network by goal", CTA final e rodapé "© 2026 Zion Tech Group" — página normal, sem página de construção/erro.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo, 0/7 indicadores e "under construction" 0. Havia uma edição de conteúdo ao vivo após 1848Z (+160 B, um bloco CTA apontando para endpoint 200) — registrada como edição, não como estabilidade nem como falha.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`).
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.