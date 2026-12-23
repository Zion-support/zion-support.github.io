# Reply-followup loop — 2026-12-23T2005Z

## 1. Execução

- Comando: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: `0`
- JSON emitido:

```json
{"ts": "2026-12-23T20:01:03.940517+00:00", "run_id": "20261223-200103", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

- `automation/reports/reply-followup-loop-latest.json` atualizado com os mesmos campos (gitignored).
- Cap de 3 envios/run: 0 selecionados, 0 tentativas, 0 erros.

## 2. Por que 0 sinais no ledger

O script lê apenas três ledgers e é cego ao Gmail:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 linhas; statuses `sent_found` (1), `already_replied_in_thread` (2), `bounce_thread_already_present` (2), `already_sent_ceo_reply` (3) e 3 sem status reconhecível. Nenhum `replied`/`inbound_reply`.
- `lead-crm/outreach_sent_history.jsonl` — 1 linha, `send_blocked_analysis` (2026-07-15).
- `lead-crm/ceo_outreach_ledger.jsonl` — 14 linhas antes da varredura, todas `sent`/manuais, última `2026-12-23T11:06:00Z`; sem `trigger: inbound_reply`.

Os três ledgers ficaram byte-idênticos ao estado antes da execução (só o append manual posterior alterou o terceiro):

- `hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`.
- `outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
- `ceo_outreach_ledger.jsonl`: 14 linhas / SHA `4f4a10f24e5549cb80eb3e86cd5e8526fdfba115867fe4b7589604299a91dd8c` antes; 16 linhas / SHA `05c0cff394f0320271644b81659284265eefbc92236f2ab70bda615756e32525` depois do append manual.
- `grep -c followup_sent` = 0 nos três.

Portanto, 0 no ledger **não** prova ausência de respostas. A varredura independente abaixo foi obrigatória.

## 3. Varredura independente do Gmail (somente leitura)

```
gog gmail messages list -j --max 400 --all -a kleber@ziontechgroup.com "newer_than:24h"
```

- 1210 mensagens em 24h, 1 página, `nextPageToken` vazio ao final (`--all` evitou o corte silencioso de 400).
- Filtros: remetente próprio (`*@ziontechgroup.com`), `SENT`, notificações/automatizados (`noreply@`, `notifications@`, `github.com`, `mailer-daemon`, listas, newsletters, avisos de reserva/calendário, "resposta automática", alertas de portal).
- Resultado: **92 threads candidatas** (não-self, não-automáticas, não-SENT) / **68 com última mensagem externa** / **45 após filtro grosseiro de automáticos e promoções**.
- 92 threads buscadas com `threads get -j`; 0 erros. A última mensagem de cada thread foi determinada pelo header `Date`/`internalDate` no offset próprio convertido para UTC, não pela ordem da lista.

### Itens novos após o relatório 1805Z (18:05Z / 15:05 local)

| Thread | Último inbound (UTC) | Remetente | O que é | Ação |
|---|---|---|---|---|
| `1a2a3d4abd42b6af` | 18:53:19 | G.I SOLUÇÕES / Gabriel | Proposta revisada: R$ 6.300,00 instalação + elevador hidráulico opcional R$ 1.900,00 (R$ 7.900,00 juntos); 100% após aceite/NFS-e sem adiantamento; preço fixo para PO até 30/04/2027 e execução até 31/05/2027; sem retirada de discos/movimentação manual sem OEM e segurança; firmware conforme OEM, sem especialista homologado | **Enviado** — ack da proposta revisada + pedido dos dois atestados |
| `1a2a04fe93613f4e` | 20:01:40 | Ingrid Assad (ScBrasil) | "Favor, me retirar de cópia da tratativa e manter apenas a consultora responsável, a Lailla" | **Enviado** — confirmado para Lailla, Ingrid retirada da cópia |
| `1a21f0e4e2feb3a9` | 19:40:18 | AmbarTec / Livonio | "Perfeito, muito obrigado... ficamos à disposição... quando tiverem confirmação da janela, altura ou vistoria, é só nos acionar" | Nenhuma — reconhecimento de cortesia após a saída do Kleber em 19:30; thread fechada |

