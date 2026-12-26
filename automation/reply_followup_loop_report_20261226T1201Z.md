# Reply-followup loop — 2026-12-26T1201Z

Status: concluído. Loop com 0 sinais de ledger; varredura Gmail independente de 24h (643 mensagens / 517 threads / 2 páginas, `nextPageToken` vazio) com 27 threads candidatas (26 com Kleber/Carlos + 1 Telcabos para `commercial@`); 0 ações manuais; ledger de CEO inalterado (23 linhas / SHA `7878f1b2…`); push FF, sem amend/force.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T12:01:33.360000+00:00",
  "run_id": "20261226-120133",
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
| `lead-crm/ceo_outreach_ledger.jsonl` | 23 (antes = depois) | `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04` | 2026-12-26T11:14:40Z, `sent` (SimTax) |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` | 2026-07-15T14:48:34Z, `send_blocked_analysis` |
| `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` | 2026-07-16T00:48:23Z, `sent` |

Nenhum dos três tinha status `replied/reply/inbound_reply/inbound` nem snippet de resposta real antes do envio; as linhas existentes eram `avoid_duplicate`, `already_replied_in_thread`, `already_sent_ceo_reply`, `send_blocked_analysis` ou registros antigos de julho/2026. O loop não appenda nada: `send_attempted=0`, `send_succeeded=0`, `send_failed=0`. O ledger de CEO permanece em 23 linhas e SHA `7878f1b2…` (sem diff).

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`.

### Janela de 24h (fonte principal da triagem)

`newer_than:24h`, paginado com `--max 400` e `--page` até `nextPageToken` vazio: **643 mensagens / 517 threads / 1 página adicional vazia** (400 + 243, rc 0, sem truncamento). Filtros aplicados: mensagens próprias (`SENT`, Kleber/Carlos), notificações automáticas, newsletters, bounces/DSN e spam. Candidato = thread cuja **última mensagem** (ordenada pelo header `Date` no offset do remetente, com fallback em `internalDate`) é de remetente externo humano/plataforma, sem automação. Resultado: **27 threads candidatas** — 26 com Kleber/Carlos no fio + 1 Telcabos destinada a `commercial@ziontechgroup.com`.

