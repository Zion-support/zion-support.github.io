# Reply-followup loop — 2026-12-27T09:00Z

## Command / exit / JSON

- Command: `cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py`
- Exit: 0
- JSON (`automation/reports/reply-followup-loop-latest.json`, run_id `20261227-090058`, ts `2026-12-27T09:00:58Z`):

```json
{"ts": "2026-12-27T09:00:58.824098+00:00", "run_id": "20261227-090058", "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0, "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

## Why the ledger shows 0 (and why that is not proof)

`reply_signals_found=0` comes only from three blind ledgers; the script has no Gmail read path.

- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 lines, all non-reply statuses (`sent_found`, `already_replied_in_thread`, `bounce_thread_already_present`, `already_sent_ceo_reply`, `no_reply`, `draft_ceo_reply`), last row 2026-07-12.
- `lead-crm/outreach_sent_history.jsonl` — 1 line, one 2026-07-07 send row.
- `lead-crm/ceo_outreach_ledger.jsonl` — 23 lines: 21 `status: sent` manual sends (latest 2026-12-26T11:14:40Z, SimTax) + 5 rows with no status/old outbound markers. No inbound-reply status row.

Therefore 0 here is a ledger-label result, not evidence of no replies. The independent Gmail scan below covers the full window.

## Independent Gmail scan (read-only)

- Query: `gog gmail messages list -j --max 400 "newer_than:2d"` → 3 pages: 400 + 400 + 185 = **985 messages**, 985 unique ids, `nextPageToken` empty (complete window).
- Window: 2026-12-25T09:00Z → 2026-12-27T09:00Z. This is a superset of the 24h window used by the 0800Z run (363 messages); the extra depth recovers 12/25 backlog items that the 24h slice started after.
- Thread structure: 235 threads with at least one external non-SENT message; 43 threads whose last external message is from a non-notification sender (classification below).
- Reconciliation: 120 Kleber/Carlos outbound threads since the last ledger send (2026-12-26T11:14:40Z); none is a Kleber-directed inbound reply. The only external non-automated messages to Kleber after that cut are the Conceito auto-ack (2026-12-27T04:44:26Z) and messages inside Carlos-owned threads (CajamarTec, AMM), not Kleber's own threads.
- Classification of the 43: marketing 14, bounce 8, Airbnb transactional 6, internal 6, Airbnb guest inquiry 5, auto-ack 2, external thread owned by Carlos 2.

### Backlog (17 actionable by owner; no Kleber reply sent)

1. **Airbnb guest inquiries (5)** — single-message notifications from `automated@airbnb.com` to `kleber@ziontechgroup.com`, each "enviou uma consulta" with a 24h response window; all dated 2026-12-25, so the window expired 12/26 11:36–23:30Z. No reply in-thread:
   - `1a2af8ad934159e8` — Ana Laura Canale, 27 Feb–1 Mar 2027 (2026-12-25T23:30:40Z).
   - `1a2af30c91d75b17` — Fernanda, 4–6 Jun 2027 (2026-12-25T21:52:18Z).
   - `1a2aeebb3e82030f` — Denise, 16–20 Jan 2027 (2026-12-25T20:36:50Z).
   - `1a2ae2d05e87a098` — Sthefany, 1–5 Sep 2027 (2026-12-25T17:08:34Z).
   - `1a2acfc92fcf7970` — Mariana, 7–11 Sep 2027 (2026-12-25T11:36:03Z).
   Owner: Airbnb/property ops; respond through Airbnb, not by email. Not auto-sent by this loop.

2. **Bounces (8)** — mailer-daemon notifications of Kleber's own outbound; classified as hygiene, never replies:
   - `1a2a4487c397d192` — Astral Cloud `contato@astralcloud.com.br`: 454 relay access denied (misconfigured/domain), final failure 2026-12-26T21:06:41Z.
   - `1a2a163598da9514` — Aletech `contato@aletech.org`: connection timeout (temporary then failure), final 2026-12-26T08:38:58Z.
   - `1a2b046a88eccf39` — Novisistemas `comercial@novisistemas.com.br`: 550 user doesn't exist (invalid).
   - `1a2b002ad5146810` — Nexfar `contato@nexfar.com.br`: 550 user doesn't exist (invalid).
   - `1a2a0274833071df` — Biofibra `vendas@biofibra.com.br`: 451 mailbox full (temporary-full), final 2026-12-25T23:51:55Z.
   - `1a2ada54cb465241` — ComandosVR `contato@comandosvr.com.br`: 550 user doesn't exist (invalid).
   - `1a23bf18a22656f1` — Aciel `comercial@aciel.com.br`: 554 relay access denied (misconfigured/blocked), final 2026-12-25T12:39:52Z.
   - `1a2ace578b551bd3` — Infonet-ISP `contato@infonet-isp.com.br`: 550 user doesn't exist (invalid).
   Owner: list hygiene / retry later; no send.

3. **Auto-acks (2)** — not replies:
   - `1a2b5d076639c953` — Conceito Tecnologia `atendimento@conceitotecnologia.com`, 2026-12-27T04:44:26Z, 1 message: helpdesk auto-ack "Recebido … protocolo Nº 40816", addressing only `kleber@`. It confirms Kleber's 2026-12-27T01:43:29Z proposal (thread `1a2b5cf9413b7a5e`). No commercial or phone decision pending. Owner: Commercial/Conceito follow-up.
   - `1a2af2a0e52b9b6a` — FL Tecnologia `contato@fltecnologia.com`, 2026-12-25T21:45:03Z: auto-reply "não há necessidade de respondê-la" to Kleber's 21:44:58Z message. No reply; close/ignore.

4. **External thread owned by Carlos (2)** — Kleber is not the owner and is not a participant in the CajamarTec thread; AMM is Carlos-owned after 02:30Z:
   - `1a2b27876ef2bfe7` — CajamarTec `contato@cajamartec.com.br`, 8 messages: Carlos 13:09–18:49Z, CajamarTec 15:09–19:01Z; last 2026-12-26T19:01:26Z. Commercial qualification with pricing; route to Carlos/Commercial. No Kleber send.
   - `1a2ae004865ad391` — AMM Solutions / Armando Mouaness `amohamed@ammsolutions.com.br`, 5 messages: Kleber 25/12 16:19:43Z → Armando 21:37:54Z → Kleber 26/12 02:11:30Z (technical clarification) → Carlos 02:30:36Z (communication via Zion only) → Armando 12:33:13Z (acknowledges, keeps confidentiality, thread with Carlos). Kleber's last message answered the inbound; Armando's 12:33Z is an acknowledgment with no new question. Carlos/Commercial backlog. No Kleber send.

### Verified closed / no action (26)

- Airbnb transactional (6): pre-approval, reservation, Melina comment, check-in reminder, payment, reminder — notifications only; no human reply.
- Internal (6): Xing/Colorado to `ana.martinez@ziontechgroup.com`; Mariana Pimentel threads (Candelária, URGENTE) instructing no external email; commercial spam report; Grupo R. Casagrande (closed — "encerrou as atividades em Julho 2025, não temos interesse").
- Marketing (14): Wincher x2, notice.gate.com, TikTok x2, x.ai x3, Homer SendGrid, Telcabos, Portal de Compras Públicas, Geekflare, Online Soluções Digitais, TikTok Shop — promos/notifications.

## Manual actions

None. No email sent, no ledger append in this run. No new reply was sent or logged.

## Verification

- Loop report JSON parsed, exit 0, all counters 0, `errors: []`.
- Ledger state unchanged (sha256 / lines before == after):
  - `lead-crm/ceo_outreach_ledger.jsonl` — `7878f1b2b2aa4076d4ceb67bf81462907a9d0834633fd99e0f86198c36586c04`, 23 lines
  - `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — `21872e53b58374ec94be54e8cc6770bd47670b321f7e78d4e44eff331f0b97b6`, 11 lines
  - `lead-crm/outreach_sent_history.jsonl` — `78633093146e9b9fa50b2edbd9908ed8cf10d518c2d251be8b38a302a7b32d81`, 1 line
