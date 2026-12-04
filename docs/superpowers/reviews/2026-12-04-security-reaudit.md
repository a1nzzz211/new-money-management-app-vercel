# Security re-audit and fix pass (2026-12-04)

**Source:** re-audit after P0/P1, against
`docs/superpowers/reviews/2026-12-04-full-audit.md`.

## Findings and decisions

| # | Finding | Sev | Decision |
|---|---|---|---|
| S1 | `safe-redirect` dot-segment bypass (`/..//evil.com`) survives normalization. Latent because nothing emits `next` today. | Medium | Fix now, with a payload table test. |
| S2 | Throttle moved after the password check, so failures 11+ still hit `signInWithPassword`, and app-level brute-force prevention is gone. | Medium | Fix now: peek before auth, consume only on failure. |
| S3 | Login limiter trusts the first `x-forwarded-for` entry and fails open when it is missing. | Low | Fix now: validate the IP, fall back to a shared bucket instead of skipping. |
| S4 | `consume_login_attempt(p_ip)` is `security definer` and granted to `anon` with a caller-chosen IP. | Low | Accept with mitigation: validate `p_ip`, keep `anon` because the login page is unauthenticated, and document. Revoking would break the limiter. |
| S5 | `materialize_monthly_incomes` accepts an unbounded `p_month` and stays executable directly, bypassing the action rate limit. | Low | Fix now: clamp the month window, revoke `public`/`anon`, grant `authenticated`. |
| S6 | `settle_auto_savings` can be called directly with a caller `p_max_amount`, bypassing the cash-flow guard. Self data only. | Low | Defer: app-level guard remains, impact is the user's own savings. Revisit with the savings refactor. |
| S7 | Consent is client-only; no `terms_version` or timestamp is stored. | Low | Defer: this is a product/compliance decision, not an access-control gap. Needs schema and design. |
| S8 | A reactivated goal can accept deposits past 100% because `contributeToGoal` checks status only. | Low | Fix now: reconcile status on reactivation and reject contributions at or above target. |
| S9 | Category delete reassigns schedules first, then transactions, then deletes, with no transaction. | Low | Defer: a retry converges and there is no security impact. Fits the refactor phase. |

## Migration plan

- `0032_login_attempt_peek.sql` — add a consume flag to the login limiter RPC
  and validate the IP shape.
- `0033_posting_month_window.sql` — clamp `materialize_monthly_incomes` to the
  current month window and fix its grants.

Both are manual, after `0030` and `0031`.

## Verification

`npx tsc --noEmit` clean, `npm test` 291/291, `npm run lint` clean,
`npm run build` clean (Turbopack, 19 static pages).

## Result

- **S1 fixed.** `safe-redirect` rejects every bypass payload and returns a
  normalized path. 21 payload tests.
- **S2 fixed.** The action peeks before `signInWithPassword` and consumes only
  on failure. The 11th attempt is denied before the Auth call.
- **S3 fixed.** The IP is validated; a missing or invalid header uses a shared
  sentinel bucket instead of skipping the limiter.
- **S5 fixed.** `0033` clamps posting to previous, current, and next month and
  fixes the grants.
- **S8 fixed.** Reactivation reconciles status and contributions at or above
  target are rejected.

Deferred: S4, S6, S7, S9 (see the table above).

## Migration order

`0030_savings_settle_plan_base.sql`, `0031_savings_account_notes.sql`,
`0032_login_attempt_peek.sql`, `0033_posting_month_window.sql`.

All four are applied to preview as of 2026-12-04. Apply them to production
before deploying. `0032` is the urgent one: the action now fails closed, so
without it every password login is denied. `0030` is required for savings
settle, `0031` for savings account create, and `0033` for recurring posting.