| Thread | Último remetente | Último (UTC) | Assunto | Classificação |
|---|---|---|---|---|
| `1a2aac8844821afc` | "Carlos Alcatrão" <carlos@ziontechgroup.com> | 2026-12-25T15:46:24Z | Re: Otto's \| parceria complementar para chamados presenciais de TI | interno |
| `1a264691f3666abc` | "Kleber Garcia Alcatrão @ Zion Tech Group" <kleber@ziontechgroup.com> | 2026-12-25T17:28:58Z | Re: Consulta de cobertura presencial avulsa em Botucatu | interno |
| `1a2ad709c2cb6724` | "Kleber Garcia Alcatrão @ Zion Tech Group" <kleber@ziontechgroup.com> | 2026-12-25T18:51:47Z | Re: LogBrew submission to the Zion Apps Network | interno |
| `1a2adb40a90a6acb` | Mariana Pimentel <mariana.pimentel@ziontechgroup.com> | 2026-12-25T21:02:47Z | Re: URGENTE \| Disponibilidade de suporte storage no Rio de Janeiro — Zion | interno |
| `1a2ae004865ad391` | "Carlos Alcatrão" <carlos@ziontechgroup.com> | 2026-12-26T02:30:36Z | Re: Zion \| Consulta urgente de suporte IBM Storwize V7000 no RJ | interno |
| `1a2b0a98e0a7d7ea` | "Kleber Garcia Alcatrão @ Zion Tech Group" <kleber@ziontechgroup.com> | 2026-12-26T10:02:46Z | Re: Fresher software engineer, 2027 batch | interno |
| `1a2aee384827db38` | "Kleber Garcia Alcatrão @ Zion Tech Group" <kleber@ziontechgroup.com> | 2026-12-26T11:07:12Z | RE: Zion Tech Group \| Urgent availability inquiry — IBM FRU 00L4568 | interno |
| `1a2afc81ce263b1e` | "Kleber Garcia AlcatrÃ£o @ Zion Tech Group" <kleber@ziontechgroup.com> | 2026-12-26T11:14:40Z | Re: SimTax + Zion \| apoio de TI aos projetos de sistemas no setor farma | interno |
| `1a2a6a6c36d29f9e` | "Carlos Alcatrão" <carlos@ziontechgroup.com> | 2026-12-26T11:33:13Z | Re: Zion RFQ \| FoxTI \| 4 Brocade G610, 24 portas FC ativas | interno |
| `1a2ad6d37178a302` | "Mariana (Airbnb)" <express@airbnb.com> | 2026-12-25T13:39:05Z | Lembrete: consulta sobre Mansão espaçosa e única de 3 andares na Riviera… | airbnb |
| `1a2ae1e9845520b0` | Airbnb <automated@airbnb.com> | 2026-12-25T16:52:49Z | Enviamos um pagamento de R$ 5.636,77 BRL | airbnb |
| `1a2ae2d05e87a098` | Airbnb <automated@airbnb.com> | 2026-12-25T17:08:34Z | Sthefany enviou uma consulta para 1 – 5 de set. de 2027 | airbnb |
| `1a2a90b77a475113` | Airbnb <express@airbnb.com> | 2026-12-25T18:10:58Z | RE: Reserva para Mansão espaçosa e única de 3 andares na Riviera… | airbnb |
| `1a2aeb804f17cbdf` | Airbnb <automated@airbnb.com> | 2026-12-25T19:40:23Z | Revise os check-ins dos próximos dois dias | airbnb |
| `1a2aeebb3e82030f` | Airbnb <automated@airbnb.com> | 2026-12-25T20:36:50Z | Denise enviou uma consulta para 16 – 20 de jan. de 2027 | airbnb |
| `1a2af30c91d75b17` | Airbnb <automated@airbnb.com> | 2026-12-25T21:52:18Z | Fernanda enviou uma consulta para 4 – 6 de jun. de 2027 | airbnb |
| `1a2af8ad934159e8` | Airbnb <automated@airbnb.com> | 2026-12-25T23:30:40Z | Ana Laura Canale enviou uma consulta para 27 de fev. – 1 de mar. de 2027 | airbnb |
| `1a2afb93b9205428` | Airbnb <automated@airbnb.com> | 2026-12-26T00:21:21Z | Melina escreveu um comentário sobre você | airbnb |
| `1a2a87ddd9b9d865` | Airbnb <express@airbnb.com> | 2026-12-26T00:48:41Z | RE: Pré-aprovação para Casa com 5 suítes na Riviera de São Lourenço… | airbnb |
| `1a2af15317124b6a` | Daniel Esteves no TikTok <notification@service.tiktok.com> | 2026-12-25T21:22:09Z | 👤 Você conhece Daniel Esteves? | tiktok |
| `1a2affa20f587e98` | TikTok <notification@service.tiktok.com> | 2026-12-26T01:32:13Z | iskey publicou: Pero por supuesto que tengo Espíritu Navideño… | tiktok |
| `1a2af082f1543391` | "Let's Atlantica" <emailmkt@emkt.fidelidadeletsatlantica.com.br> | 2026-12-25T21:07:58Z | Próximo destino: um 2027 cheio de histórias! ✨ | newsletter |
| `1a2b15be66543877` | XING <mailrobot@mail.xing.com> | 2026-12-26T07:58:39Z | Do you know Omid Ahangarani or Jessica Salver? | spam-recrutamento |
| `1a2ad20ad4928114` | Alex do Homer <ajuda@homer.com.br> | 2026-12-25T12:15:28Z | Kleber, obrigada por tudo! | sendgrid-auto |
| `1a2af2a0e52b9b6a` | Contato - FL Tecnologia <contato@fltecnologia.com> | 2026-12-25T21:45:03Z | RE: FL Tecnologia e Zion \| parceria para continuidade de projetos ERP | autoack-posta |
| `1a2ae9de74716ecd` | Moi Perez <coloradocomputertechs@gmail.com> | 2026-12-25T19:11:49Z | Happy Holidays | pessoal-ana |
| `1a2ad209308b42ec` | Relacionamento Telcabos <marketing@telcabos.com.br> | 2026-12-25T12:15:20Z | - ✨ Um Natal de alegria, união e grandes conexões! | marketing-commercial |

