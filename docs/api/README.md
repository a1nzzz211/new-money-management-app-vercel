# Ainzz's Planner API Reference

The app has no custom JSON API. Server components and server actions talk to
**Supabase PostgREST** directly, and the browser/API layer is protected by Row
Level Security (RLS). This document covers how to call that REST API manually
and how to run the two-user RLS smoke test.

- Runnable requests: [`smoke.http`](smoke.http) (VS Code **REST Client** extension).
- Credentials template: [`.env.example`](.env.example) — copy it to `docs/api/.env`.
- Schema source of truth: `supabase/migrations/0001_init.sql` and `0002_hardening.sql`.

> **Never use the `service_role` key for these tests.** It bypasses RLS, which is
> exactly what the smoke test is trying to prove. Only the public `anon` key plus
> a user access token are needed.

---

## 1. Base URLs

| Purpose | URL |
| --- | --- |
| PostgREST (tables, views, RPC) | `https://<project-ref>.supabase.co/rest/v1` |
| Auth (password grant) | `https://<project-ref>.supabase.co/auth/v1` |
| Project URL | `https://<project-ref>.supabase.co` |

`<project-ref>` is the value in `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`.

---

## 2. Authentication

Every PostgREST request needs the `apikey` header. The caller identity comes from
the `Authorization: Bearer <access_token>` header:

| Headers | Effective role | `auth.uid()` |
| --- | --- | --- |
| `apikey` only | `anon` | `null` |
| `apikey` + `Authorization: Bearer <user token>` | `authenticated` | user's UUID |

RLS policies compare `auth.uid()` with `user_id` (or `profiles.id`), so the token
decides which rows are visible.

### Getting an access token

The app uses Google OAuth, but Google does not give you a password. For testing,
create two confirmed **email/password** users in
**Supabase Dashboard → Authentication → Users → Add user** (enable
*Auto Confirm User*). Then exchange the credentials for a token:

```http
POST https://<project-ref>.supabase.co/auth/v1/token?grant_type=password
apikey: <anon-key>
Content-Type: application/json

{
  "email": "user-a@example.com",
  "password": "change-me-a"
}
```

The response contains `access_token` (JWT, ~1 hour) and `user.id`.
`smoke.http` does this automatically and reuses the result.

You can also sign in through the app and copy a session token for debugging, but
do **not** paste production session tokens into a committed file.

---

## 3. Query syntax (PostgREST)

| Goal | Query |
| --- | --- |
| Pick columns | `?select=id,amount,occurred_on` |
| Filter | `?user_id=eq.<uuid>` |
| Sort | `?order=occurred_on.desc` |
| Paginate | `?limit=50&offset=100` |
| Count | `?select=id&limit=1` with `Prefer: count=exact` |
| Return written rows | `Prefer: return=representation` |
| Return one object | `Accept: application/vnd.pgrst.object+json` |

Operators include `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `is`, `like`,
`ilike`. Arrays use PostgREST syntax, for example `?type=in.(expense,savings)`.

---

## 4. Schema reference

### `profiles`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | PK, equals `auth.users.id` |
| `email` | text | nullable |
| `display_name` | text | nullable |
| `avatar_url` | text | nullable |
| `currency` | text | default `'IDR'` |
| `created_at` | timestamptz | default `now()` |

RLS uses `id = auth.uid()` for select/insert/update. There is no delete policy.

### `categories`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | FK `auth.users`, cascade delete |
| `name` | text | length 1–50 |
| `kind` | text | `income`, `expense`, `savings` |
| `color` | text | default `#3b82f6` |
| `icon` | text | nullable |
| `is_default` | boolean | default `false` |
| `created_at` | timestamptz | default `now()` |

Unique index on `(user_id, kind, lower(name))`. Default categories are seeded on
signup: 7 expense, 4 income, 2 savings.

### `transactions`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | FK `auth.users`, cascade delete |
| `category_id` | uuid | nullable, FK `categories` on delete set null |
| `type` | text | `income`, `expense`, `savings` |
| `amount` | numeric(14,2) | always positive (`> 0`); direction is `type` |
| `description` | text | nullable, max 200 chars |
| `occurred_on` | date | default `current_date` |
| `created_at` | timestamptz | default `now()` |

### `budgets`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | FK `auth.users`, cascade delete |
| `category_id` | uuid | not null, FK `categories` on delete cascade |
| `month` | date | must be the first day of the month |
| `limit_amount` | numeric(14,2) | `> 0` |
| `created_at` | timestamptz | default `now()` |

Unique on `(user_id, category_id, month)`.

### `savings_goals`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | FK `auth.users`, cascade delete |
| `name` | text | length 1–80 |
| `target_amount` | numeric(14,2) | `> 0` |
| `deadline` | date | nullable |
| `status` | text | `active`, `achieved`, `archived` (default `active`) |
| `created_at` | timestamptz | default `now()` |

