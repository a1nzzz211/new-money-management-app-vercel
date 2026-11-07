# Avoid AI-Sounding UI Copy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a project-local skill that keeps `id`/`en` UI copy plain, and clean the flagged AI-ish strings.

**Architecture:** A lean skill at `.opencode/skills/avoid-ai-writing/SKILL.md` holds the editorial rules. A Vitest assertion in `tests/i18n.test.ts` enforces the one mechanical rule (no `;`, `—`, `–`). The dictionary strings are rewritten in place.

**Tech Stack:** Markdown skill, TypeScript dictionaries, Vitest, Next.js verification commands.

**Spec:** `docs/superpowers/specs/2026-11-08-avoid-ai-writing-design.md`

## Global Constraints

- Edit both `id` and `en`; `id` is canonical and `en` is typed against it.
- Never translate user-entered names (categories, accounts, goals, debts).
- Preserve placeholders, interpolation, and meaning.
- No `;`, `—`, or `–` in dictionary values.
- No new dependencies.
- Run `npx tsc --noEmit`, `npm test`, `npm run lint`, `npm run build` once at the end.

## Review Focus

- Interpolated strings keep their placeholders.
- User data inside copy stays untranslated.
- Both locales read naturally; `en` is not a literal translation of `id`.
- Empty/error copy stays actionable.
- The punctuation guard does not flag legitimate values.

---

### Task 1: Baseline agent behavior (RED)

**Files:** none.

- [ ] **Step 1: Dispatch a fresh subagent without the skill**

Use `subagent` with `agent: "general"` and this prompt:

> Write the Indonesian and English UI copy for an in-app hint explaining that debt reminders appear when the app is open and nothing is sent when it is closed. Also write the empty-state line for the notification popover. Return only the four strings, labelled by locale and key.

- [ ] **Step 2: Record the output verbatim**

Note in the task notes which tells appear: semicolon, em dash, "Tidak hanya", formal filler, repeated "pengingat", promotional wording.

Expected: at least one tell. If none appear, stop and report that the skill has no failure to fix.

---

### Task 2: Write the skill (GREEN)

**Files:**
- Create: `.opencode/skills/avoid-ai-writing/SKILL.md`

**Interfaces:**
- Produces: a skill with `name: avoid-ai-writing` and a `description` starting with "Use when".

- [ ] **Step 1: Create the skill file**

Frontmatter:

```yaml
---
name: avoid-ai-writing
description: Use when writing or reviewing user-facing UI copy (dictionary strings, hints, empty states, errors, dialogs, metadata) in this project. Keeps Indonesian and English copy plain and human, and removes semicolons, em dashes, and promotional filler.
---
```

Body sections, in order:

1. **Core rule** — one idea per sentence; write the fact, not the frame.
2. **Where it applies** — `lib/i18n/dictionaries.ts`, `lib/guide-tours*.ts`, metadata, dialog/empty/error copy. Not README, not code comments, not user data.
3. **English tells** — the table from the spec (semicolon/em dash, promotional modifiers, significance inflation, "not just X", rule-of-three, hedges, chatbot artifacts, roundabout verbs, title case, redundant pairs).
4. **Indonesian tells** — the table from the spec (titik koma, em dash, "Tidak hanya … tetapi juga", "Selain itu/Dengan demikian", "mari kita", "bertujuan untuk", stacked "yang", loanword promo words, forced triples, repeated "Anda").
5. **Rewrite recipe** — state the fact → cut the frame → split the sentence → check both locales → read it aloud.
6. **Scan recipe** — grep dictionary values for `;`, `—`, `–`, "Tidak hanya", "not just", "seamless", "robust"; check both locale blocks.
7. **Checklist** — placeholders intact; `id`/`en` both changed; user data untouched; no new keys; test passes.

- [ ] **Step 2: Verify the file parses as a skill**

Run: `Get-Content .opencode/skills/avoid-ai-writing/SKILL.md -TotalCount 6`
Expected: frontmatter with `name` and `description`.

---

### Task 3: Verify the skill (GREEN test)

**Files:** none.

- [ ] **Step 1: Dispatch a fresh subagent with the skill**

Use `subagent` with `agent: "general"` and this prompt:

> Read `.opencode/skills/avoid-ai-writing/SKILL.md`. Then write the Indonesian and English UI copy for an in-app hint explaining that debt reminders appear when the app is open and nothing is sent when it is closed. Also write the empty-state line for the notification popover. Return only the four strings.

- [ ] **Step 2: Check the result**

Pass only if all of these hold:

- No `;`, `—`, or `–`.
- No "Tidak hanya", "not just", "mari kita", "seamless", or "robust".
- Each sentence carries one idea.
- `id` and `en` say the same thing.

If any check fails, add the counter-example to the skill and re-run this task.

---

### Task 4: Add the punctuation guard (RED)

**Files:**
- Modify: `tests/i18n.test.ts` (inside `describe("dictionaries")`)

- [ ] **Step 1: Add the failing test**

```ts
it("keeps UI copy free of semicolons and em dashes", () => {
  for (const [locale, dictionary] of Object.entries(dictionaries)) {
    for (const [key, value] of Object.entries(dictionary)) {
      expect(value, `${locale}.${key}`).not.toMatch(/[;—–]/);
    }
  }
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npm test -- tests/i18n.test.ts`
Expected: FAIL naming `id.noIncomeForLimit`, `id.unavailableBudgetDesc`, `id.deleteSavingsAccountDesc`, `id.notifInAppHint`, `en.noIncomeForLimit`, `en.unavailableBudgetDesc`, `en.deleteSavingsAccountDesc`, `en.notifInAppHint`, and `en.landingFree`.

---

### Task 5: Rewrite the flagged copy (GREEN)

**Files:**
- Modify: `lib/i18n/dictionaries.ts`

Replace exactly these values (from the spec's "Exact copy decisions" table):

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

- [ ] **Step 1: Apply the replacements**

- [ ] **Step 2: Run the guard**

Run: `npm test -- tests/i18n.test.ts`
Expected: PASS.

- [ ] **Step 3: Scan for leftovers**

Run: `node -e "const {dictionaries}=require('./lib/i18n/dictionaries.ts')"` is not available; instead grep:

`Select-String -Path lib/i18n/dictionaries.ts -Pattern ';|—|–'`
Expected: no matches inside string values (comment lines are fine).

---

### Task 6: Verify, document, and commit

**Files:**
- Modify: `TASK.md` (section 3.12.5.7)
- Modify: the files above

- [ ] **Step 1: Run the full gate**

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

Expected: all exit `0`.

- [ ] **Step 2: Update TASK.md**

Add under 3.12.5.7:

> **UI copy pass 2026-11-08:** added the `avoid-ai-writing` skill and rewrote the flagged `id`/`en` strings (notification hint, budget income-missing, savings delete, landing free/features). Vitest now rejects semicolons and em/en dashes in dictionary values.

- [ ] **Step 3: Commit**

```bash
git add .opencode/skills/avoid-ai-writing/SKILL.md docs/superpowers lib/i18n/dictionaries.ts tests/i18n.test.ts TASK.md
git commit -m "feat(i18n): add avoid-ai-writing skill and clean UI copy"
```
