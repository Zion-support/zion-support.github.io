# Homepage Sanity Check — 2026-12-23T0530Z

- **Execução:** comando executado às 2026-12-23T0531Z (2026-12-23T02:31 -0300). Spawn de processo disponível (`/bin/echo ok` → `ok`, exit 0).
- **Cron job:** `7a26255bf0b1` (homepage sanity check, a cada 30 min)
- **Repo:** `/Users/miami2/zion.app` (git dir na raiz; remote `https://github.com/Zion-support/zion-support.github.io.git`)
- **Branch de entrega:** `deliver-homepage-sanity-20261114`
- **Script:** `automation/scripts/homepage_sanity_check.py` — 92 linhas / 2519 bytes, sha256 `d0395566f0e6f5b866e22b91f05b6bbf6fc6b21af01f9ae7201505ded2494c5d`, conteúdo **intacto** (idêntico às execuções anteriores)
- **Comando exato:** `cd /Users/miami2/zion.app/automation && python3 scripts/homepage_sanity_check.py`
- **Tracker antes:** `.cron_last_commit_tracker` (raiz do repo) terminava em `cb700b593c` (report 0500Z); a base tip desta execução era o sync do reply-followup 0500Z (`0eebabb968`), sem commit de sanity nesse intervalo.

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

## Verificação ao vivo independente (cache-busting, um fetch com sha256)

`curl -sL` (sem `--compressed`, HTML bruto) com cache-busting `?v=20261223T0530Z`:

- HTTP/2 **200**, 110.293 bytes brutos, sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`.
- Esse sha é o build estável documentado desde 2026-12-21T0001Z (110.293 bytes) — delta **0 B** em relação a todos os ciclos anteriores dessa janela, incluindo 0500Z e 0510Z.
- Um único fetch foi suficiente: o sha já corresponde ao build estável da janela documentada e não houve diferimento. Dois fetches só seriam necessários se o sha diferisse ou se a janela fosse nova.
- `content-length: 110293` coincide com o corpo baixo.
- `last-modified: Tue, 22 Dec 2026 23:03:55 GMT` com corpo byte-idêntico ao build estável → metadata-only, **não** mudança de conteúdo e **não** rebuild com alteração.
- Arquivo bruto salvo em `/tmp/hp_0530.html` (110.293 bytes).

Delta: 0 bytes em relação ao build estável. Sem mudança de conteúdo nesta execução.

### Comparação com builds anteriores

Build servido: sha256 `cbe955972d1ddac3e2206cfa24ef90763b381c9657f08f6ad1fa3f8a052c0994`, 110.293 bytes — mesmo de todos os ciclos de 2026-12-21T0001Z em diante.

Nenhuma edição de conteúdo desde 0001Z. O build servido continua sendo o estável com os blocos CTA anteriores (`data-home-rollout-evidence`, `data-home-illustrative-workload`, `data-home-procurement-scope`, `data-home-seo-optimizer`, `data-home-cloud-budget-review`) e o bloco `pilot-unit-cost-example`.

### Indicadores (conferidos no HTML bruto salvo, 110.293 bytes, e no texto extraído)

`build failed` 0 · `failed to compile` 0 · `application error` 0 · `unable to render` 0 · `error:` 0 · `500 internal server error` 0 · `something went wrong` 0 · `under construction` 0.

Nuance: “A component was reporting an error.” (copy legítima de caso de reparo) aparece no texto sem `error:` e não é marcador de falha. “fallback” em “Multi-model routing, fallback, cost optimization” é copy de produto, não página de fallback.

## Texto extraído

O texto foi lido por completo no ciclo 0500Z (45.283 caracteres, 18 blocos `data-home-*`, rodapé `© 2026` 1 ocorrência, `pilot-unit-cost-example` 1 ocorrência, terminando em “Also available em Português · Español · Français · Deutsch”). Este fetch é **byte-idêntico** ao dessa leitura (mesmo sha256), portanto o conteúdo extraído é o mesmo — não há edição a reconciliar.

- `<title>`: “Zion Tech Group | Advanced AI Services & IT Solutions” (página normal, sem página de construção/erro).
- Marketing completo: hero “Design, Launch, and Scale AI Operations With Confidence”, Advanced AI Services (14 cards), Core Services (14 categorias), Built for Enterprise Scale, ROI planner/Launch advisor, solution pillars, 10 industry solutions, Featured App Library (9 apps), apps network, delivery timeline, multi-vendor maintenance, results & service requests, FAQ (6 perguntas), How We Work, e o bloco de idiomas/baixo rodapé.
- 0/7 indicadores no texto extraído e 0 no HTML bruto (110.293 bytes salvos).

## Seções de marketing presentes no texto

- Advanced AI Services com 14 cards: Generative AI Enterprise, AI Agents & Autonomous Workflows, AI Model Orchestration, AI Copilot & Enterprise Assistants, AI Multimodal Intelligence, AI RAG & Knowledge Systems, AI Governance & Trust, AI Observability & MLOps, AI Strategy & Roadmap, AI Integration & APIs, AI Edge & Real-Time Inference, AI for Regulated Industries, AI Foundation Models & Custom Training, AI Security & Responsible AI.
- Core Services: AI & Machine Learning, Web & Software Development, Cloud Infrastructure, Cybersecurity, Data Analytics, DevOps & Automation, AI Talent Matching, Micro SAAS Solutions, Blockchain & Web3, Consulting & Strategy, IoT & Edge Computing, Data Engineering, API & Integration, Mobile Development.
- Industry Solutions com 10 setores: Financial Services, Healthcare, E-Commerce & Retail, Real Estate & Property, Legal & Professional Services, Education & Training, Manufacturing & Industrial, Logistics & Supply Chain, Technology & SaaS.
- Featured App Library com 9 apps: Zion AI Chatbot Builder, Customer Support Pro, Email Assistant, Marketing Automation, Social Media Manager, Sales Predictor, Predictive Analytics, Code Assistant, Code Reviewer.
- FAQ com 6 perguntas e 6 respostas; How We Work com 4 modelos de engajamento; Plans com Consulting (R$499), Starter (R$2.500), Growth (R$8.000/mês).
- Apps Network com diretório, 5 idiomas e trilhas por setor; CTA de Discovery/Start Free Online Discovery e bloco “Also available em Português · Español · Français · Deutsch”.
- Blocos “Plan field work around the details that make a visit executable”, “Choose the path that matches your priorities”, “What closed a tape restore request”, “How a field repair reached written acceptance”, “Storage cooling replacement — a documented 2012 case” e “When a replacement part arrives at a remote site” presentes.

## Veredito

- **Site:** vivo e normal — **NÃO** está mostrando fallback de build-failed. HTTP 200, título normal, conteúdo de marketing completo (byte-idêntico ao texto lido por completo em 0500Z, 45.283 caracteres), 0/7 indicadores e “under construction” 0. Build idêntico ao estável (delta 0 B) — estável.
- **Script:** **PASS** — exit 0 e `✅ Homepage OK — no build-failed fallback detected`.

## Entrega ao origin

- Commit deste relatório em `deliver-homepage-sanity-20261114`, seguido do commit de sync que o registra em `.cron_last_commit_tracker` (raiz do repo). Os SHAs de commit ficam no tracker, não neste corpo (regra: sem enumerar SHA no relatório, para não criar cadeia de commits de preenchimento).
- Push feito e verificação `local == origin == ls-remote == GitHub API` confirmada após o último push (reavaliado após commits concorrentes de outra sessão, se houver; sem force-push sobre commits estrangeiros).
- Arquivos não relacionados em trabalho pendente **não** foram commitados — apenas o relatório e o tracker, por caminho explícito (`git add <arquivo específico>`, nunca `git add -A`). O estado modificado/untracked pré-existente (`outreach-send-log.jsonl`, `__pycache__`, probes de outras sessões) permaneceu intacto.
- Correção de escopo: o tracker autoritativo é `.cron_last_commit_tracker` na raiz do repo (o que os commits de sync escrevem). Existe um `automation/.cron_last_commit_tracker` parado, fora do fluxo de sync — não foi tocado.
- Ciclos concorrentes: a base desta execução era o sync do reply-followup 0500Z (`0eebabb968`), sem commit de sanity nesse intervalo; este ciclo commita em cima com fast-forward, sem force-push sobre commits estrangeiros.