# Reply-followup loop — 2026-12-26T1600Z

Status: concluído. Loop exit 0 com 0 sinais de ledger; varredura Gmail independente de 24h + janelas incrementais 5h/2h/1h; 0 envios manuais; ledgers inalterados.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T16:00:45.866070+00:00",
  "run_id": "20261226-160045",
  "mode": "reply_followup",
  "reply_signals_found": 0,
  "send_attempted": 0,
  "send_succeeded": 0,
  "send_failed": 0,
  "selected": [],
  "errors": []
}
```

## Por que 0 sinais no ledger

O script lê apenas três ledgers (`outreach_monitor/processed/hot_followup_reply_ledger.jsonl`, `lead-crm/outreach_sent_history.jsonl`, `lead-crm/ceo_outreach_ledger.jsonl`) e é cego ao Gmail. Portanto `reply_signals_found=0` é o resultado do ledger, **não** prova de que não houve respostas na caixa de entrada. A varredura independente abaixo é o que fecha a triagem.

| Ledger | Linhas | SHA-256 | Último ts / status |
|---|---:|---|---|
| `lead-crm/ceo_outreach_ledger.jsonl` | 23 | `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04` | 2026-12-26T11:14:40Z (`sent`, SimTax) |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` | 2026-07-15T14:48:34Z (`send_blocked_analysis`) |
| `lead-crm/outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` | 2026-07-16T00:48:23Z (`sent`) |

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. As linhas existentes eram `avoid_duplicate`, `already_sent_manual_send`, `draft_ceo_reply`, `analysis_only` ou `sent` de envios anteriores — não são inbound. O loop não appenda nada; não houve envio manual neste ciclo.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`.

### Janelas de cobertura

- **24h** (`newer_than:24h`), paginado com `--max 400` e `--page` até `nextPageToken` vazio: **615 mensagens / 501 threads / 2 páginas (400 + 215) / token vazio**.
- **5h** (`newer_than:5h`): 79 mensagens / 79 threads / 1 página / token vazio.
- **2h** (`newer_than:2h`): 19 mensagens / 19 threads / 1 página / token vazio.
- **1h** (`newer_than:1h`): 12 mensagens / 12 threads / 1 página / token vazio.
- Reconciliação incremental: todos os IDs de 5h, 2h e 1h estão contidos no 24h (`missing_in_24h = 0`), confirmando que os slices não se perderam e que a janela de 24h foi lida até o fim.
- O scan anterior de 11:08Z registrava 647 mensagens / 521 threads (19 candidatas). O delta 647→615 e 521→501 é **recorte de janela** (início 11:08Z → 16:00Z), não truncamento: as duas páginas do 24h foram lidas até `nextPageToken` vazio e os slices incrementais estão contidos no 24h.

### Classificação das threads com mensagem interna e externa (14)

- **8 fechadas por resposta do Kleber/Carlos:** Rohan (`1a2b0a98e0a7d7ea`), CajamarTec (`1a2b27876ef2bfe7`), FoxTI Storwize (`1a2ae7a57f5117ea`), SimTax (`1a2afc81ce263b1e`), Ameta (`1a2aee384827db38`), FoxTI G610 (`1a2a6a6c36d29f9e`), LogBrew (`1a2ad709c2cb6724`) e BTX (`1a264691f3666abc`). Última mensagem de Kleber/Carlos; sem ação.
- **1 fio interno não do Kleber:** Mariana Pimentel / Leonard Fuchs (`1a2adb40a90a6acb`), última 25/12 18:02:47 -03 ("Favor não fazer o envio de e-mail ao técnico"). Kleber não é participante; rotear a Carlos/SDM.
- **1 acknowledgement externo:** AMM Solutions / Armando Mouaness (`1a2ae004865ad391`), última 26/12 12:33:13Z ("Totalmente compreendido... confidencialidade e parceria"). Fio do Carlos/Commercial; fechado, rotear a Carlos/Commercial. Sem envio do Kleber.
- **3 DSN/bounce (higiene, não reply):** `1a2b087741e832fe` (contato@arctecnologia.com, NXDOMAIN), `1a2b01318b394aee` (contato@gruppy.com.br, 550 5.4.1 access denied) e `1a2b0113e21a62a4` (contato@estokar.com.br, 554 5.7.1 relay access denied). Classificar como invalid/blocked/misconfigured/temporary e tratar como higiene de lista ou retry posterior.
- **1 auto-reply:** FL Tecnologia (`1a2af2a0e52b9b6a`), mensagem automática dizendo "não há necessidade de respondê-la".

### Threads externas-only não automáticas (3)

- XING (`1a2b15be66543877`) — sugestão de contato, não reply.
- Moi Perez / Colorado Computer Techs (`1a2ae9de74716ecd`) — cartão de felicitação endereçado a `ana.martinez@ziontechgroup.com`, não ao Kleber; sem ação.
- Spam digest de `commercial@ziontechgroup.com` (`1a2ae088897079ce`) — notificação de moderação do grupo, contém um cold email de optica; não reply, rotear à moderação comercial.

### Airbnb (app-mediated, sem reply por Gmail)

- `1a2a87ddd9b9d865` — Juliana / Casa com 5 suítes: última mensagem 26/12 15:33:23Z de Denise ("Ok"); o fio anterior pede confirmação de entrada no dia 15/01 após 16h e liberação da data na plataforma. Resposta/liberação no app do Airbnb; verificar antes de 15/01.
- `1a2a90b77a475113` — Bianco / Mansão de 3 andares: última 25/12 18:10:58Z ("Opa. Ok. Entendi..."); resolvido no app.
- 4 notificações únicas de consulta nova (real, mas resposta no app): Sthefany (`1a2ae2d05e87a098`, 1–5 set 2027), Ana Laura Canale (`1a2af8ad934159e8`, 27 fev–1 mar 2027), Fernanda (`1a2af30c91d75b17`, 4–6 jun 2027) e Denise (`1a2aeebb3e82030f`, 16–20 jan 2027, `duplicate_thread` da thread Juliana/5 suítes). Não reenviar; incorporar ao backlog app-side.
- Demais notificações Airbnb (review, pagamento, check-in) e de GitHub/LinkedIn/TikTok/OpenAI/Wincher/Samsung/HPE/Gate: ignorar.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); a triagem não encontrou inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber. Nenhum append no ledger de CEO; SHA inalterado.
- **Gap de ledger:** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`). Registrar o gap, não duplicar envio.
- **Roteamento para terceiros:** AMM → Carlos/Commercial; Mariana/Leonard e Mariana/FGV → Carlos/SDM; 4 consultas Airbnb → app/booking; 3 DSN → higiene/retry posterior.

