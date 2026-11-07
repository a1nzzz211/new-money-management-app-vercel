---
name: avoid-ai-writing
description: Use when writing or reviewing user-facing UI copy (dictionary strings, guide tours, hints, empty states, errors, dialogs, metadata) in this project, especially when the copy contains semicolons, em/en dashes, or promotional filler.
---

# Avoid AI-Sounding UI Copy

The app talks like a person, not a product brochure. One idea per sentence. Write the fact, not the frame.

## Where this applies

- `lib/i18n/dictionaries.ts` — both `id` and `en`.
- `lib/guide-tours.ts`, `lib/guide-tours-en.ts`.
- Page metadata, `app/manifest.ts`, dialog, empty, error, and toast copy.
- Not in: README, `TASK.md`, code comments, commit messages, or user-entered names (categories, accounts, goals, debts).

`id` is canonical; `en` is typed against it, so keys cannot drift. Change both.

## The hard rule

No `;`, `—`, or `–` inside a dictionary value. `tests/i18n.test.ts` enforces this; fix the copy, never the test.

## English tells

| Tell | Fix |
|---|---|
| Semicolon or em dash joining two clauses | Two sentences, a comma, or "so/because" |
| *seamless, robust, powerful, effortless, cutting-edge* | Name the concrete benefit |
| "marking a pivotal moment", "a game-changer" | State what happened |
| "It's not just X, it's Y" / "not just X" | Say what it is |
| Rule-of-three padding, perfectly parallel bullets | Keep the items that matter |
| *simply, easily, just, actually, really* | Delete |
| "Certainly!", "Let's…", "Here's…", "I hope this helps" | Delete; start with the point |
| *utilize, leverage, facilitate* | *use, help* |
| Title Case Headings | Sentence case |
| *each and every, first and foremost, in order to* | *every, first, to* |

## Indonesian tells

| Tell | Fix |
|---|---|
| Titik koma (`;`) di dalam kalimat | Dua kalimat, koma, atau "jadi/karena" |
| Em dash (`—`) | Koma atau titik |
| "Tidak hanya … tetapi juga" | Pernyataan langsung |
| "Selain itu", "Dengan demikian", "Oleh karena itu" sebagai perekat | "Jadi", "Karena itu", atau susun ulang |
| "Mari kita …" | Kalimat perintah langsung |
| "Bertujuan untuk" | "untuk" |
| Tumpukan "yang", "dapat membantu Anda untuk" | Satu kata kerja |
| *seamless, robust, komprehensif, optimal, solusi, fitur canggih* | Sebut hal konkretnya |
| Daftar tiga hal yang dipaksakan | Sisakan yang penting |
| "Anda" di setiap kalimat | Sekali saja atau pakai kalimat perintah |

## Rewrite recipe

1. Say the fact first: who does what, or what happens.
2. Cut the frame ("Ingat bahwa", "Perlu diketahui", "It's worth noting").
3. One idea per sentence. If you reach for a semicolon, start a new sentence instead.
4. Replace promo words with the concrete thing.
5. Read it aloud. If you would not say it to a friend, rewrite it.
6. Do the other locale separately; do not translate word for word.

## Before / after

A real baseline failure (an agent wrote this without the skill):

- id: "Pengingat muncul saat Anda membuka aplikasi; pengingat ini tidak dikirim saat aplikasi tertutup."
- en: "Reminders appear when you open the app; nothing is sent while the app is closed."

Rewrite:

- id: "Pengingat muncul saat aplikasi dibuka. Tidak ada yang dikirim saat aplikasi tertutup."
- en: "Reminders appear when you open the app. Nothing is sent while it's closed."

## Scan recipe

Search every file in scope for `;`, `—`, and `–`. Punctuation hits are always edits; the guard fails otherwise. Then search for the phrase tells in the two tables above ("Tidak hanya", "bukan sekadar", "not just", "mari kita", "bertujuan untuk", "seamless", "robust", "komprehensif", "optimal", "solusi"). Phrase hits are candidates, not automatic edits; read the sentence before changing it.

## Checklist

- [ ] No `;`, `—`, or `–`.
- [ ] No promo words, significance inflation, or "not just X".
- [ ] One idea per sentence.
- [ ] Both `id` and `en` changed.
- [ ] Placeholders and interpolation preserved.
- [ ] User data not translated.
- [ ] `npm test -- tests/i18n.test.ts` passes.