Distribuição das 27 candidatas: 9 internas (fechadas por Kleber/Carlos), 10 Airbnb (plataforma), 2 TikTok (notificação), 1 newsletter, 1 spam de recrutamento, 1 automático SendGrid, 1 ack automático de caixa postal, 1 pessoal destinada a `ana.martinez@` e 1 marketing para `commercial@`. Soma 27.

Observação de leitura: a thread `1a2af2a0e52b9b6a` (FL Tecnologia) parecia inbound, mas o corpo é ack automático da caixa postal — "Esta é uma mensagem gerada automaticamente pela caixa postal… Não há necessidade de respondê-la". Não é reply. O Alex do Homer é template SendGrid de um site ("Vitalisa e-mail com tagiene web"), também não. A Moi Perez é felicitação de Natal destinada a `ana.martinez@ziontechgroup.com`, não ao Kleber. O Telcabos é marketing para `commercial@`, não ao Kleber.

### Bounces/DSN (higiene, não são replies)

11 threads com `Mail Delivery Subsystem` no fim: 10 `Failure` + 1 `Delay`. Cinco têm outbound do Kleber no mesmo fio e a falha foi nessa envio: `1a2b087741e832fe` (ARC Tecnologia, darn=arctecnologia.com), `1a2b01318b394aee` (Gruppy, darn=gruppy.com.br), `1a2b0113e21a62a4` (Estokar, darn=estokar.com.br), `1a2adb9a537be835` (All Fast) e `1a23bf18a22656f1` (Aciel Elétrica). As outras 6 são bounces avulsos (`1a2a163598da9514`, `1a2b046a88eccf39`, `1a2b002ad5146810`, `1a2a0274833071df`, `1a2ada54cb465241`, `1a2a4487c397d192`). Classificação: hard bounce/retry posterior ou higiene de lista; nenhum é reply e nenhum gera ação comercial agora.

## Ação manual

Nenhuma. Não houve inbound humano externo genuíno aguardando resposta: as 27 candidatas foram auto-ack, notificação de plataforma, marketing, spam, fio interno de Carlos/Mariana, ou já encerradas por Kleber/Carlos. Portanto não houve envio, não houve append no ledger e não há mensagem id para registrar.

## Backlog

