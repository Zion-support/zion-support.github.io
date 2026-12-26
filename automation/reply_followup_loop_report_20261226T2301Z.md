# Reply-followup loop — 2026-12-26T2301Z

Status: concluído. Loop exit 0 com 0 sinais de ledger; varredura Gmail independente de 3h (20:02:45Z–23:00Z) com 28 mensagens / 25 threads / 1 página e token vazio; 0 envios manuais; ledgers inalterados (23/1/11 linhas, mesmos SHA).

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T23:01:24.636183+00:00",
  "run_id": "20261226-230124",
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
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` | 2026-07-16T00:48:23Z (`sent`) |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` | 2026-07-15T14:48:34Z (`send_blocked_analysis`) |
| `lead-crm/ceo_outreach_ledger.jsonl` | 23 | `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04` | 2026-12-26T11:14:40Z (`sent`, SimTax) |

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. As linhas existentes eram `avoid_duplicate`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `draft_ceo_reply`, `analysis_only`, `sent` de envios anteriores ou `decision: no_reply` — não são inbound. O loop não appenda nada; não houve envio manual neste ciclo. SHA dos três ledgers idênticos ao ciclo anterior (2200Z).

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Varredura em 23:0xZ em janela deslizante de 3h (`newer_than:3h`), listagem paginada com `--max 400` e `nextPageToken` vazio; threads lidas com `threads get -j -a kleber@ziontechgroup.com <threadId>` e mensagens ordenadas por `internalDate`/header `Date` em UTC. Só threads com mensagem externa não automática entram como candidatas; a última mensagem de cada thread foi reclassificada por remetente real (Kleber, Carlos, terceiro ou notificação).

### Janelas e cobertura

- **3h** (`newer_than:3h`): **28 mensagens / 25 threads / 1 página**, `nextPageToken` vazio, 0 erros. Início efetivo 20:02:45Z, depois da triagem de 20:04Z (que cobria até 19:41Z) e antes da varredura de 22:00Z.
- **Reconciliação com 2200Z:** as 13 candidatas do scan de 22:00Z têm última mensagem antes de 20:02Z (19:41Z no máximo), então a janela de 3h não reabre nenhuma delas. Não há thread nova com cliente respondendo no intervalo 20:02–23:00Z.
- A lista de mensagens omite To/Cc; por isso a triagem foi feita nas threads, não no list. A ordem da listagem não é cronologia; a ordenação foi no `internalDate`/header `Date`.

### Classificação das 25 threads

**13 threads com último mensaje do Carlos (saída para prospectos, sem resposta do cliente):**

- 20:31Z CompBem — `contato@compbem.com.br` (1 msg)
- 21:02Z FlexPDV — `comercial@flexpdv.com` (1 msg)
- 21:09Z Sistel — `relacionamento@sistelenergiaconfiavel.com.br` (3 msgs; Kleber em Cc, Carlos remetente/owner)
- 21:18Z Grupo Engenho — `ral@engenhocorp.com` (1 msg)
- 21:26Z Visual Informática — `contato@visualinfor.com.br` (1 msg)
- 21:41Z TechMaster — `techmaster.infor@gmail.com` (1 msg)
- 21:49Z Goldpel — `goldpel@hotmail.com` (1 msg)
- 21:58Z Rainha Isabel — `contato@rainhaisabel.com.br` (1 msg)
- 22:06Z Mobrasma — `producao@mobrasma.com.br` (1 msg)
- 22:13Z Ferrara — `compras@ferrara.ind.br` (1 msg)
- 22:22Z Vazante Agropecuária — `compras@vazanteagropecuaria.com.br` (1 msg)
- 22:38Z Denisoft — `contato@denisoft.com.br` (1 msg)
- 22:46Z Transleste — `contato@transleste.com` (1 msg)

Todas são envio de prospecção do Carlos; a última mensagem é dele, não há inbound posterior. Não são fio do Kleber a responder (o Sistel tem Kleber em Cc, mas o Carlos é o remetente/owner).

**12 threads automatizadas/bounces, sem resposta de cliente:**

