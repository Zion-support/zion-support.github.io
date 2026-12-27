# Reply-followup loop — 2026-12-27T12:00Z

## Command / exit / result

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
```

Exit: 0. JSON (`automation/reports/reply-followup-loop-latest.json`, run `20261227-120152`, ts `2026-12-27T12:01:52.851172+00:00`):

```json
{"ts": "2026-12-27T12:01:52.851172+00:00", "run_id": "20261227-120152", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Why 0 ledger signals

The script reads only three ledgers: `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` (11 lines), `lead-crm/outreach_sent_history.jsonl` (1 line) and `lead-crm/ceo_outreach_ledger.jsonl` (23 lines). No row in any of them carries a reply status (`replied`, `inbound_reply`, `inbound`, etc.); the ledger3 tail rows are outbound `status: sent` manual replies (AMM 2026-12-26T02:11:30Z, Rohan 2026-12-26T10:02:35Z, SimTax 2026-12-26T11:14:40Z, plus older rows). The script has no Gmail read path, so `reply_signals_found=0` is not evidence that no replies exist — hence the independent Gmail scan below.

## Independent Gmail scan (read-only, gog, kleber@ziontechgroup.com)

Windows, paginated with `nextPageToken` empty on every page:

| Window | Messages | Threads | Candidate external-last threads |
|---|---|---|---|
| `newer_than:24h` (2026-12-26T12:02Z → 2026-12-27T12:02Z) | 333 | 278 | 11 |
| `newer_than:2h` | 23 | 20 | 2 |
| `newer_than:1h` | 13 | 11 | 2 |

Candidate-only JSON was not trusted as the window audit; the counts above are from the scan files, and every candidate thread was re-fetched with `gog gmail threads get -a kleber@ziontechgroup.com <id> -j` and ordered by `internalDate`.

## Candidate disposition (all 11, sorted by last message)

1. `1a2b2e91a5a8e899` — Samsung marketing, 2026-12-26T15:12:30Z — promo "Comece 2027 cuidando mais de você". No reply; marketing.
2. `1a2b3df5d3755021` — Samsung marketing, 2026-12-26T19:41:28Z — promo "Papai Noel te deu só mais essa chance". No reply; marketing.
3. `1a2b74e09eb86b47` — Hemmersbach Partner Management, 2026-12-27T11:41:11Z — signature reminder to review/sign "Zion Comercio E Servicos De Informatica Ltda BC 09.12.2026". Administrative/contract action for Kleber; not a commercial reply and no auto-send. Backlog.
4. `1a2ae004865ad391` — AMM Solutions (Armando Mouaness), last 2026-12-26T12:33:13Z, addressed to Carlos with Kleber only in CC. Last external message is an acknowledgment of Carlos's 02:30Z message; Kleber's last outbound was 2026-12-26T02:11:30Z. Thread owned by Carlos; no pending commercial/phone question to Kleber. No reply; backlog (Carlos-owned).
5. `1a2b2d46ad469a27` — Google Calendar notification, 2026-12-26T14:49:54Z — market/competitor radar reminder. Automation. No reply.
6. `1a2b2d4a6dc91b7c` — Google Calendar notification, 2026-12-26T14:50:09Z — CEO-ops checkpoint reminder. Automation. No reply.
7. `1a2a87ddd9b9d865` — Airbnb reservation approval, 2026-12-26T15:33:23Z — personal booking confirmation (Riviera de São Lourenço, 16–20 Jan). No business reply.
8. `1a2b27876ef2bfe7` — CajamarTec, last 2026-12-26T19:01:26Z, addressed to Carlos; Kleber is not a participant. Last external message acknowledges Carlos's 18:49:36Z message. Thread owned by Carlos; closed/ack. No reply.
9. `1a2b5133e7ba1107` — Instagram recap notification, 2026-12-27T01:17:46Z. Automation. No reply.
10. `1a2b5d076639c953` — Conceito Tecnologia auto-ack, 2026-12-27T04:44:26Z, protocol Nº 40816, citing Kleber's 04:43Z submission. Helpdesk acknowledgement, not a reply; no pending commercial/phone decision. No reply; backlog (ack only).
11. `1a2b74bf8007383d` — Airbnb review notification, 2026-12-27T11:38:59Z. Automation. No reply.

The 1h and 2h windows contain the same two candidates (Hemmersbach signature reminder and the Airbnb review), both re-checked: neither is a clear inbound reply needing an immediate Kleber response.

## Manual actions

None. No email was sent in this cycle; no ledger line was appended.

## Backlog

- **Hemmersbach Partner Management** (thread `1a2b74e09eb86b47`, 2026-12-27T11:41:11Z) — reminder to review and sign "Zion Comercio E Servicos De Informatica Ltda BC 09.12.2026". Kleber action: review/signature; no auto-reply sent.
- **Conceito Tecnologia** (thread `1a2b5d076639c953`, 2026-12-27T04:44:26Z) — auto-ack, protocol Nº 40816. No reply required.
- **AMM Solutions** (thread `1a2ae004865ad391`, last external 2026-12-26T12:33:13Z) — Carlos-owned thread; Kleber CC only. No Kleber action.
- **CajamarTec** (thread `1a2b27876ef2bfe7`, last external 2026-12-26T19:01:26Z) — Carlos-owned thread; Kleber not a participant. No Kleber action.
- Marketing/notification-only threads: Samsung (2), Google Calendar (2), Airbnb (2), Instagram (1). No action.

## Verification

- Ledger3 SHA256 before and after: `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`; lines 23 before and after (no append).
- `grep -c followup_sent` on the ledger: 0 by design (manual sends are logged as `status: sent`, not `followup_sent`).
- Ledger1 11 lines, ledger2 1 line, ledger3 23 lines — unchanged.
- Thread checks: AMM and CajamarTec last external messages are acknowledgments to Carlos's messages, not inbound questions to Kleber; Conceito message is an auto-ack citing Kleber's earlier submission.

## Post-mortem

- What went well: loop exit 0 with a clean JSON; the independent 24h scan (333 messages / 278 threads) and 1h/2h pagination covered the window end-to-end with `nextPageToken` empty; every candidate was re-fetched and ordered by `internalDate` instead of trusting list order or a null `Date` header.
- What could be better: the loop still has no Gmail read path, so its 0 is only a ledger observation; the report now carries the independent scan and per-candidate disposition. Next step is a scheduled Gmail-backed triage, not another blind loop run.
- Gap: none new — the known blind spot (`reply_followup_loop.py` has no Gmail read path) remains documented here and in the skill.

## Delivery

Branch `deliver-homepage-sanity-20261114`. Commit and push of this report plus tracker sync, four-way check local == origin == ls-remote == API.