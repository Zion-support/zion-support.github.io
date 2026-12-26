# Reply-followup loop — 2026-12-26T2004Z

Status: concluído. Loop exit 0 com 0 sinais de ledger; varredura Gmail independente 1h/2h em 20:04Z (10/28 mensagens, 1 página cada, token vazio, 0 erros; 21 threads); 0 envios; ledgers inalterados (SHA iguais ao ciclo de 18:08Z).

- Cron status: ok.
- Inner exit: 0 (`reply_followup_loop.py`).
- Delivery: commit/sync/push conforme seção Entrega, sem amend/force.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git), ts `2026-12-26T20:01:17Z`:

```json
{
  "ts": "2026-12-26T20:01:17.468359+00:00",
  "run_id": "20261226-200117",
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

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. As linhas existentes eram `avoid_duplicate`, `already_sent_ceo_reply`, `bounce_thread_already_present`, `draft_ceo_reply`, `analysis_only`, `sent` de envios anteriores ou `decision: no_reply` — não são inbound. O loop não appenda nada; não houve envio manual neste ciclo. SHA dos três ledgers idênticos ao ciclo de 18:08Z.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`. Executada em 20:04Z, depois do loop de 20:01:17Z. Janelas paginadas com `--max 400` e `--page <token>` até `nextPageToken` vazio; threads lidas com `threads get -a <conta> <threadId>` e mensagens ordenadas pelo header `Date` em UTC.

### Cobertura

- **1h** (`newer_than:1h`): **10 mensagens / 9 threads / 1 página / token vazio / 0 erros**.
- **2h** (`newer_than:2h`): **28 mensagens / 21 threads / 1 página / token vazio / 0 erros**.
- 1h é subconjunto do 2h por id (`missing_in_24h = 0`).
- Reconciliação com o scan de 18:08Z (608 ids na janela deslizante de 24h): **27 ids fora** (18:04–20:04Z, recorte novo), **607 ids mais antigas que 18:04Z** (fora da janela deslizante), **1 id em comum**. Não é truncamento: as duas janelas foram lidas até token vazio. A diferença é de janela deslizante, não de cobertura.
- Um novo GitHub notification (`1a2b3f2d98aa4184`, 20:01–20:04Z) entrou no scan de 20:04Z; é notificação de workflow de próprio Kleber, sem ação.

### Classificação das threads (21)

**Última mensagem externa não automática:**

1. **Winfra** (`1a2b34dbb481e888`, 3 msgs) — `commercial@ziontechgroup.com` 18:36:59Z (Henrique/SOUZA via Commercial) respondeu "há possibilidades; envie proposta"; Carlos respondeu a proposta B2B em 18:41:31Z. Thread do Carlos, fechada por ele; sem ação do Kleber.
2. **OpenAI** (`1a2ada40a97642be`, 36 msgs) — digest interno `[Task Update] Zion` de `noreply@tm.openai.com`, última 19:00:56Z; é triagem de CI interna, não reply. Sem ação.
3. **CajamarTec** (`1a2b27876ef2bfe7`, 8 msgs) — `contato@cajamartec.com.br` 19:01:26Z ack após a mensagem de Carlos 18:49:36Z; thread do Carlos, fechada; sem ação do Kleber.
4. **Samsung** (`1a2b3df5d3755021`, 1 msg, 19:41:28Z) — marketing promocional; sem ação.

Demais threads: **10** com última mensagem de Carlos (prospecção/saída, sem resposta externa) e **7** notificações GitHub (automáticas). Total 21. Nenhum bounce na janela 2h.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); a triagem não encontrou inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber. Nenhum append no ledger de CEO; SHA inalterado.
- **Gap de ledger (pré-existente):** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira (`1a2b1cd5b70ca772`). Registrar o gap, não duplicar envio. Já registrado nos ciclos de 18:08Z/19:04Z.
- **Backlog:** nenhum item novo. Itens existentes não alterados; nenhum ack de cliente abre fio novo neste ciclo.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; `grep` retorna 1 quando não há matches).
- Gmail: 1h = 10 msgs / 9 threads / 1 página / token vazio; 2h = 28 / 21 / 1 página / token vazio; 0 erros; 1h ⊆ 2h; reconciliação 18:08Z (27 fora / 607 mais antigas / 1 em comum) como acima; 21 threads triadas; 0 envios.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); arquivos `.gmail_*`, `__pycache__`, scripts de scan e relatórios antigos não rastreados pré-existentes, não adicionados; o relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114`; no início da entrega `HEAD == 82eab3f0d` (concorrente `chore(sanity): tracker sync 20261226T2001Z`) e `git ls-remote origin refs/heads/deliver-homepage-sanity-20261114 == 82eab3f0d`.

## Post-mortem

- Funcionou: exit 0, ledgers/script estáveis, Gmail paginado até token vazio, slices incrementais verificados por ids, triagem por remetente real e assunto (não por domínio de automação), reconciliação de janela deslizante e ordenação por `Date` em UTC.
- Melhor: manter CajamarTec/Winfra como threads do Carlos fechadas, sem reenvio; registrar o gap do Rohan em vez de duplicar.
- Gaps: loop sem Gmail e com dedupe auto-referente (`send_attempted=0` por construção); ledgers param em 2026-07-12/15/16 (CEO em 2026-12-26T11:14Z); relatórios e scans por disparo acumulam sem poda; commits concorrentes da sanity no mesmo branch; o gap da segunda mensagem do Rohan permanece no ledger.
- **Erro de processo corrigido:** a primeira passada de triagem retornou 0 candidatos porque `parse_date` não tinha `datetime` importado e o `NameError` era engolido por `except Exception`; corrigi o import e rerigurei, obtendo as 4 threads acima (todas sem ação). Regra: validar o parse de `Date` em uma thread conhecida antes de confiar em um count de 0 candidatos.

## Entrega

Plano A/B/C, sem amend/force:

- **A** — commit do relatório por caminho explícito.
- **B** — append do SHA de A nos dois `.cron_last_commit_tracker` (raiz e `automation/`) + commit de sync.
- **C** — re-checar `git ls-remote` e push FF; four-way `local == origin == ls-remote == GitHub API`; verificar `git show HEAD:<tracker> | tail -1 == A` nos dois rastreadores.

Preservar commits estrangeiros concorrentes; se o remote estiver à frente, reconciliar e continuar FF, nunca force-push. A SHA de A é registrada no tracker após o commit; B/C estão na verificação final.