- **FL Tecnologia** (`1a2af2a0e52b9b6a`): ack automático de caixa postal; sem ação. Se chegar resposta humana depois, responder então.
- **Alex do Homer** (`1a2ad20ad4928114`): template automático SendGrid; sem ação.
- **Moi Perez / Colorado Computer Techs** (`1a2ae9de74716ecd`): felicitação de Natal para `ana.martinez@ziontechgroup.com`; não é do Kleber. Roteir a Ana se for relevante.
- **Telcabos** (`1a2ad209308b42ec`): marketing para `commercial@ziontechgroup.com`; não é reply nem do Kleber.
- **XING** (`1a2b15be66543877`): spam/recrutamento automatizado; ignorar.
- **Let's Atlantica** (`1a2af082f1543391`): newsletter de marketing; ignorar.
- **Airbnb (10 threads):** notificações/consultas/pagamentos de plataforma; respostas ocorrem pelo Airbnb, não por e-mail. Sem ação no reply-followup.
- **TikTok (2):** notificações de rede social; ignorar.
- **FoxTI** (`1a2a6a6c36d29f9e`): última mensagem do Carlos 26/12 11:33:13Z, 2 min após o FoxTI; fechada.
- **SimTax** (`1a2afc81ce263b1e`): ack manual do Kleber 26/12 11:14:40Z (ledger); aguardando retorno de Rita após 04/01/2027.
- **Ameta** (`1a2aee384827db38`): última do Kleber 26/12 11:07:12Z; fechada.
- **Rohan Krishna** (`1a2b0a98e0a7d7ea`): ack manual 26/12 10:02:35Z (ledger); aguardando evento de vaga 2027.
- **AMM Solutions** (`1a2ae004865ad391`): Kleber respondeu 26/12 02:11:30Z; Carlos fechou 02:30:36Z. Aguardando reserva escrita/estimativa; sem nova ação.
- **LogBrew** (`1a2ad709c2cb6724`): última do Kleber 25/12 18:51:47Z; encerrada.
- **BTX Systems** (`1a264691f3666abc`): última do Kleber 25/12 17:28:58Z; aguardando comprovante de inscrição/situação cadastral do cliente.
- **Otto's** (`1a2aac8844821afc`): thread do Carlos (última 25/12 15:46:24Z); Kleber não é o dono.
- **Fio interno Carlos/Mariana/Leonardo** (`1a2adb40a90a6acb`): última 25/12 21:02:47Z; não é do Kleber. Seguir com Carlos/SDM.
- **Bounces (11):** retry/higiene; os 5 com outbound do Kleber podem precisar de reenvio/endereço validado só se o fio continuar relevante. Nenhum é reply.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04` antes e depois; sem diff.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; sem diff.
- Ledger `outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design; sends manuais usam `status: sent`).
- Gmail: 24h = 643 msgs / 517 threads / 2 páginas, `nextPageToken` vazio; 27 candidatas (soma por categoria = 27); 32 fios lidos no total (27 candidatas + 5 bounces com outbound do Kleber); 0 envios; 0 appends.
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); arquivos `.gmail_*`, `__pycache__` e relatórios antigos não rastreados pré-existentes, não adicionados; apenas o relatório e os trackers são commitados.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit; não `hero-carousel`).

## Post-mortem

- O que funcionou: paginação com token esgotado (400 + 243) sem truncamento; leitura do header `Date` no offset de cada remetente antes de ordenar; leitura do corpo para descartar o ack automático do FL e o template SendGrid do Homer; reconciliação com outbound do Kleber/Carlos no mesmo fio (AMM, FoxTI, Otto's, BTX, Rohan, SimTax).
- O que poderia ser melhor: o loop continua sem caminho de leitura do Gmail — `0` só é confiável porque a triagem independente roda sempre. Uma varredura 24h completa custa ~2 min e 643 mensagens; alternativa é 24h diário + janelas incrementais de 1h/2h. Também: a extração do corpo de DSN `multipart/report` não foi aprofundada nesta leitura (ficou em classificação por `darn`/tipo); se for operacionalizar retry, vale parser específico para Diagnostic-Code. E o gerador de candidatos escreveu o último id sem newline final, o que deixou 1 thread (Telcabos) de fora do laço de fetch; foi capturado e lido, mas o gerador deve terminar com newline.

## Gap check

- GAP: `reply_followup_loop.py` não lê Gmail; `0` não é prova de ausência de respostas. Ação: manter a varredura independente obrigatória em todo ciclo.
- GAP: a triagem depende de arquivo temporário de candidatos com newline final; ação: garantir newline ao gerar a lista (ou usar `while IFS= read -r` com `|| [ -n "$t" ]`).

## Entrega

- Report: `automation/reply_followup_loop_report_20261226T1201Z.md`
- Commit: `chore(reply-followup): report 20261226T1201Z (0 loop signals, Gmail 24h scan 643 msgs/517 threads/27 candidates, 0 manual sends, ledger unchanged 23 lines)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261226T1201Z` — SHA do report anexado a `/Users/miami2/zion.app/.cron_last_commit_tracker` e a `automation/.cron_last_commit_tracker`.
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.
