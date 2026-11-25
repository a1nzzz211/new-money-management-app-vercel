import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  new URL("../supabase/migrations/0026_profile_column_grants.sql", import.meta.url),
  "utf8",
);

const WRITE_COLUMNS = [
  "display_name",
  "avatar_url",
  "locale",
  "theme",
  "currency",
  "budget_mode",
  "onboarding_completed_at",
  "getting_started_dismissed_at",
  "features",
  "dashboard_layout",
];

describe("profile column grants", () => {
  it("grants exactly the profile columns the app writes", () => {
    const block = sql.match(/grant update \(([\s\S]*?)\) on public\.profiles/)?.[1] ?? "";
    const columns = block.split(",").map((column) => column.trim()).filter(Boolean);
    expect(new Set(columns)).toEqual(new Set(WRITE_COLUMNS));
    expect(sql).toContain("revoke update on public.profiles from authenticated");
  });

  it("keeps every granted column referenced by the write actions", () => {
    const actions =
      readFileSync(new URL("../lib/actions/profile.ts", import.meta.url), "utf8") +
      readFileSync(new URL("../lib/actions/budgets.ts", import.meta.url), "utf8");
    for (const column of WRITE_COLUMNS) {
      expect(actions, column).toContain(column);
    }
  });
});
