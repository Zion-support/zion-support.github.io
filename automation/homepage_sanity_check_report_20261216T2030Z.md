# Homepage Sanity Check — 2026-12-16T2030Z

- **Execução:** 2026-12-16 17:30 -03 (UTC 2026-12-16T2031Z)
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, mtime 2026-11-18 08:00:34 (-03), conteúdo **intacto** (mesmo sha256 das execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `automation/.cron_last_commit_tracker` terminava em `1bb3c6c07a` (sync do entregável 2026-12-16 17:00 -03); HEAD antes = `634e1e0a54`; `local == origin == GitHub API` antes (`634e1e0a54`); último entregue anterior: 2026-12-16 17:00 -03 (`130a59bfcd`, report `20261216T2000Z.md`).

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

## Verificação ao vivo independente (cache-busting)

`curl -sS 'https://ziontechgroup.com/?v=20261216T2031Z'` (sem `--compressed`): HTTP **200**, **108.139 bytes** brutos, sha256 `6ff89e51da898ccda4925d1d7015ad35f760ccc511035882e05ccda5e22337c5` — **idêntico** aos ciclos de 2026-12-16T1700Z/1730Z/1800Z/1830Z/1900Z/1930Z/2000Z, ou seja, **sem edição de conteúdo entre ciclos**. Título normal: "Zion Tech Group | Advanced AI Services & IT Solutions". 44.272 caracteres de texto visível (mesmo parser do script: BeautifulSoup `get_text(separator=" ", strip=True)`).

- Os 7 indicadores do script sobre o texto visível, conferidos por contagem: `build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0.
- `under construction`: 0.
- Seções de marketing completas presentes: hero "Design, Launch, and Scale", "How We Work", "Ready for a Tailored AI Delivery Plan?", planos Consulting/Starter/Growth, footer real e links de idiomas.
- Nuances de rigor: `maintenance` aparece 7x em copy legítima — nenhum banner de manutenção. `error` na copy "A component was reporting an error." — sem dois-pontos; o marcador `error:` não aparece. `fallback` em "Multi-model routing, fallback, cost optimization." — copy de produto, não página de fallback. "Build Failure Explainer" aparece 1x como card de produto, não marcador de falha.
- Nota de métrica: o script mede `len(resp.text)` (107.601 caracteres decodificados); o `curl` mede 108.139 bytes brutos — mesma página, métricas diferentes.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`: `f69f249326` (deliverable), seguido do commit de sync `51921c0f7b` que adicionou `f69f249326` ao `automation/.cron_last_commit_tracker`. Push feito (`634e1e0a54..51921c0f7b`) e verificação `local == origin == GitHub API` = `51921c0f7b` (API confirmou em ~3s).
- Atualização pós-push (esta versão): commit `10b876ef67` (update com os SHAs de entrega), push `51921c0f7b..10b876ef67`; commit de tracker `b0e127a6d3` (com `10b876ef67`), push `10b876ef67..b0e127a6d3`; verificação `local == origin == GitHub API` = `b0e127a6d3` (API confirmou).
- Este commit final é o estado entregue (relatório + tracker com todos os SHAs); a verificação final `local == origin == GitHub API` é re-executada após o push deste commit.
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito.
- `deliver: "origin"` do job = destino configurado (Telegram chat `8435383377`, Kleber Garcia Alcatrão); esta execução commitou/pushou o relatório porque spawn retornou, e a resposta final é a entrega configurada.

## Post-mortem

- **O que funcionou:** spawn normal (block de 2026-12-12T17:19Z não ativo), comando exato com exit 0 e saída esperada; verificação independente com cache-busting confirmou 0/7 e sha256 de HTML idêntico ao ciclo anterior; `git add` por caminho explícito isolou o relatório e o tracker.
- **O que poderia ser melhor:** o repo continua acumulando entradas não commitadas de outros ciclos; o tracker é append-only e ainda não registra todos os commits de relatório/update — manter a regra de `git add` por caminho e registrar todo commit de entrega.

## Regras extraídas

- [Homepage sanity check com spawn de processo disponível] → [Rodar o comando exato, reportar exit + saída real, commitar o relatório na branch de entrega, atualizar tracker com o SHA, push, verificar local==origin==GitHub API. Não deixar o relatório só local.]
- [Repositório com muitos arquivos sujos/untracked de outros ciclos] → [Sempre `git add <arquivo específico>`; nunca `git add -A` em branch de entrega.]
- [Mesmo sha256 de HTML entre ciclos] → [Idêntico significa conteúdo estável; não é falha. Registrar o hash para detectar edição real.]
- [Tracker append sem newline final] → [Garantir newline final antes de append e validar uma hash de 40 hex por linha após.]

## Gap check

- [GAP: o script não reporta contagem explícita de indicadores por padrão; vale incluir um resumo numerado na próxima versão para o ciclo não reabrir a dúvida.]
- [GAP: o tracker de commits não acompanha todos os commits de relatório/update — a convenção precisa ser explicitada para não acumular divergência.]
- [GAP: ~126 entradas não commitadas em `automation/`; sem cadência de pruning.]
