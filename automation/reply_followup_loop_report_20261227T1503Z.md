# Reply-followup loop — 2026-12-27T1503Z

Run: `20261227-150338` · host Miami2-5.local · UTC 15:03 (-03 12:03)

## 1. Command and result

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
EXIT=0
```

```json
{"ts": "2026-12-27T15:03:38.853628+00:00", "run_id": "20261227-150338", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

Report written to `automation/reports/reply-followup-loop-latest.json` (same content, exit 0, gitignored).

## 2. Why 0 ledger signals

The loop reads only three ledgers and is blind to Gmail. Every row is outbound/non-reply:

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 lines; statuses: `already_sent_ceo_reply` 3, malformed/`None` 3, `already_replied_in_thread` 2, `bounce_thread_already_present` 2, `sent_found` 1; latest 2026-07-16. No `replied`/`inbound_reply`.
- `lead-crm/outreach_sent_history.jsonl` — 1 line, `send_blocked_analysis` (2026-07-15).
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 lines; 21 `sent` (all outbound, latest 2026-12-26T11:14:40Z), 2 malformed/`None`. No inbound reply.

So `reply_signals_found=0` is a statement about ledger vocabulary, **not** about the inbox. Independent Gmail scan run.

## 3. Independent Gmail scan (read-only, account kleber@ziontechgroup.com)

```
gog gmail messages list -j --max 400 "newer_than:24h"   → 363 messages / 304 threads, nextPageToken empty (full, no 400 truncation)
gog gmail messages list -j --max 400 "newer_than:1h"    →  38 messages /  37 threads, nextPageToken empty
```

ID-set reconciliation between the two scans: 4 ids outside the 24h list, all Kleber outbound (Giltec, MHR, Honra, Tauana, all 2026-12-27 15:05:36Z; the Tauana thread returns 404 on `threads get` but the message exists via `messages get` — outbound). 0 new inbound.

Every thread with a non-`ziontechgroup.com` sender was re-read with `gog gmail threads get -j`; `From`/`Subject` taken from message payload headers, ordering by `internalDate` → UTC, last message compared with Kleber/Carlos outbound in the same thread. **14 external threads, all 14 inspected: 0 replies sent.**

| # | Thread | Last external message | Classification |
|---|---|---|---|
| 1 | `1a2b7d4a0ce92858` | Airbnb automated@airbnb.com, 27/12 14:08Z — "Pendente: Pedido de Reserva ... RESPONDER AO PEDIDO DE RAFAEL" (accept/decline link) | Backlog: platform action (accept/decline pending booking), no email reply |
| 2 | `1a2b7d76292cd379` | Airbnb express@airbnb.com, 27/12 14:11Z — Rafael: "Olá! Só os 5 casais com filhos! Família, parentes" | Same pending booking; informational guest message, no question; platform action |
| 3 | `1a2b7f01b27b0d50` | Airbnb automated@airbnb.com, 27/12 14:38Z — "Lembrete: Pedido de Reserva ... 30 abr–2 mai 2027" | Same pending booking; reminder, platform action |
| 4 | `1a2b7c0dc8b212b9` | Airbnb automated@airbnb.com, 27/12 13:46Z — "9 hóspedes estão aguardando seu comentário" | Notification (review request), no reply |
| 5 | `1a2b74bf8007383d` | Airbnb automated@airbnb.com, 27/12 11:38Z — "Natalia deixou uma avaliação de 5 estrelas!" | Notification (review), no reply |
| 6 | `1a2b7c94ff76f524` | Jaguar (Viviane Esgaravati), 27/12 13:55Z — auto-ack: collective holidays 21/12–03/01, return 04/01 | Auto-ack/vendor holiday; backlog (no reply) |
| 7 | `1a2b74e09eb86b47` | Hemmersbach, 27/12 12:41 CET — reminder to sign contract BC 09.12.2026 | Administrative reminder; action, not reply |
| 8 | `1a2b5d076639c953` | Conceito Tecnologia, 27/12 04:44Z — "Recebido ... protocolo Nº 40816" | Auto-ack of Kleber's prior send; backlog (no reply) |
| 9 | `1a2b5646138945a0` | Wincher, 27/12 02:46Z — daily ranking report | Monitoring, no reply |
| 10 | `1a2b3df5d3755021` | Samsung, 26/12 19:41 GMT — "Papai Noel te deu só mais essa chance" | Marketing, ignore |
| 11 | `1a2b2e91a5a8e899` | Samsung, 26/12 15:12 GMT — "Comece 2027 cuidando mais de você" | Marketing, ignore |
| 12 | `1a2a87ddd9b9d865` | Airbnb express@airbnb.com, 26/12 15:33Z — Denise: "Ok" (Riviera 5-suítes thread) | Host thread; last message acknowledgement, no question; prior Juliana questions closed in platform; no email reply |
| 13 | `1a2b27876ef2bfe7` | CajamarTec, 26/12 19:01Z — external, empty body (possible image); thread owned by Carlos (To Carlos, Cc commercial/sdm) | Carlos-owned; Carlos last outbound 18:49Z before it; not Kleber's; backlog for Carlos |
| 14 | `1a2b5b4ae49055fe` | Telnorte, 27/12 11:17Z — external; Carlos replied 11:19Z after it | Carlos-owned and closed by Carlos outbound after the last external; no reply |

## 4. Manual actions

**0 sends.** No `gog gmail send` was invoked; no message id to log; no ledger append (the ledger stays at 23 lines).

Actionable backlog (non-email, human/platform/commercial):

1. **Airbnb pending booking — Rafael** (`1a2b7d4a0ce92858`, `1a2b7d76292cd379`, `1a2b7f01b27b0d50`): accept/decline the 30 Apr–2 May 2027 reservation for the 3-floor Riviera mansion in the Airbnb host app; the guest only confirmed the party size (5 couples with children).
2. **Hemmersbach** (`1a2b74e09eb86b47`): sign contract BC 09.12.2026 (administrative reminder from Partner Management Central).
3. **CajamarTec** (`1a2b27876ef2bfe7`): Carlos-owned; last external 26/12 19:01Z with empty body — Carlos to review/answer if needed.
4. **Jaguar** (`1a2b7c94ff76f524`): auto-ack of collective holidays 21/12–03/01; follow up only after 04/01 if the matter is still open.
5. **Conceito Tecnologia** (`1a2b5d076639c953`): auto-ack with protocol 40816 of Kleber's prior send — no reply needed.
6. **Airbnb review request** (`1a2b7c0dc8b212b9`): platform action to ask the 9 waiting guests for feedback; no email reply.

## 5. Verification

- `automation/reports/reply-followup-loop-latest.json`: exit 0, `reply_signals_found=0`, `send_attempted=0`, `send_succeeded=0`, `send_failed=0`, `selected=[]`, `errors=[]`.
- Ledgers unchanged (nothing sent): `lead-crm/ceo_outreach_ledger.jsonl` 23 lines, sha256 `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`, `grep -c followup_sent` = 0 (exit 1).
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` 11 lines, sha256 `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`; `lead-crm/outreach_sent_history.jsonl` 1 line, sha256 `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`.
- 363/304 messages/threads in the 24h window with empty `nextPageToken`; 38/37 in the 1h window; 4 ids outside the 24h list, all Kleber outbound; 0 inbound.
- 14 external threads inspected, 0 sends; no body files created by the loop (it only writes bodies when it sends).
- Branch `deliver-homepage-sanity-20261114`; HEAD before this report's commit re-checked immediately before push (concurrent crons commit the same branch).

## 6. Post-mortem

- What worked: the 1h ID-set reconciliation caught 4 messages that arrived after the 24h scan — all Kleber outbound — and avoided a false "new inbound"; thread-level `internalDate` ordering avoided the known Date-header/threadId traps; the 404 on `threads get` for the Tauana outbound was resolved with `messages get`.
- What could be better: `reply_followup_loop.py` still has no Gmail read path, so it keeps reporting "healthy 0" on days with real inbound. A read-only Gmail adapter (list threads, compare last message vs outbound, emit `replied`/`inbound_reply`) would make the loop self-verifying and remove the need for a 24h scan every run.
- Rules:
  - `[loop reports 0 signals] → always run an independent Gmail scan and reconcile windows by ID set, not count; 0 only counts as "no replies" when the window is fully covered and pagination is complete` (observed 2026-12-27T1503Z: 363/304 then 38/37, 4 outbound-only ids outside the 24h list).
  - `[thread ends on a booking reminder, review request, auto-ack or contract-sign reminder] → backlog with reason; no email reply, the action belongs in the platform/CRM` (Airbnb Rafael booking, Jaguar, Conceito 40816, Hemmersbach, Wincher, Samsung).
  - `[thread owned by carlos@ziontechgroup.com with Kleber only in Cc] → not Kleber's to answer; backlog for Carlos` (CajamarTec `1a2b27876ef2bfe7`; Telnorte `1a2b5b4ae49055fe` closed by Carlos outbound).

## 7. Delivery

Commit `chore(reply-followup): report 20261227T1503Z` (this report, explicit path only — pre-existing dirty/untracked probe files left untouched), then append this report SHA to `.cron_last_commit_tracker` (root and `automation/`) and commit `chore(sync): tracker sync reply-followup 20261227T1503Z`, push FF, and re-verify local == origin == ls-remote == GitHub API on `refs/heads/deliver-homepage-sanity-20261114` (not the default `HEAD`).