O fio `1a22b2c2ec87e007` (HLTI/Heberline) também foi reconstruído: a saída do Carlos em 19:15Z fixou R$ 6.230,00 global e novas perguntas; a última mensagem é do Carlos, não do fornecedor, então não é inbound novo. O backlog de HLTI do ciclo 1805Z ficou fechado por ele.

### Classificação das demais threads externas (resumo)

- **Fechadas por saída do Kleber/Carlos, só cortesia externa:** Nicodemos/CLS (`1a2239c0dc35e8d9`, "Certo Carlos, seguimos à disposição" após o encerramento de Carlos em 16:31), Primex (`1a255a1ccef449d8`, "Entendi perfeitamente... Agradeço pela compreensão" após o fechamento do Carlos em 12:26), AmbarTec (`1a21f0e4e2feb3a9`, acima).
- **Bloqueado por dado/decisão interna:** Nadya/Sensitive (`1a267699c4065787`) — aguarda dados mínimos do Kleber (dimensões, pesos embalados, valor declarado, condições fiscais, continuidade/janela) para ela encaminhar a proposta; Pamella/ScanSource (`1a2a3248d995b771`) — cotação recebida de R$ 128.542,72 (4 packs SQL Server 2025 Standard core, válida até 31/12, restrição de repasse), aguardando revisão/pricing do Kleber.
- **Resposta clara, sem pergunta aberta:** André Malige/Mans Network (`1a2a29838a5872fb`) — "leider nicht verfügbar" (não disponível) para 4 x Brocade G610; encerra-se sem ação.
- **Ação fora do e-mail:** Hemmersbach (`1a2a2b498e353de8`) — lembrete de assinatura/formulário de background check para engenheiros, expira 08/01/2027; completar no Zoho Sign. `falecom` (`1a2a2ed849329692`) — solicitação automática de esclarecimento/impugnação do Portal de Compras Públicas para PE 17/2026 (SSD SATA), com aviso "não responda"; responder no portal + revisão jurídica/compras.
- **Status atualização, sem resposta necessária:** HCL/Shriparna (`1a2652de1144f688`) — aguardando feedback do cliente, esperado 1ª/2ª semana de jan/2027; Kleber já disse em 22/12 que não tem data confiável.
- **Notificações automáticas de portal:** AGIS (4 threads: `1a2a2dcf3935b1ca`, `1a2a2ce19c72ee2d`, `1a2a25a8d9aa0269`, `1a2a179a0cb8b5ea`) — "sua solicitação foi atualizada", sem resposta; `falecom` entra neste grupo mas com ação de esclarecimento no portal.
- **Sem ação (marketing/promo/notificação/espúrio):** Vodanet, Baccarelli/Ingram, Kenlo, EMSD, Itaú, Meta, Bradesco, Samsung, Waiken (comunicado tributário), TikTok Shop, Alexandre/Outmarketing, HeyGen, Alex do Homer, Semrush, Hugo via ALL, Geekflare, Restaurante Jangada (2), EngCabling (agradecimento), marbella (ack automático), Dhravya/Supermemory, Exa, ByteSize, MonetizeMore, Thoms/v2jets (follow-up não solicitado), Marcelo Pinto/Positivo (prospecção fria), Airbnb (review/reserva).
- **Fio do Carlos, não da conta Kleber:** HLTI (`1a22b2c2ec87e007`) — Kleber é CC; a última saída é do Carlos em 19:15Z. Não responder da conta Kleber.

## 4. Ação manual

**2 envios** via `gog gmail send` (conta `kleber@ziontechgroup.com`, `--thread-id`, `--cc commercial@ziontechgroup.com`), ambos verificados com `threads get -j`:

1. **G.I SOLUÇÕES** — thread `1a2a3d4abd42b6af`, message id `1a2a4817d235723e`. Ack da proposta revisada (R$ 6.300,00 + opcional R$ 1.900,00; R$ 7.900,00 juntos; 100% em até 15 dias após aceite/NFS-e sem adiantamento; fixo até 30/04/2027 e execução até 31/05/2027), pedido dos dois atestados com dados de terceiros ocultos, confirmação de sem retirada de discos/movimentação manual sem OEM e avaliação de segurança, firmware conforme OEM, modelo do elevador para aprovação antes da PO. Sem reserva ou compromisso.
2. **ScBrasil / Lailla** — thread `1a2a04fe93613f4e`, message id `1a2a4818119c22ab`. Confirmado que Lailla permanece como contato responsável e Ingrid foi retirada da cópia, conforme o pedido de 20:01:40. Sem reserva ou compromisso.

Verificação: nos dois threads o último id confere com o message id; `To`/`Cc` corretos; `In-Reply-To` e `References` presentes; thread passou de 4→5 e 14→15 mensagens respectivamente.

Append no ledger `lead-crm/ceo_outreach_ledger.jsonl` em binário com `b'\r\n'`: 2 linhas, `status: sent`, `trigger: inbound_reply`, `source: gog_gmail`, `purpose`, `note`. `git diff` mostra exatamente `2 insertions(+)`, CRLF preservado.

## 5. Backlog

**Novo neste ciclo (bloqueado/sem envio):**

- `1a267699c4065787` — Nadya / Sensitive: aguardando dados mínimos do Kleber (dimensões, pesos embalados, valor declarado, condições fiscais, continuidade e janela) para a Sensitive encaminhar a proposta. Última 15:45Z. Próximo passo: Kleber/Carlos enviar os dados; depois Nadya envia a proposta. Sem autorização de coleta/reserva.
- `1a2a3248d995b771` — Pamella / ScanSource: cotação de 4 packs SQL Server 2025 Standard core (R$ 128.542,72, válida até 31/12, restrição de repasse). Última 14:44Z. Próximo passo: Kleber revisar preço/condições e responder; sem PO/reserva.
- `1a2a29838a5872fb` — André / Mans Network: "leider nicht verfügbar" (não disponível) para 4 x Brocade G610. Última 12:27Z. Resposta clara, sem pergunta aberta; opcional agradecimento, sem envio automático.
- `1a2a2b498e353de8` — Hemmersbach: lembrete de assinatura/background check para engenheiros, expira 08/01/2027. Ação no Zoho Sign, não por e-mail.
- `1a2a2ed849329692` — `falecom` / Portal de Compras Públicas: esclarecimento/impugnação automática para PE 17/2026 (SSD SATA), "não responda"; responder no portal + revisão jurídica/compras.
- `1a2652de1144f688` — HCL/Shriparna: status (aguardando feedback do cliente, esperado 1ª/2ª semana de jan/2027). Sem resposta necessária; monitorar.
- `1a2a409b3c86dd55` — Marcelo Pinto/Positivo: prospecção fria. Sem ação.
- `1a25c4b97cee0252` — Thomas/v2jets: follow-up não solicitado de aviação particular. Sem ação.

**Carregado de ciclos anteriores, com reconciliação:**

- `1a22b2c2ec87e007` — HLTI/Heberline: fechado por saída do Carlos em 19:15Z (R$ 6.230,00 global + perguntas). Não é inbound para a conta Kleber (fio do Carlos, Kleber CC).
- `1a21f0e4e2feb3a9` — AmbarTec: fechado por saída do Kleber em 19:30Z + reconhecimento de cortesia de Livonio em 19:40Z. Próximo passo continua sendo a validação documental/xFusion do Kleber, sem reserva.
- `1a2239c0dc35e8d9` — Nicodemos/CLS: fechado por saída do Carlos em 16:31Z; reconhecimento de cortesia em 17:56Z. Sem ação.
- `1a255a1ccef449d8` — Primex: fechado por saída do Carlos em 12:26Z; reconhecimento de cortesia em 12:32Z. Sem ação.
- `1a2a04fe93613f4e` — ScBrasil: ação executada nesta ciclo (resposta a Lailla em 20:04Z); a thread segue apenas na validação da cotação, sem PO.

**Encerrado neste ciclo:** G.I (`1a2a3d4abd42b6af`) e ScBrasil (`1a2a04fe93613f4e`) com respostas manuais; HLTI e AmbarTec por saída do Kleber/Carlos.

