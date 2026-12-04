import { describe, expect, it } from "vitest";
import { escapeCsvCell } from "@/lib/csv";
import { FALLBACK_RATES } from "@/lib/currency";
import {
  parseExportRange,
  transactionTypeLabel,
  transactionsToCsv,
  type ExportCurrencyOptions,
} from "@/lib/export";
import { makeCategory, makeTransaction } from "./fixtures";

const options: ExportCurrencyOptions = {
  currency: "USD",
  rates: FALLBACK_RATES,
  locale: "en",
};

describe("escapeCsvCell", () => {
  it("leaves plain cells untouched", () => {
    expect(escapeCsvCell("plain")).toBe("plain");
  });

  it("blocks formula injection, including leading whitespace", () => {
    expect(escapeCsvCell("=2+2")).toBe("'=2+2");
    expect(escapeCsvCell(" =2+2")).toBe("' =2+2");
    expect(escapeCsvCell("+SUM(A1)")).toBe("'+SUM(A1)");
    expect(escapeCsvCell("-1")).toBe("'-1");
    expect(escapeCsvCell("@cmd")).toBe("'@cmd");
  });

  it("quotes commas, quotes, and newlines", () => {
    expect(escapeCsvCell("a,b")).toBe('"a,b"');
    expect(escapeCsvCell('a"b')).toBe('"a""b"');
    expect(escapeCsvCell("a\nb")).toBe('"a\nb"');
  });
});

describe("transactionTypeLabel", () => {
  it("localizes debt and savings flows", () => {
    expect(
      transactionTypeLabel({ type: "savings", savings_flow: "withdrawal" }, "en"),
    ).toBe("Savings Withdrawal");
    expect(
      transactionTypeLabel({ type: "debt", debt_flow: "payment" }, "en"),
    ).toBe("Debt/Receivable Payment");
    expect(
      transactionTypeLabel({ type: "debt", debt_flow: "proceeds" }, "id"),
    ).toBe("Penerimaan Pinjaman");
    expect(transactionTypeLabel({ type: "income" }, "id")).toBe("Pemasukan");
  });
});

describe("parseExportRange", () => {
  const parse = (query: string) => parseExportRange(new URLSearchParams(query));

  it("keeps accepting a plain date range", () => {
    expect(parse("from=2026-11-01&to=2026-11-30")).toEqual({
      ok: true,
      filters: { from: "2026-11-01", to: "2026-11-30" },
    });
  });

  it("rejects malformed dates and reversed ranges", () => {
    expect(parse("from=2026-11-31")).toMatchObject({ ok: false });
    expect(parse("from=2026-12-01&to=2026-11-01")).toMatchObject({ ok: false });
  });

  it("passes every ledger filter type through", () => {
    for (const type of ["income", "expense", "savings", "debt"] as const) {
      expect(parse(`type=${type}`)).toEqual({ ok: true, filters: { type } });
    }
  });

  it("ignores a type the ledger itself would ignore", () => {
    expect(parse("type=transfer")).toEqual({ ok: true, filters: {} });
  });

  it("passes the category filter through unchanged", () => {
    expect(parse("categoryId=0b7f1d1e-1111-4222-8333-444455556666")).toEqual({
      ok: true,
      filters: { categoryId: "0b7f1d1e-1111-4222-8333-444455556666" },
    });
  });

  it("trims the search term and drops blank searches", () => {
    expect(parse("search=%20%20coffee%20%20")).toEqual({
      ok: true,
      filters: { search: "coffee" },
    });
    expect(parse("search=%20%20%20")).toEqual({ ok: true, filters: {} });
  });

  it("combines the range with the active ledger filters", () => {
    expect(
      parse(
        "from=2026-11-01&to=2026-11-30&type=expense&categoryId=abc&search=market",
      ),
    ).toEqual({
      ok: true,
      filters: {
        from: "2026-11-01",
        to: "2026-11-30",
        type: "expense",
        categoryId: "abc",
        search: "market",
      },
    });
  });
});

describe("transactionsToCsv", () => {
  const rows = [
    makeTransaction({
      type: "income",
      amount: 16_200,
      description: "Salary",
      category_id: "category-1",
      category: makeCategory({ kind: "income", name: "Salary" }),
    }),
  ];

  it("writes English headers and converted values", () => {
    const lines = transactionsToCsv(rows, options).split("\r\n");

    expect(lines[0].replace(/^\uFEFF/, "")).toBe(
      "Date,Type,Category,Currency,Amount,Rate to IDR,Amount (IDR),Notes",
    );
    expect(lines[1]).toContain("2026-11-01,Income,Salary,USD,1.00,16200");
    expect(lines[1]).toContain("16200.00");
    expect(lines[1]).toContain("Salary");
  });

  it("writes Indonesian headers by default", () => {
    const lines = transactionsToCsv(rows, {
      ...options,
      locale: "id",
    }).split("\r\n");

    expect(lines[0]).toContain("Tanggal,Jenis,Kategori");
  });

  it("prepends a BOM for spreadsheet compatibility", () => {
    expect(transactionsToCsv(rows, options).startsWith("\uFEFF")).toBe(true);
  });
});
