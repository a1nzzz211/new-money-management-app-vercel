# Avoid AI-Sounding UI Copy — Design

**Date:** 2026-11-08
**Status:** Approved
**Scope:** User-facing UI copy only (`id` + `en`), plus the skill that keeps it that way.

## Intent

UI strings should read like a person wrote them. The trigger was a semicolon in the
notification modal (`notifInAppHint`): "Pengingat muncul saat Anda membuka aplikasi;
pengingat ini tidak dikirim saat aplikasi tertutup." Semicolons, em dashes, and
promotional phrasing are the kinds of tells that make product copy feel machine-written.

## Why now

The app is bilingual and the `id` side is canonical. A generic English writing skill
would miss the Indonesian tells. The fix needs to live in the project's own copy
conventions, not in a vendored English bundle.

## Goals

- A project-local skill that triggers whenever UI copy is written or reviewed.
- Both languages covered, with a separate Indonesian tell table.
- Rewrite the flagged strings now and prevent regressions.
- A cheap automated guard for the mechanical rule (no `;`, `—`, `–` in copy).

## Non-goals

- README, `TASK.md`, docs, commit messages, or code comments.
- Translating user-entered names (categories, accounts, goals, debts).
- Adding the upstream npm detector or a CI score gate.
- Rewriting every dictionary string; only the flagged ones plus anything found by the scan.

## Constraints

- `id` is the canonical dictionary; `en` is typed as `Dictionary`, so keys cannot drift.
- Preserve placeholders, interpolation, and meaning.
- Keep labels short; dialogs and empty states stay actionable.
- No new dependencies.
- Verbatim user data is never translated.

## Approaches

**A. Lean project skill + Vitest guard (chosen).**
`~/.opencode/skills/avoid-ai-writing/SKILL.md` (project-local) with a compact English
subset, an Indonesian tell table, a scan recipe, and a copy checklist. A Vitest case in
`tests/i18n.test.ts` refuses `;`, `—`, and `–` inside dictionary values.

**B. Vendor the upstream skill directory.**
Rejected: ~138 KB, English-calibrated, 74 patterns aimed at long-form prose, and no
Indonesian rules. It would add weight without catching the actual failure.

**C. Skill + upstream detector in CI.**
Rejected: the detector scores English long-form text, not short `id` UI strings. Overkill
for the failure being fixed.

## Rules the skill encodes

### English tells (UI microcopy subset)

- Semicolon or em dash joining two clauses → two sentences, a comma, or a connector.
- Promotional modifiers: *seamless, robust, powerful, effortless, cutting-edge*.
- Significance inflation: *marking a pivotal moment, a game-changer*.
- "It's not just X, it's Y" / "not just X" headlines → state the thing.
- Rule-of-three padding and perfectly parallel bullet lists.
- Hedges: *simply, easily, seamlessly, just, actually, really*.
- Chatbot artifacts: *Certainly, Let's, Here's, I hope this helps*.
- Roundabout verbs: *utilize → use, leverage → use, facilitate → help*.
- Title Case Headings → sentence case.
- Redundant pairs: *each and every, first and foremost, in order to*.

### Indonesian tells

- Titik koma (`;`) di dalam kalimat → pecah jadi dua kalimat atau pakai "jadi/karena".
- Em dash (`—`) → koma atau titik.
- "Tidak hanya … tetapi juga" → pernyataan langsung.
- "Selain itu", "Dengan demikian", "Oleh karena itu" sebagai perekat paragraf →
  "Jadi", "Karena itu", atau susun ulang.
- "Mari kita …" → kalimat perintah langsung.
- "Bertujuan untuk" → "untuk".
- Tumpukan "yang" dan "dapat membantu Anda untuk" → satu kata kerja.
- Kata pinjaman promosi: *seamless, robust, komprehensif, optimal, solusi, fitur canggih*.
- Daftar tiga hal yang dipaksakan dan bullet yang terlalu rapi.
- "Anda" berulang di setiap kalimat; cukup sekali atau pakai kalimat perintah.

### Mechanical guard

No `;`, `—`, or `–` inside a dictionary value. This is the only rule in the test; the
rest stay editorial judgment.

## Exact copy decisions

| Key | Locale | New value |
|---|---|---|
| `noIncomeForLimit` | id | Belum ada pemasukan bulan ini, jadi batasnya belum bisa dihitung. |
| `noIncomeForLimit` | en | There's no income this month yet, so the limit can't be calculated. |
| `unavailableBudgetDesc` | id | Belum ada pemasukan bulan ini, jadi batas persentasenya belum bisa dihitung. |
| `unavailableBudgetDesc` | en | There's no income this month yet, so the percentage limit can't be calculated. |
| `deleteSavingsAccountDesc` | id | Rekening hanya bisa dihapus kalau belum punya transaksi. Riwayat transaksi tetap tersimpan, jadi gunakan arsip kalau rekening sudah pernah dipakai. |
| `deleteSavingsAccountDesc` | en | You can only delete an account with no transactions. Transaction history stays, so use archive if the account has been used. |
| `notifInAppHint` | id | Pengingat muncul saat aplikasi dibuka. Tidak ada yang dikirim saat aplikasi tertutup. |
| `notifInAppHint` | en | Reminders appear when you open the app. Nothing is sent while it's closed. |
| `notifDebtToggleDesc` | id | Tampilkan pengingat saat hutang/tagihan mendekati jatuh tempo. |
| `notifDebtToggleDesc` | en | Show a reminder when a debt or bill is close to its due date. |
| `notificationsEmptyDesc` | id | Pengingat hutang/tagihan muncul di sini saat jatuh tempo mendekat. |
| `notificationsEmptyDesc` | en | Reminders show up here as the due date gets close. |
| `landingFree` | id | Gratis. Masuk dengan akun Google Anda. |
| `landingFree` | en | Free. Sign in with your Google account. |
| `landingFeaturesTitle` | id | Semua uang Anda dalam satu tampilan |
| `landingFeaturesTitle` | en | All your money in one view |

## Left to the builder

- Final wording if the scan finds additional strings.
- Exact section order inside `SKILL.md`.
- Whether the one-time cleanup is one commit or two (skill + copy).
