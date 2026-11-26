import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RATE_LIMIT_ACTIONS } from "@/lib/rate-limit-actions";

const latestRateLimitMigration = readdirSync(
  new URL("../supabase/migrations", import.meta.url),
)
  .filter((name) => name.endsWith(".sql") && name.includes("rate_limit"))
  .sort()
  .at(-1);

if (!latestRateLimitMigration) {
  throw new Error("no rate-limit migration found");
}

const sql = readFileSync(
  new URL(
    `../supabase/migrations/${latestRateLimitMigration}`,
    import.meta.url,
  ),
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
      return [...source.matchAll(
        /(?:consumeRateLimit|enforceRateLimit)\(\s*[^,]+,\s*"([^"]+)"/g,
      )].map((match) => match[1]);
    }),
);

function sqlAllowList(): string[] {
  const block = sql.match(/p_action not in \(([\s\S]*?)\)/)?.[1] ?? "";
  return [...block.matchAll(/'([^']+)'/g)].map((match) => match[1]);
}

const LIMITS: Record<string, [number, number]> = {
  export: [20, 3600],
  "avatar-upload": [10, 3600],
  "prune-challenge": [10, 3600],
  "prune-data": [3, 3600],
  "finance-write": [120, 60],
  "finance-read": [120, 60],
  "profile-write": [60, 60],
  "feature-event": [60, 3600],
  "feature-vote": [60, 3600],
  "notification-write": [120, 60],
  "income-post": [10, 3600],
  "savings-settle": [30, 3600],
};

const callerRules = [
  ...sourceFiles(join(root, "lib")),
  ...sourceFiles(join(root, "app")),
]
  .filter((path) => !path.endsWith(".test.ts"))
  .flatMap((path) => {
    const source = readFileSync(path, "utf8");
    return [...source.matchAll(
      /(?:consumeRateLimit|enforceRateLimit)\(\s*[^,]+,\s*"([^"]+)",\s*(\d+),\s*(\d+)(?:\s*\*\s*(\d+))?\)/g,
    )].map((match) => ({
      action: match[1],
      limit: Number(match[2]),
      window: Number(match[3]) * (match[4] ? Number(match[4]) : 1),
      path,
    }));
  });

describe("consume_rate_limit_v2 coverage", () => {
  it("uses the latest rate-limit migration", () => {
    expect(latestRateLimitMigration).toMatch(/^\d{4}_/);
    expect(sql).toContain("consume_rate_limit_v2");
  });

  it("allows every action in RATE_LIMIT_ACTIONS", () => {
    expect(sqlAllowList().sort()).toEqual([...RATE_LIMIT_ACTIONS].sort());
  });

  it("keeps the existing signature and definer contract", () => {
    expect(sql).toMatch(
      /create or replace function public\.consume_rate_limit_v2\(\s*p_action text,\s*p_limit integer,\s*p_window_seconds integer\s*\)/i,
    );
    expect(sql).toMatch(/security definer/i);
    expect(sql).toMatch(/set search_path = public/i);
    expect(sql).toMatch(/revoke all on function public\.consume_rate_limit_v2\(text, integer, integer\) from public;/i);
    expect(sql).toMatch(/revoke all on function public\.consume_rate_limit_v2\(text, integer, integer\) from anon;/i);
    expect(sql).toMatch(/grant execute on function public\.consume_rate_limit_v2\(text, integer, integer\) to authenticated;/i);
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

  it("only calls actions the app defines", () => {
    for (const action of callerActions) {
      expect(RATE_LIMIT_ACTIONS).toContain(action);
    }
  });

  it("uses every action in RATE_LIMIT_ACTIONS", () => {
    expect([...callerActions].sort()).toEqual([...RATE_LIMIT_ACTIONS].sort());
  });

  it("uses the documented limit and window for every call", () => {
    for (const call of callerRules) {
      expect(LIMITS[call.action], `${call.path}:${call.action}`).toBeDefined();
      expect([call.limit, call.window], `${call.path}:${call.action}`).toEqual(
        LIMITS[call.action],
      );
    }
  });
});