## Backlog / roteiro

- **Airbnb — Juliana / Casa com 5 suítes** (`1a2a87ddd9b9d865`): última 26/12 15:33:23Z ("Ok", Denise); antes disso, pedido de entrada no dia 15/01 após 16h e liberação da data na plataforma. Resposta/liberação no app; verificar antes de 15/01. A notificação de Denise é `duplicate_thread`, não reenviar.
- **Airbnb / Bianco / Mansão de 3 andares** (`1a2a90b77a475113`): última 25/12 18:10:58Z ("Opa. Ok. Entendi..."); resolvido, sem ação.
- **Airbnb / Sthefany** (`1a2ae2d05e87a098`): consulta 1–5 set 2027 — "a casa é pé na areia? quantos metros da praia?"; pergunta factual, precisa de dado/dados da propriedade ou verificação. Resposta no app; sem preço/estoque/reserva.
- **Airbnb / Ana Laura Canale** (`1a2af8ad934159e8`): consulta 27 fev–1 mar 2027 — "acréscimo de valor para 20 pessoas?"; pergunta comercial, cotação pendente, sem preço sem aprovação. Resposta no app; sem reserva/despacho/aprovação.
- **Airbnb / Fernanda** (`1a2af30c91d75b17`): consulta 4–6 jun 2027 — "dentro do condomínio de Riviera? tem serviço de praia? a piscina é aquecida?"; pergunta factual, precisa de dado/dados da propriedade ou verificação. Resposta no app; sem compromisso.
- **Airbnb / Denise** (`1a2aeebb3e82030f`): consulta 16–20 jan 2027, irmã de Juliana, mesma possibilidade de entrada no dia 15 após 16h; `duplicate_thread` da thread Juliana/5 suítes; não reenviar, incorporar ao backlog de Juliana.
- **Fechados por resposta do Kleber/Carlos (não reabertos):** FoxTI (`1a2a6a6c36d29f9e`), SimTax (`1a2afc81ce263b1e`), Ameta (`1a2aee384827db38`), Rohan (`1a2b0a98e0a7d7ea`, gap do 2º envio), FL Tecnologia (`1a2af2a0e52b9b6a`), LogBrew (`1a2ad709c2cb6724`), BTX (`1a264691f3666abc`), CajamarTec (`1a2b27876ef2bfe7`), FoxTI Storwize (`1a2ae7a57f5117ea`). Sem ação imediata.
- **Roteamento:** Mariana/Leonard (`1a2adb40a90a6acb`) → Carlos/SDM; AMM (`1a2ae004865ad391`) → Carlos/Commercial; 3 DSN → higiene/retry posterior.
- **Notificações/marketing/bounce:** Samsung, HPE, Gate, Xing, TikTok, Wincher, digest OpenAI, spam digest e 3 DSN. Ignorar/higiene.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; sem diff.
- Ledger `lead-crm/outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; `grep` retorna 1 quando não há matches).
- Gmail: 24h = 615 msgs / 501 threads / 2 páginas / token vazio; 5h = 79; 2h = 19; 1h = 12; todos subsets do 24h (`missing_in_24h = 0`); scan anterior 647/521 com delta explicado por recorte de janela.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `__pycache__`/arquivos `.gmail_*`/relatórios antigos não rastreados pré-existentes, não adicionados; o relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega, `HEAD == origin == f8ac773355` (`git merge-base --is-ancestor` ok).

## Post-mortem

- Funcionou: exit 0, ledgers/script estáveis, Gmail paginado até token vazio, slices incrementais verificados como subconjuntos do 24h.
- Melhor: usar 5h/2h/1h como checagem de subconjunto em vez de confiar no recorte; explicar o delta 647→615 como janela, não perda.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14Z); relatórios por disparo acumulam sem poda; `pyc` rastreado e modificado por runs.

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.