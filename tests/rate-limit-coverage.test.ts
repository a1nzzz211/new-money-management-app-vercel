import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The count is a tripwire: changing it forces a review of this file. Profile
// has 12 calls because recordFeatureEvent uses one literal call per branch
// (beacon vs vote); uploadAvatar keeps its dedicated v1 limit.
const EXPECTED: Record<string, number> = {
  "transactions.ts": 3,
  "goals.ts": 5,
  "debts.ts": 7,
  "savings.ts": 5,
  "savings-rules.ts": 5,
  "budgets.ts": 5,
  "categories.ts": 3,
  "incomes.ts": 5,
  "profile.ts": 12,
  "notifications.ts": 3,
};

const EXEMPT_ACTIONS = new Set(["deleteAccount"]);

function readAction(file: string): string {
  return readFileSync(
    new URL(`../lib/actions/${file}`, import.meta.url),
    "utf8",
  );
}

describe("rate-limit coverage", () => {
  for (const [file, count] of Object.entries(EXPECTED)) {
    it(`limits every action in ${file}`, () => {
      expect(readAction(file).match(/enforceRateLimit\(/g)?.length ?? 0).toBe(
        count,
      );
    });

    it(`gates every exported action in ${file}`, () => {
      const source = readAction(file);
      const names = new Set(
        [...source.matchAll(/^export async function (\w+)/gm)].map(
          (match) => match[1],
        ),
      );

      for (const name of names) {
        if (EXEMPT_ACTIONS.has(name)) continue;

        const start = source.indexOf(`export async function ${name}(`);
        const next = source.indexOf("\nexport async function ", start + 1);
        const body = source.slice(start, next === -1 ? source.length : next);

        expect(body, `${file}:${name}`).toMatch(
          /(?:enforceRateLimit|consumeRateLimit)\(/,
        );
      }
    });
  }
});
