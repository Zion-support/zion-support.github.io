# Reply-followup loop — 2026-12-23T16:00Z

Run: `20261223-160059` · host Miami2-5.local · UTC 16:00 (-03 13:00)

## 1. Command and result

```
cd /Users/miami2/zion.app/automation && python3 scripts/reply_followup_loop.py
EXIT=0
```

```json
{"ts": "2026-12-23T16:00:59.008500+00:00", "run_id": "20261223-160059",
 "mode": "reply_followup", "reply_signals_found": 0, "send_attempted": 0,
 "send_succeeded": 0, "send_failed": 0, "selected": [], "errors": []}
```

Report written to `automation/reports/reply-followup-loop-latest.json` (same content, exit 0).

**Why 0 ledger signals:** the loop reads only three ledgers and is blind to Gmail.
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` — 11 lines, all 2026-07-12/16, statuses `avoid_duplicate_send`, `bounce_thread_already_present`, `already_sent_ceo_reply`, `no_reply`, `draft_ceo_reply`, `sent`. No `replied`/`inbound_reply`.
- `lead-crm/outreach_sent_history.jsonl` — 1 line, `analysis_only` / `send_blocked_analysis` (2026-07-15).
- `lead-crm/ceo_outreach_ledger.jsonl` — 14 lines, latest `2026-12-23T13:08:00Z` (`consultor13@pauta.com.br`, status `sent`, manual ack of the 5-switch quote). No reply status rows; manual sends from earlier runs are already recorded there.
Zero ledger signals is therefore **not** proof of no replies, so an independent Gmail scan was run.

## 2. Independent Gmail scan (read-only, account kleber@ziontechgroup.com)

```
gog gmail messages list -j --max 400 --all -a kleber@ziontechgroup.com "newer_than:24h"
```

- 1121 messages in 24h (953 INBOX + 162 SENT), 110 distinct senders; `--all` paged to completion (`nextPageToken` empty).
- Excluded self (`*@ziontechgroup.com`), SENT, notifications/automation (`noreply@`, `notifications@`, `mailer-daemon`, `automated@`, `*-support@`, newsletters, `bounce@`, calendar, CRM-auto): **81 external non-automation messages from 64 senders**.
- 55 of those sit in 43 keyword-relevant threads (RFQ / cotação / pedido / proposta / triagem / qualificação / licitação / res:). Those 43 threads plus two extra threads found outside the keyword filter (MANS Network, Alex do Homer) were opened in full → **45 threads reviewed**.
- Every thread was re-read with `gog gmail threads get -j`, headers parsed from the message payload, timestamps converted from `internalDate` to UTC, and the last message compared against Kleber/Carlos outbound in the same thread. Several threads had already been answered by Kleber or Carlos after the external last keyword hit, which the ledger does not know.

## 3. Manual actions

**0 sends.** No reply was sent this run. Every remaining external last message is either already answered, a vendor/commercial quote, an auto-notice, a marketing/newsletter item, or a closed inquiry that needs a commercial/phone decision.

## 4. Backlog (external last message, reason)

| # | Thread | Counterparty (last message) | What arrived | Why no send |
|---|---|---|---|---|
| 1 | `1a29ae9104cbcb00` | Aventis Rental — Regis Casellato (cc Bruno Muchatte), 22/12 18:02Z | HPE Aruba availability confirmed; delivery from 04/01/2027; freight at client cost; Kleber corrected term to 12 months at 15:43Z | Commercial confirmation of availability/terms and any reservation decision pending |
| 2 | `1a2a3248d995b771` | ScanSource — Pamella Lopes, 23/12 14:44Z | Vendor quote to Zion/Carlos: SQL Server 2025 Standard Core, 4 packs, R$32.135,68/unit, R$128.542,72 total, valid to 31/12 | Resale/commercial decision for Zion, not a customer reply; Carlos owns the thread |
| 3 | `1a267699c4065787` | Sensitiva Transportes — Nadya Toledo, 23/12 15:45Z | Still requests equipment data (dimensions, weight, value, addresses, payer CNPJ) before shipping quote; Carlos replied 15:30Z with partial data | Awaiting internal data; no send, Carlos owns follow-up |
| 4 | `1a2a2808cbe28903` | C&F Plásticos, 23/12 07:44 | Recess notice 16/12–05/01/2027 | No reply needed |
| 5 | `1a2a1faf757bd88a` | marbella@marbella.com.br, 23/12 05:18 | Auto "seu email foi recebido" acknowledgment | Auto-acknowledgment |
| 6 | `1a2a2c2b02841c26` | Portal de Compras Públicas, 23/12 08:56 | Supplier registration renewal reminder | Operational notice |
| 7 | `1a2a235b62d8e91f` | Elvis Martins / 2mdigital, 23/12 10:07 | Holiday wishes + signature | Courtesy close |
| 8 | `1a2a29838a5872fb` | André Malige / MANS Network (DE), 23/12 12:27Z | "leider nicht verfügbar" for 4× Brocade G610 | Inquiry closed as unavailable |
| 9 | `1a2a17ece786dd03` | CLARO Empresas, 23/12 03:02 | Marketing | Marketing |
| 10 | `1a2a059d3d301111` | SKID, 22/12 21:42 | Auto holiday recess notice | Auto-notice |
| 11 | `1a2a1d65b7caa483` / `1a2a1d66013b5284` / `1a2a2e739a101c56` | Aepio / CBTEI / Sigma, 23/12 04:38–09:36 | Auto "Resposta automática" holiday notices | Auto-notice |
| 12 | `1a29f2812955f522` / `1a29f96bfc08adf1` | dcr@rivierasl.com.br, 22/12 16:08 / 18:09 | Monthly contribution invoices INV/2162677 and INV/2162595 | Billing, not outreach |
| 13 | `1a2a36132160f138` | Airbnb, 23/12 11:49 | Reservation notification | Transactional |
| 14 | `1a2a323f4bf7c85e` | Alex do Homer / SendGrid, 23/12 13:42Z | Promotional "perdeu a live da Sophia Martins" | Marketing |
| 15 | `1a2a35ca8768175a` | Compras Waiken, 23/12 11:44 | Tax reform notice | Operational |
| 16 | `1a2a2db2c9af084c` | loja@lanworks.com.br, 23/12 09:23 | Price-consultation procedure | Vendor procedure |
| 17 | partner reminder | Hemmersbach Partner Management, 23/12 08:41 | CRM/partner management reminder | Vendor CRM |
| 18 | — | Megabelt, Restaurante Jangada, Kenlo, Samsung, NiceHash, TikTok, ByteSize, Exa, Supermemory, Instagram, HuskyVoiceAI, brcompressores, pH Cientifica, duolingo, TikTok Shop, AmbarTec, Geekflare, Alexandre Tili, Semrush, HeyGen, Revista Empreende, Channel Insider | Marketing / newsletters / product notices | Not actionable |

Already answered inside the window (no backlog): FoxTI (`1a29d0e5b57f5bce`), Espigão (`1a29e8171206905c`), TCE-GO (`1a29b48ab82cca7b`), Inlog (`1a28b7a4512f4f35`), CoelhoLog (`1a160b2f556fa5d1`), Veritas (`1a2874749c4c13d0`), Átomo (`1a2886a33b88d6fa`), Delbras (`1a2580a9e82a1f10`), FUNTEC (`1a2a21a56782baa4`), RPM (`1a2a23b3f45d30ab`), RPTECH (`1a2893041f5a828a`), ScraBrazil ribbons (`1a2a04fe93613f4e`), J&T / Deyse (`1a1888364fd1470a`), Primex (`1a255a1ccef449d8`), Edna (`1a292e164c698427`), SND/Polyana (`1a281404f5120205`), Nielson/Epson (`1a27f355894ad543`), SYSTEM (`1a23c063b4511908`), A Casa do Nobreak (`1a23face67d58066`), Agis (`1a29d527382378db`), Nielson/switches (`1a2a2e1608c951bb`), ScanSource-SQL internal chain, Maqprint (`1a261965784d33fe`), CLS/Nicodemos (`1a2239c0dc35e8d9`), SND notebooks (`1a2a36850d5e3e4d`), Mantiqueira (`1a29e74c49b5bedc`), Aventis follow-up chain.

## 5. Verification

- Ledger `lead-crm/ceo_outreach_ledger.jsonl`: 14 lines, sha256 `4f4a10f24e5549cb80eb3e86cd5e8526fdfba115867fe4b7589604299a91dd8c`, `grep -c followup_sent` = 0, git status clean (no append — nothing sent).
- `outreach_monitor/processed/hot_followup_reply_ledger.jsonl` and `lead-crm/outreach_sent_history.jsonl`: untouched.
- `automation/reports/reply-followup-loop-latest.json`: written by the script, exit 0.
- Branch `deliver-homepage-sanity-20261114`; local HEAD `61798accec` == `origin/deliver-homepage-sanity-20261114` before this report's commit (`git fetch` avoided — large repo; `git ls-remote` used instead).
- No `gog gmail send` invoked; no body files created by the script (it only writes bodies when it sends).

## 6. Post-mortem

- What worked: independent Gmail scan with `--all` avoided the 400-message false zero; thread-level reading caught Kleber/Carlos replies that the ledgers don't track.
- What could be better: `reply_followup_loop.py` still has no Gmail read path, so `reply_signals_found=0` will keep reporting "healthy" on a day with real inbound. A read-only Gmail adapter (list threads, compare last message vs outbound, emit reply signals) would make the loop self-verifying.
- Rules:
  - `[loop reports 0 signals] → always run an independent Gmail scan before treating 0 as "no replies"` (observed 2026-12-23: 81 external non-automation messages, 45 threads, 0 sends).
  - `[inbound thread ends on an external quote/availability message] → backlog with reason, do not send from the generic template` (Aventis, ScanSource, Sensitiva all qualified).

## 7. Delivery

Commit `chore(reply-followup): report 20261223T1600Z` (this report, explicit path only — pre-existing dirty/untracked probe files left untouched), then append this report SHA to `.cron_last_commit_tracker` and commit `chore(sync): tracker sync ...`, push FF, and re-verify local == origin == ls-remote == GitHub API on `refs/heads/deliver-homepage-sanity-20261114` (not the default `HEAD`, which points elsewhere).
