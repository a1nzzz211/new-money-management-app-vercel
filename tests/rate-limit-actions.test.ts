import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  new URL("../supabase/migrations/0025_rate_limit_hardening.sql", import.meta.url),
  "utf8",
);

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

const callerActions = new Set(
  [...sourceFiles(join(root, "lib")), ...sourceFiles(join(root, "app"))]
    .filter((path) => !path.endsWith(".test.ts"))
    .flatMap((path) => {
      const source = readFileSync(path, "utf8");
      return [...source.matchAll(/consumeRateLimit\(\s*[^,]+,\s*"([^"]+)"/g)].map((match) => match[1]);
    }),
);

function sqlAllowList(): string[] {
  const block = sql.match(/p_action not in \(([\s\S]*?)\)/)?.[1] ?? "";
  return [...block.matchAll(/'([^']+)'/g)].map((match) => match[1]);
}

describe("consume_rate_limit hardening", () => {
  it("allows every action the app passes", () => {
    for (const action of ["export", "avatar-upload", "prune-challenge", "prune-data"]) {
      expect(sql).toContain(`'${action}'`);
    }
  });

  it("keeps the existing signature and definer contract", () => {
    expect(sql).toMatch(
      /create or replace function public\.consume_rate_limit\(\s*p_action text,\s*p_limit integer,\s*p_window_seconds integer\s*\)/i,
    );
    expect(sql).toMatch(/security definer/i);
    expect(sql).toMatch(/set search_path = public/i);
    expect(sql).toMatch(/revoke all on function public\.consume_rate_limit\(text, integer, integer\) from public;/i);
    expect(sql).toMatch(/revoke all on function public\.consume_rate_limit\(text, integer, integer\) from anon;/i);
    expect(sql).toMatch(/grant execute on function public\.consume_rate_limit\(text, integer, integer\) to authenticated;/i);
  });

  it("clamps caller input and cleans old rows", () => {
    expect(sql).toContain("least(");
    expect(sql).toContain("greatest(");
    expect(sql).toContain("delete from public.rate_limits");
  });

  it("rejects unknown actions before touching the counter", () => {
    const guard = sql.indexOf("p_action not in (");
    const insert = sql.indexOf("insert into public.rate_limits");
    expect(guard).toBeGreaterThan(-1);
    expect(insert).toBeGreaterThan(guard);
  });

  it("keeps the SQL allow-list in sync with the real callers", () => {
    expect([...callerActions].sort()).toEqual([
      "avatar-upload",
      "export",
      "prune-challenge",
      "prune-data",
    ]);
    expect(sqlAllowList().sort()).toEqual([...callerActions].sort());
  });
});
