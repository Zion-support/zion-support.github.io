# Reply-followup loop — 2026-12-26T1300Z

Status: concluído. Loop exit 0 com 0 sinais de ledger; varredura Gmail independente de 24h (650 mensagens / 524 threads / 2 páginas, `nextPageToken` vazio) → 18 candidatos com último externo; 0 envios manuais; ledger de CEO inalterado (23 linhas / SHA `7878f1b2…04`); backlog/roteiro de 5 fios (1 Carlos-owned AMM, 1 Airbnb app-side/verify, 1 interno Leonard, 2 para Ana/HR); 9 DSN de bounce como higiene, não reply.

## Comando / saída

```bash
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit code: `0`.

JSON do loop (`automation/reports/reply-followup-loop-latest.json`, ignorado pelo git):

```json
{
  "ts": "2026-12-26T13:00:33.901738+00:00",
  "run_id": "20261226-130033",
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

| Ledger | Linhas | SHA-256 | Último ts |
|---|---:|---|---|
| `lead-crm/ceo_outreach_ledger.jsonl` | 23 | `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04` | 2026-12-26T11:14:40Z (`sent`, SimTax) |
| `lead-crm/outreach_sent_history.jsonl` | 1 | `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81` | 2026-07-15T14:48:34Z (`analysis_only`/`send_blocked`) |
| `lead-crm/outreach_monitor/processed/hot_followup_reply_ledger.jsonl` | 11 | `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6` | 2026-07-16T00:48:23Z (`sent`) |

Nenhum registro dos três ledgers tinha status `replied/reply/inbound_reply/replied_inbound/inbound` nem snippet com sinal de resposta real antes do envio manual. As linhas existentes eram `avoid_duplicate`, `already_sent_manual_send`, `draft_ceo_reply`, `analysis_only` ou `sent` de envios anteriores — não são inbound. O loop não appenda nada; não houve envio manual neste ciclo.

## Varredura independente do Gmail (somente leitura)

Conta: `kleber@ziontechgroup.com`.

### Janela de 24h (fonte principal da triagem)

`newer_than:24h`, paginado com `--max 400` e `--page` até `nextPageToken` vazio: página 1 = 400 mensagens com `nextPageToken` preenchido; página 2 (`--page 08823616350637197614`) = 250 mensagens e token vazio. Total: **650 mensagens / 524 threads** (rc 0, sem truncamento). Aplicando filtro de automáticos, notificações, bounces e spam, restaram **18 threads com último mensagem externo** envolvendo Kleber (ou Carlos, no caso de fios internos). Todos foram lidos com `gog gmail threads get -a kleber@ziontechgroup.com <threadId> -j`.

Atenção à lista bruta: o `messages list` não traz `To`/`Cc` (vem `null`), então a triagem de "Kleber envolvido" foi feita no corpo do thread, não no list. Também o campo `date` do list é naive e pode carregar o offset do remetente; a ordenação final usou `internalDate`/header `Date` de cada thread.

| Thread | Remetente do último | Última (-03) | Classificação |
|---|---|---|---|
| `1a2ae004865ad391` | Armando Mouaness <amohamed@ammsolutions.com.br> | 26/12 09:33 | **Backlog — Carlos/Commercial.** Último inbound TO `carlos@`, Kleber em Cc; Kleber já respondeu 02:11:30Z e Carlos 02:30:36Z. Kleber não é o dono do fio atual. |
| `1a2a6a6c36d29f9e` | Carlos Alcatrão <carlos@ziontechgroup.com> | 26/12 08:33 | Fechado pelo Carlos (11:33:13Z) após inbound da FoxTI (11:31:01Z). Sem ação do Kleber. |
| `1a2afc81ce263b1e` | Kleber Garcia Alcatrão <kleber@ziontechgroup.com> | 26/12 08:14 | Fechado pelo Kleber (11:14:40Z) após aviso de férias da Rita Alves/SimTax (00:37:40Z). |
| `1a2aee384827db38` | Kleber Garcia Alcatrão <kleber@ziontechgroup.com> | 26/12 08:07 | Fechado pelo Kleber (11:07:12Z) após Jan Nielsen/Ameta (11:05:11Z), pedindo confirmação do FRU na segunda. |
| `1a2b0a98e0a7d7ea` | Kleber Garcia Alcatrão <kleber@ziontechgroup.com> | 26/12 07:02 | Fechado pelo Kleber (10:02:35Z e 10:02:46Z) após Rohan Krishna (09:58:39Z). **Gap:** ledger registra só o primeiro envio (message id `1a2b1cd5b70ca772`); o segundo (MID `<CAKmgny3eqwHzPdUiO3DRdw6u26D1_+VJug4dAx48_Oo7jDC6jw@mail.gmail.com>`, 11s depois) não está no ledger. Sem novo envio. |
| `1a2b15be66543877` | XING <mailrobot@mail.xing.com> | 26/12 04:58 | Não é do Kleber: destinatário `ana.martinez@ziontechgroup.com`. Recrutamento/Xing; rotear a Ana/HR se houver follow-up. |
| `1a2affa20f587e98` | TikTok <notification@service.tiktok.com> | 25/12 22:32 | Notificação social ("iskey publicou…"). Ignorar. |
| `1a2a87ddd9b9d865` | Airbnb (Juliana) <express@airbnb.com> | 25/12 21:48 | **Backlog — Airbnb app/verify.** Hóspede perguntou sobre entrada no dia 15/01 após 16:00 e liberação da data na plataforma; última mensagem é "Okkkk / Obrigada". E-mail é notificação da plataforma; verificar resposta/liberação no app do Airbnb antes de 15/01. |
| `1a2af2a0e52b9b6a` | Contato - FL Tecnologia (auto-reply) | 25/12 18:45 | Fechado pelo Kleber (21:44:58Z) antes do auto-ack de caixa postal (21:45:03Z: "Não há necessidade de responder"). Sem ação. |
| `1a2af15317124b6a` | Daniel Esteves no TikTok <notification@service.tiktok.com> | 25/12 18:22 | Notificação social. Ignorar. |
| `1a2af082f1543391` | Let's Atlantica <emailmkt@…> | 25/12 18:07 | Newsletter/marketing. Ignorar. |
| `1a2adb40a90a6acb` | Mariana Pimentel <mariana.pimentel@ziontechgroup.com> | 25/12 18:02 | Fio interno Carlos/Mariana/Leonard (Kleber não é participante). Roteiro a Carlos/SDM; não é reply do Kleber. |
| `1a2ae9de74716ecd` | Moi Perez <coloradocomputertechs@gmail.com> | 25/12 16:11 | Não é do Kleber: destinatário `ana.martinez@ziontechgroup.com` (felicitação de Natal). Rotear a Ana/HR se houver follow-up. |
| `1a2ad709c2cb6724` | Kleber Garcia Alcatrão <kleber@ziontechgroup.com> | 25/12 15:51 | Fechado pelo Kleber (18:51:47Z) após Furkan Erday/LogBrew (18:39:37Z). |
| `1a2a90b77a475113` | Bianco (Airbnb) <express@airbnb.com> | 25/12 15:10 | Fechado pelo hóspede: "Opa. Ok. Entendi…" sobre antecipar entrada; reserva seguindo. Sem ação. |
| `1a264691f3666abc` | Kleber Garcia Alcatrão <kleber@ziontechgroup.com> | 25/12 14:28 | Fechado pelo Kleber (17:28:58Z) após BTX Systems (17:11:54Z), confirmando recebimento do CCMEI e faltante comprovante da Receita. |
| `1a2aac8844821afc` | Carlos Alcatrão <carlos@ziontechgroup.com> | 25/12 12:46 | Fechado pelo Carlos (15:46:24Z) após Otto's (14:28:24Z); Kleber não é o dono. |
| `1a2ad6d37178a302` | Mariana (Airbnb) <express@airbnb.com> | 25/12 10:39 | Lembrete automático de consulta de hospedagem (setembro). Ignorar. |

Distribuição das 18 candidatas: 8 fechados por resposta do Kleber/Carlos (FoxTI, SimTax, Ameta, Rohan, FL, LogBrew, BTX, Otto's); 1 backlog Carlos-owned (AMM); 1 backlog app-side/verify (Airbnb 5 suítes); 1 fechado pelo hóspede (Mansão); 3 não são do Kleber (Xing→Ana, Colorado→Ana, Leonard interno); 4 notificações/marketing (TikTok iskey, TikTok Daniel, Fidelidade, lembrete Airbnb setembro). Soma 18.

### Bounces / DSN (higiene, não reply)

9 threads `Delivery Status Notification (Failure)` de `mailer-daemon@googlemail.com` no 24h (`1a2a163598da9514`, `1a2b087741e832fe`, `1a2b046a88eccf39`, `1a2b01318b394aee`, `1a2b0113e21a62a4`, `1a2b002ad5146810`, `1a2a0274833071df`, `1a2adb9a537be835`, `1a2ada54cb465241`). Classificar como invalid/blocked/misconfigured/temporary e tratar como higiene de lista ou retry posterior; nunca como reply.

### Janelas incrementais

Não foram necessárias: a varredura de 24h foi completa (2 páginas, token vazio) e cobriu a janela inteira. Para o próximo ciclo, manter 1h/2h incrementais após um scan 24h completo, conforme a skill.

## Ação manual

- **0 envios.** O loop não enviou (`send_attempted=0`, `send_succeeded=0`, `send_failed=0`); a triagem não encontrou inbound claro e sem decisão comercial/telefônica pendente que seja do Kleber. Nenhum append no ledger de CEO.
- **Gap de ledger:** Rohan recebeu duas mensagens do Kleber 11s apartadas (10:02:35Z e 10:02:46Z); o ledger registra apenas a primeira. Registrar o gap, não duplicar envio.
- **Roteiro para terceiros:** AMM → Carlos/Commercial; Leonard/FGV → Carlos/SDM; Xing/Omid e Colorado → Ana/HR. Nenhum envio do Kleber neste ciclo.

## Ledger de CEO (sem alteração)

- 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff (`git status` limpo para o arquivo).
- Última linha: `ts=2026-12-26T11:14:40+00:00`, `to=comercial@simtax.com.br`, `thread_id=1a2afc81ce263b1e`, `message_id=1a2b20f5b9fbe5ce`, `status=sent` (envio manual do ciclo 1101Z, anterior a esta execução).
- `grep -c followup_sent` nos três ledgers → `0` (por design; `grep` retorna 1 quando não há matches).

## Backlog / roteiro

- **AMM Solutions** (`1a2ae004865ad391`): último inbound 26/12 12:33:13Z TO `carlos@`, Kleber em Cc; Kleber respondeu 02:11:30Z (ledger line 21) e Carlos 02:30:36Z. Fio atual do Carlos; rotear a Carlos/Commercial. Sem envio do Kleber.
- **Airbnb — Casa com 5 suítes / Juliana** (`1a2a87ddd9b9d865`): última mensagem 25/12 00:48:41Z "Okkkk / Obrigada"; pergunta substantiva sobre entrada no dia 15/01 após 16:00 e liberação da data na plataforma. Resposta/liberação deve ser feita no app do Airbnb; e-mail é notificação. Verificar antes de 15/01.
- **FGV / Leonard Fuchs** (`1a2adb40a90a6acb`): fio interno Carlos/Mariana/Leonard, última 25/12 21:02:47Z (Mariana). Kleber não é participante; seguir com Carlos/SDM.
- **Xing / Omid Ahangarani ou Jessica Salver** (`1a2b15be66543877`): destinatário `ana.martinez@ziontechgroup.com`; não é do Kleber. Roteiar a Ana/HR se houver follow-up.
- **Colorado Computer Techs / Moi Perez** (`1a2ae9de74716ecd`): destinatário `ana.martinez@ziontechgroup.com`; felicitação de Natal. Roteiar a Ana/HR se houver follow-up.
- **Rohan Krishna** (`1a2b0a98e0a7d7ea`): fechado pelo Kleber (10:02:35Z/10:02:46Z); aguardando evento futuro de vaga 2027. Gap: segundo envio não registrado no ledger; sem novo envio.
- **Fechados por resposta do Kleber/Carlos:** FoxTI (`1a2a6a6c36d29f9e`), SimTax (`1a2afc81ce263b1e`), Ameta (`1a2aee384827db38`), FL Tecnologia (`1a2af2a0e52b9b6a`), LogBrew (`1a2ad709c2cb6724`), BTX (`1a264691f3666abc`), Otto's (`1a2aac8844821afc`), Mansão/Airbnb (`1a2a90b77a475113`). Sem ação imediata.
- **Notificações/marketing/bounce:** TikTok iskey (`1a2affa20f587e98`), TikTok Daniel (`1a2af15317124b6a`), Fidelidade (`1a2af082f1543391`), lembrete Airbnb setembro (`1a2ad6d37178a302`) e os 9 DSN. Ignorar/higiene.

## Verificação

- Loop JSON: `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`; exit 0.
- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 23 linhas / SHA `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; sem diff.
- Ledger `lead-crm/outreach_sent_history.jsonl`: 1 linha / SHA `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`; sem diff.
- Ledger `lead-crm/outreach_monitor/processed/hot_followup_reply_ledger.jsonl`: 11 linhas / SHA `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; sem diff.
- `grep -c followup_sent` nos três ledgers → `0` (por design).
- Gmail: 24h = 650 msgs / 524 threads / 2 páginas, `nextPageToken` vazio; 18 candidatos (soma por categoria = 18); 9 DSN; 0 envios manuais a verificar por thread (N/A).
- `git status`: `automation/lead_forge.py` e `outreach-send-log.jsonl` modificados (pré-existentes, não tocados); `__pycache__`/arquivos `.gmail_*`/relatórios antigos não rastreados pré-existentes, não adicionados; o relatório é o único artefato novo commitado.
- Branch: `deliver-homepage-sanity-20261114` (verificada antes do commit; não `hero-carousel`).

## Post-mortem

- O que funcionou: a paginação por token (400 + 250, token vazio) capturou as 650 mensagens sem truncamento; a leitura do thread corrigiu a visão de To/Cc que o `messages list` omitia (as threads do Airbnb sumiam de um filtro ingênuo); a classificação por último remetente/horário, não por snippet, distinguiu agradecimentos de perguntas abertas e o auto-ack de caixa postal de uma resposta real.
- O que poderia ser melhor: o loop continua sem caminho de leitura do Gmail — `0` só é confiável porque a triagem independente roda no mesmo ciclo. Uma varredura completa de 24h a cada hora custa ~2 min e 650 mensagens; alternativa é scan completo diário + janelas incrementais horárias. Também: o segundo envio de Rohan 11s depois do primeiro revela uma lacuna de cobertura do ledger — cada efeito externo manual deve ser registrado (ou reconciliado por thread/Message-ID) antes do próximo ciclo.

## Gap check

- GAP: `reply_followup_loop.py` não lê Gmail; `0` não é prova de ausência de respostas. Ação: manter a varredura independente obrigatória (regra já na skill) e não tratar `0` como "sem respostas" em relatórios futuros.
- GAP: Rohan — segundo envio manual fora do ledger. Ação: registrar toda mensagem manual (ou reconciliar por thread/Message-ID) antes do próximo ciclo; sem reenvio.

## Entrega

- Report: `automation/reply_followup_loop_report_20261226T1300Z.md`
- Commit: `chore(reply-followup): report 20261226T1300Z (0 loop signals, Gmail 24h scan 650/524, 18 candidates, 0 manual sends, ledger unchanged)`
- Tracker sync: `chore(sync): tracker sync reply-followup 20261226T1300Z` — SHA do report anexado a `/Users/miami2/zion.app/.cron_last_commit_tracker` e a `automation/.cron_last_commit_tracker`.
- Branch: `deliver-homepage-sanity-20261114`; push FF (sem amend/force); checagem local == origin == ls-remote == API.