- 10 threads de notificação GitHub (run failed / PR updates), incluindo 36 e 14 mensagens de ações; nenhuma pede resposta por e-mail.
- 1 thread de tarefa ChatGPT (`[Task Update]`, 40 mensagens) — notificação automatizada.
- 1 thread de bounce do Astral Cloud (`1a2a4487c397d192`): 1 envio do Kleber em 23/12 19:02Z + 2 delay + 1 failure DSN em 26/12 21:06Z. É higiene de lista/bounce, não reply.

**0 inbound externo não automatizado cuja última mensagem seja do cliente.** O único inbound de cliente no backlog anterior (CajamarTec, 19:01:26Z) foi re-verificado: endereçado ao Carlos apenas, CC commercial/sdm, Kleber não participa — fio do Carlos/Commercial, não do Kleber.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); a triagem não encontrou inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber por e-mail. Nenhum append no ledger de CEO; SHA inalterado.
- **Gap de ledger (pré-existente):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`). Registrar o gap, não duplicar envio.
- **Roteamento para terceiros:** CajamarTec, AMM e FoxTI → Carlos/Commercial; Airbnb (Riviera, Ana Laura, Melina) → app/booking; GitHub/ChatGPT/DSN → ignorar/automação.

## Backlog

- **Airbnb / app:** responder à consulta da Ana Laura (27 fev–1 mar 2027) em até 24h (~23:30Z 26/12 — cerca de 30 min após este run); escrever o comentário da Melina (18–20 dez); confirmar a entrada após 16h no dia 15/01 para a reserva de 16–20 jan e a diarista solicitada pela Juliana, no app/booking. São ações de app/booking, não de e-mail; este loop não as fecha.
- **Carlos / Commercial:** CajamarTec (faturamento individual por atendimento, NF após execução, 30 dias, sem reserva/contratação); AMM (diagnóstico FGV, disco original 900 GB FRU 00L4568, 600 GB não equivalente, estimativa após diagnóstico); FoxTI FRU (proposta R$ 2.973,00 CIF RJ, validação técnica/comercial pendente, sem aceite).
- **Backlog existente:** confirmação/liberação das reservas Airbnb 15–20 jan 2027 (entrada após 16h no 15/01) antes de 15/01; consultas Sthefany/Ana Laura/Fernanda/Denise respondidas no app; AMM e Mariana apenas roteamento.
- **Novo backlog de e-mail:** nenhum. Nenhum cliente respondeu no intervalo 20:02–23:00Z.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; `grep` retorna 1 quando não há matches).
- Gmail: 3h = 28 msgs / 25 threads / 1 página / token vazio / 0 erros; reconciliação com 2200Z por id de thread (nenhuma candidata nova com última mensagem do cliente).
- `git status`: `lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); arquivos `.gmail_*`, `__pycache__`, scripts de scan e relatórios antigos não rastreados pré-existentes, não adicionados; o relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; antes da entrega `HEAD == ba11695242093ef6ea0376f94bc522cf427f51bd` e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == ba11695242093ef6ea0376f94bc522cf427f51bd` (concorrente de 22:00Z). Re-checar `git ls-remote` imediatamente antes do push; se o remote estiver à frente, reconciliar e manter FF, nunca force-push.

## Post-mortem

- Funcionou: exit 0, ledgers/script estáveis, varredura de 3h completa com token vazio, classificação por remetente real e propriedade da thread (Kleber vs Carlos vs app/automação), bounce classificado como higiene e não reply, CajamarTec verificado como fio do Carlos.
- Melhor: separar “thread com qualquer mensagem externa” de “thread cuja última mensagem é externa” — isso manteve as 13 saídas do Carlos fora da lista de ações e identificou o bounce como DSN, não reply.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14:40Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes da sanity no mesmo branch; o campo `date` da listagem carrega offset do remetente, então a ordenação por mensagem foi feita no header `Date` da thread; a janela de 3h só fecha a triagem porque a triagem de 20:04Z cobriu até 19:41Z — sem essa pré-cobertura, seria necessário um scan de 24h.
- `[GAP: um scan de 3h precisa de pré-cobertura verificada até seu início; adicionar checagem de que a triagem anterior cobre o início da janela, senão falhar/limitar em vez de reportar 0]`.

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.