### `goal_contributions`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | FK `auth.users`, cascade delete |
| `goal_id` | uuid | not null, FK `savings_goals` on delete cascade |
| `transaction_id` | uuid | nullable, FK `transactions` on delete set null |
| `amount` | numeric(14,2) | `> 0` |
| `contributed_on` | date | default `current_date` |
| `created_at` | timestamptz | default `now()` |

### `monthly_summary` (view)

| Column | Type | Notes |
| --- | --- | --- |
| `user_id` | uuid | owner |
| `month` | date | first day of the month |
| `type` | text | `income`, `expense`, `savings` |
| `total` | numeric | sum of `amount` |
| `count` | bigint | number of transactions |

The view is `security_invoker = true`, so RLS on `transactions` applies to the
caller. Query it like a table: `GET /rest/v1/monthly_summary`.

---

## 5. RPC: `contribute_to_goal`

Creates a savings transaction and a contribution atomically, and marks the goal
`achieved` when the target is reached.

```http
POST /rest/v1/rpc/contribute_to_goal
apikey: <anon-key>
Authorization: Bearer <user-token>
Content-Type: application/json

{
  "p_goal_id": "<goal-uuid>",
  "p_amount": 100000,
  "p_contributed_on": "2026-11-02"
}
```

Returns the new transaction UUID. It is `security invoker`, so the goal must be
owned by the authenticated user and `p_amount` must be greater than 0.

---

## 6. Expected RLS behavior

| Request | Expected result |
| --- | --- |
| `GET` own rows | `200` + rows |
| `GET` with `user_id=eq.<other-user>` | `200` + `[]` |
| `PATCH`/`DELETE` another user's row | `200` + `[]` (with `Prefer: return=representation`) or `204` |
| `POST` with another user's `user_id` | `403` `42501` "new row violates row-level security policy" |
| Anonymous `GET` (`apikey` only) | `200` + `[]` (or `401` if grants are stricter) |
| `monthly_summary` filtered by another user | `200` + `[]` |

Rows hidden by a `USING` policy are **silently filtered**, not rejected. Only a
`WITH CHECK` violation (for example inserting someone else's `user_id`) returns
an error.

---

## 7. Running the smoke test

1. Create test users A and B (email/password, confirmed) in the Supabase dashboard.
2. Copy the credentials file and fill it in:

   ```powershell
   Copy-Item docs/api/.env.example docs/api/.env
   ```

3. Install the VS Code **REST Client** extension (`humao.rest-client`).
4. Open `docs/api/smoke.http` and run the requests top to bottom:
   - `loginA` then `loginB` must run first so their tokens and IDs are captured.
   - Each request has a comment stating the expected result.
   - The write test creates a disposable transaction as user B, tries to modify it
     as user A (must fail), then deletes it as B.
5. A pass looks like: own reads return data, cross-user reads/writes return `[]`,
   the cross-user insert returns `403`, and the anonymous read returns `[]`.

`docs/api/.env` is ignored by git. Do not commit it.

---

## 8. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `401 No API key found` | Missing `apikey` header. |
| `401 Invalid JWT` / `PGRST301` | Token expired or malformed; rerun `loginA`/`loginB`. |
| `42601 trailing junk after numeric literal` | A UUID was not quoted in SQL; use `'4a11d634-...'`. |
| SQL Editor query always succeeds | It runs as `postgres`, which bypasses RLS. Use REST, or impersonate the role (below). |
| `403 42501` on insert | The inserted `user_id` does not match the token. That is the expected RLS failure. |
| `[]` for your own data | Token belongs to a different user, or the row does not exist. |
| `[]` for user B's data | Correct: RLS is filtering it out. |

### SQL Editor fallback (role impersonation)

If you cannot create password users, you can simulate an authenticated request in
the Supabase SQL Editor. Plain queries there run as `postgres` and do **not** test
RLS; you must switch the role inside a rolled-back transaction:

```sql
begin;

select set_config(
  'request.jwt.claims',
  json_build_object('sub', '<USER_A_UUID>', 'role', 'authenticated')::text,
  true
);
select set_config('request.jwt.claim.sub', '<USER_A_UUID>', true);

set local role authenticated;

select auth.uid();  -- must equal USER_A_UUID

select count(*) from public.transactions
where user_id = '<USER_B_UUID>';        -- expect 0

update public.transactions set amount = amount
where id = '<USER_B_TRANSACTION_UUID>'; -- expect "UPDATE 0"

rollback;
```

A plain `UPDATE ... SET user_id = ...` as `postgres` would actually move the row
and prove nothing.

---

## 9. Security notes

- Only the public **anon** key and short-lived user tokens are needed. Never put
  `SUPABASE_SERVICE_ROLE_KEY` in `docs/api/.env`, `smoke.http`, or the browser.
- `docs/api/.env` is gitignored; keep it that way and rotate test-user passwords
  if it leaks.
- Test users are real accounts with real data. Use disposable email addresses and
  clean up rows created by tests.