**Marketing/promo/notificação/espúrio (sem ação):** listadas no resumo da seção 3, além das notificações de portal AGIS.

## 6. Verificação

- Loop: exit 0; `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers: 11/1/16 linhas; SHAs `21872e53...`, `78633093...`, `05c0cff3...`; `grep -c followup_sent` = 0 nos três (o loop não enviou; os 2 envios manuais estão com `status: sent`).
- `git diff -- lead-crm/ceo_outreach_ledger.jsonl` = `2 insertions(+)`, CRLF preservado.
- Threads enviadas: último id `1a2a4817d235723e` (G.I) e `1a2a4818119c22ab` (ScBrasil); `To`/`Cc` e `In-Reply-To`/`References` conferidos; counts 5 e 15 mensagens.
- Git: branch `deliver-homepage-sanity-20261114`; relatório commitado por caminho explícito; append do SHA em `.cron_last_commit_tracker` (raiz); commit de sync; push FF sobre a ponta remota atual (sem amend/force); quatro-way local == origin == ls-remote == GitHub API em `refs/heads/deliver-homepage-sanity-20261114` (não o `HEAD` default, que aponta para outro ramo); dirty/untracked pré-existentes intactos.

## 7. Post-mortem

- O que funcionou: `--all` evitou o falso zero de 400 mensagens; a ordenação por `internalDate`/`Date` em UTC evitou tratar como "última" uma mensagem anterior a uma resposta do Kleber/Carlos; a reconciliação com saídas do Carlos fechou HLTI, AmbarTec, CLS e Primex sem falso backlog; o append manual em binário preservou CRLF e o diff ficou em 2 inserções.
- O que pode ser melhor: `reply_followup_loop.py` continua sem leitura de Gmail, então `reply_signals_found=0` é fácil de confundir com "sem respostas"; um adapter somente leitura de Gmail (listar threads, comparar última mensagem com outbound e emitir sinais) tornaria o loop auto-verificável. O template genérico da conta `kleber@` não serve para fios comerciais do Carlos; e os relatórios acumulam sem poda (há centenas de `reply_followup_loop_report_*.md` untracked).
- Gaps:
  - `[GAP] reply_followup_loop.py não consulta o Gmail — 0 sinais não é prova de ausência de replies`.
  - `[GAP] Nadya e Pamella ficaram backlogged por dado/decisão interna; requer ação de Kleber/Carlos`.
  - `[GAP] Hemmersbach e falecom exigem ação fora do e-mail (Zoho Sign/portal + jurídico/compras)`.
  - `[GAP] relatórios por ciclo acumulam sem poda`.
- Regras:
  - `[loop reports 0 signals] → sempre rodar varredura Gmail independente com --all antes de tratar 0 como "sem respostas"` (observado 2026-12-23: 1210 mensagens, 92 threads candidatas, 68 com última externa, 45 após filtro grosseiro).
  - `[quote/proposta de parceiro com decisão comercial pendente] → backlog para o dono do fio, sem envio automático` (Pamella: Kleber; Nadya: Kleber/Carlos).
  - `[thread do Carlos com Kleber em CC] → não responder da conta kleber@; backlog para o Carlos` (HLTI).
  - `[pedido administrativo explícito de remoção de CC] → responder confirmando a mudança ao destinatário que deve permanecer, sem CC na remetente removida` (ScBrasil/Lailla).

## 8. Entrega

- Commit do relatório: `chore(reply-followup): report 20261223T2005Z — exit 0, 0 ledger signals, 2 manual sends (G.I, ScBrasil/Lailla), Nadya/Pamella backlogged, HLTI/AmbarTec/CLS/Primex closed by outbound`.
- Append do SHA do commit em `.cron_last_commit_tracker` (raiz do repo).
- Commit de sync: `chore(sync): tracker sync for reply-followup 20261223T2005Z`.
- Push FF sobre a ponta remota atual (sem amend/force); re-check de `ls-remote` antes do push; quatro-way local == origin == ls-remote == GitHub API; commit por caminho explícito; dirty/untracked pré-existentes intactos.