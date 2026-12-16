# Homepage Sanity Check — 2026-12-16T1900Z

- **Execução:** 2026-12-16 16:00 -03 (UTC 2026-12-16T1900Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34 (-03), conteúdo **intacto** (mesmo sha256 das execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `automation/.cron_last_commit_tracker` terminava em `638d6fb907fd63666c6ebdf49c774ae462cfa668`; HEAD antes = `7dee65f02b`; `local == origin == GitHub API` antes (`7dee65f02b`); último entregue anterior: 2026-12-16 15:30 -03 (`638d6fb9`, report `20261216T1830Z.md`).

## Resultado: script executado com exit 0 — site saudável

Spawn de processo disponível nesta execução (`/bin/echo ok` → `ok`, exit 0). Saída real do comando exato:

```
URL: https://ziontechgroup.com/
HTTP Status: 200
Content-Type: text/html; charset=utf-8
Content-Length: 107601 bytes

Page Title: Zion Tech Group | Advanced AI Services & IT Solutions

✅ Homepage OK — no build-failed fallback detected

Page text preview (first 300 chars):
  Zion Tech Group | Advanced AI Services & IT Solutions Skip to main content Skip to navigation Skip to footer Zion Tech Group AI Delivery Studio Home Solutions Services Pricing AI Services Products Company Book Quick Find Ctrl/⌘ K Start Project English Português Español Français Deutsch AI products,
```

Exit code: **0**. Indicadores build-failed encontrados pelo script: **0**.

> Nota: a primeira tentativa nesta janela retornou `Read timed out` (exit 2, erro de rede transiente) antes de o host responder; o comando foi reexecutado e passou com exit 0. O `curl` de verificação também respondeu em 0.05s, então o host estava acessível — falha de rede, não do site.

## Verificação ao vivo independente (cache-busting)

`curl -sS -m 30 'https://ziontechgroup.com/?v=20261216T1900Z'` (sem `--compressed`): HTTP **200**, **108.139 bytes** brutos, sha256 `6ff89e51da898ccda4925d1d7015ad35f760ccc511035882e05ccda5e22337c5` — **idêntico** aos ciclos de 2026-12-16T1700Z/1730Z/1800Z/1830Z, ou seja, **sem edição de conteúdo entre ciclos**. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions". 44.272 caracteres de texto visível (mesmo parser do script: BeautifulSoup `get_text(separator=" ", strip=True)`).

- Os 7 indicadores do script sobre o texto visível, conferidos por contagem: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.
- `under construction`: 0.
- Seções de marketing completas presentes: hero "Design, Launch, and Scale", "How We Work", "Ready for a Tailored AI Delivery Plan?", planos Consulting/Starter/Growth, footer real e links de idiomas.
- Nuances de rigor: `maintenance` aparece em copy legítima — nenhum banner de manutenção. `error` na copy "A component was reporting an error." — sem dois-pontos; o marcador `error:` não aparece. `fallback` em "Multi-model routing, fallback, cost optimization." — copy de produto, não página de fallback. "Build Failure Explainer" aparece 1x como card de produto, não marcador de falha.
- Nota de métrica: o script mede `len(resp.text)` (107.601 caracteres decodificados); o `curl` mede 108.139 bytes brutos — mesma página, métricas diferentes.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`; tracker atualizado com o SHA desse commit pelo commit de sync imediatamente seguinte; push e verificação `local == origin == GitHub API` nesta execução.
- Follow-up do tracker: a última linha de `automation/.cron_last_commit_tracker` estava sem newline final e concatenava `638d6fb907fd63666c6ebdf49c774ae462cfa668` + `f37b29141f2ec27b9a4d9b42a2accd6d27ef3ed6`; corrigido em `d018e8cc77c909398a91afb01749d742b875b620` (10 linhas, um hash por linha, newline final) e re-pushado. Verificação final: local HEAD, `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114` e GitHub API todos = `d018e8cc77c909398a91afb01749d742b875b620`.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito.
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.

## Post-mortem

- **O que funcionou:** spawn disponível, comando exato com exit 0 e saída esperada; verificação independente com cache-busting confirmou 0/7 e sha256 de HTML idêntico ao ciclo anterior; `git add` por caminho explícito isolou o relatório.
- **O que poderia ser melhor:** o repo continua acumulando entradas não commitadas de outros ciclos — manter a regra de `git add` por caminho. A primeira tentativa de rede teve timeout transiente; vale registrar no log o comportamento do script (exit 2) vs. falha do site.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar tracker com o SHA, push e verificar local==origin==API. Não deixar o relatório só local.]
- [Repositório com muitos arquivos sujos/untracked de outros ciclos] → [Sempre `git add <arquivo específico>`; nunca `git add -A` em branch de entrega.]
- [Mesmo sha256 de HTML entre ciclos] → [Idêntico significa conteúdo estável; não é falha. Registrar o hash para detectar edição real.]

## Gap check

- [GAP: o script não reporta contagem explícita de indicadores por padrão; vale incluir um resumo numerado na próxima versão para o ciclo não reabrir a dúvida.]
- [GAP: a primeira tentativa pode falhar com timeout de rede transiente (exit 2); o script não distingue "host inacessível" de "fallback de build-failed" — registrar e reexecutar quando o host responder.]