- `grep -c followup_sent` across the three ledgers: 0 / 0 / 0 (by design; manual sends are logged with `status: sent`).
- `ls automation/reports/body-*.txt`: none.
- Script integrity: 235 lines, sha256 `7735200f97e9e8d640363439358d6aad97922e845fc717ec6392b5d62065cb3b` on disk and equal to `git show HEAD:automation/scripts/reply_followup_loop.py`.
- `git branch --show-current`: `deliver-homepage-sanity-20261114`.
- Gmail scan windows single complete pagination (`nextPageToken` empty); thread classification uses full thread bodies and `internalDate`, not list order.

## Post-mortem

- What went well: exact command run; exit 0; independent 48h scan covered the window with pagination proof and reconciled counts by thread; all candidate threads were read from full bodies, not list order; the 24h-only backlog from the 0800Z run was superseded by a superset scan.
- What could be better: the loop still has no Gmail read path, so `reply_signals_found` remains a label count; a future improvement would let the loop read Gmail threads and classify last-message author/in-reply-to before sending. The Airbnb guest inquiries and bounce hygiene remain outside the loop's send path by design.

## Delivery

- Report committed on `deliver-homepage-sanity-20261114`; SHA appended to `.cron_last_commit_tracker` (root, short) and `automation/.cron_last_commit_tracker` (full); sync commit; FF push; four-way local == origin == ls-remote == GitHub API verified.