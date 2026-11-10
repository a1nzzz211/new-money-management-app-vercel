import writeXlsxFile, { type Cell, type SheetData } from "write-excel-file/node";
import { addCharts, type ChartSpec } from "chartsheet";
import { byCategory, totalsByMonth } from "@/lib/analytics";
import type { TransactionWithCategory } from "@/lib/data";
import {
  transactionTypeLabel,
  type ExportCurrencyOptions,
} from "@/lib/export";
import {
  CURRENCY_BY_CODE,
  formatRate,
  fromBase,
  roundForCurrency,
} from "@/lib/currency";
import { namaBulan, tanggal } from "@/lib/format";

const RUPIAH_FORMAT = '"Rp"#,##0';
const HEADER_BACKGROUND = "#1E293B";
const HEADER_TEXT = "#FFFFFF";

function headerCell(value: string): Cell {
  return {
    value,
    fontWeight: "bold",
    textColor: HEADER_TEXT,
    backgroundColor: HEADER_BACKGROUND,
  };
}

function rupiahCell(value: number, bold = false): Cell {
  return {
    value,
    type: Number,
    format: RUPIAH_FORMAT,
    align: "right",
    fontWeight: bold ? "bold" : undefined,
  };
}

function numberCell(value: number, format = "#,##0.00", bold = false): Cell {
  return {
    value,
    type: Number,
    format,
    align: "right",
    fontWeight: bold ? "bold" : undefined,
  };
}

export async function buildTransactionsXlsx(
  rows: TransactionWithCategory[],
  { currency, rates, locale = "id" }: ExportCurrencyOptions,
): Promise<Buffer> {
  const en = locale === "en";
  const L = {
    sheetTransactions: en ? "Transactions" : "Transaksi",
    sheetSummary: en ? "Summary" : "Ringkasan",
    date: en ? "Date" : "Tanggal",
    type: en ? "Type" : "Jenis",
    category: en ? "Category" : "Kategori",
    currency: en ? "Currency" : "Mata Uang",
    amount: en ? "Amount" : "Nominal",
    rateToIdr: en ? "Rate to IDR" : "Kurs ke IDR",
    amountIdr: en ? "Amount (IDR)" : "Nominal (IDR)",
    notes: en ? "Notes" : "Catatan",
    summaryTitle: en ? "Financial Summary" : "Ringkasan Keuangan",
    noTransactions: en ? "No transactions" : "Tidak ada transaksi",
    period: en ? "Period" : "Periode",
    displayCurrency: en ? "Display currency" : "Mata uang tampilan",
    ratePer: en ? "Rate as of" : "Kurs per",
    income: en ? "Income" : "Pemasukan",
    expense: en ? "Expense" : "Pengeluaran",
    savingsNet: en ? "Savings (Net)" : "Tabungan (Net)",
    loanReceived: en ? "Loan Received" : "Penerimaan Pinjaman",
    debtPayment: en ? "Debt/Receivable Payment" : "Pembayaran Hutang/Piutang",
    netCashFlow: en ? "Net Cash Flow" : "Arus Kas Bersih",
    expensesByCategory: en ? "Expenses by Category" : "Pengeluaran per Kategori",
    total: en ? "Total" : "Total",
    monthlyTrend: en ? "Monthly Trend" : "Tren Bulanan",
    month: en ? "Month" : "Bulan",
    savings: en ? "Savings" : "Tabungan",
  };
  const displayFormat =
    CURRENCY_BY_CODE[currency].decimals === 0 ? "#,##0" : "#,##0.00";
  const idrPerUnit = currency === "IDR" ? 1 : rates.idrPerUnit[currency];

  // -------------------------------------------------------------------------
  // Transaksi sheet
  // -------------------------------------------------------------------------
  const transactionData: SheetData = [
    [
      L.date,
      L.type,
      L.category,
      L.currency,
      L.amount,
      L.rateToIdr,
      L.amountIdr,
      L.notes,
    ].map(headerCell),
    ...rows.map((tx): Cell[] => {
      const amountIdr = Number(tx.amount);
      const amount = roundForCurrency(
        fromBase(amountIdr, currency, rates),
        currency,
      );

      return [
        tx.occurred_on,
        transactionTypeLabel(tx, locale),
        tx.category?.name ?? "",
        currency,
        numberCell(amount, displayFormat),
        numberCell(idrPerUnit),
        rupiahCell(amountIdr),
        tx.description ?? "",
      ];
    }),
  ];

  // -------------------------------------------------------------------------
  // Ringkasan sheet
  // -------------------------------------------------------------------------
  const summaryData: SheetData = [];

  summaryData.push([
    {
      value: L.summaryTitle,
      fontWeight: "bold",
      fontSize: 16,
      columnSpan: 4,
    },
    null,
    null,
    null,
  ]);

  const period =
    rows.length > 0
      ? `${tanggal(rows[0].occurred_on, locale)} – ${tanggal(rows[rows.length - 1].occurred_on, locale)}`
      : L.noTransactions;

  summaryData.push([
    {
      value: `${L.period}: ${period}`,
      fontStyle: "italic",
      textColor: "#64748B",
      columnSpan: 4,
    },
    null,
    null,
    null,
  ]);

  summaryData.push([
    {
      value: `${L.displayCurrency}: ${currency} · ${formatRate(currency, rates)} · ${L.ratePer} ${tanggal(rates.asOf, locale)}`,
      fontStyle: "italic",
      textColor: "#64748B",
      columnSpan: 4,
    },
    null,
    null,
    null,
  ]);

  summaryData.push([]);

  const totals = {
    income: 0,
    expense: 0,
    savings: 0,
    debtIn: 0,
    debtOut: 0,
  };
  for (const tx of rows) {
    const value = Number(tx.amount);
    if (tx.type === "income") totals.income += value;
    else if (tx.type === "expense") totals.expense += value;
    else if (tx.type === "savings") {
      totals.savings += tx.savings_flow === "withdrawal" ? -value : value;
    } else if (tx.type === "debt") {
      if (tx.debt_flow === "payment") totals.debtOut += value;
      else totals.debtIn += value;
    }
  }
  const net = totals.income + totals.debtIn - totals.expense - totals.debtOut - totals.savings;

  const cashFlow: Array<[string, number]> = [
    [L.income, totals.income],
    [L.expense, totals.expense],
    [L.savingsNet, totals.savings],
    [L.loanReceived, totals.debtIn],
    [L.debtPayment, totals.debtOut],
    [L.netCashFlow, net],
  ];

  for (const [label, value] of cashFlow) {
    const isNet = label === L.netCashFlow;
    summaryData.push([
      { value: label, fontWeight: isNet ? "bold" : undefined },
      rupiahCell(value, isNet),
    ]);
  }

  const categories = byCategory(rows, locale);

  summaryData.push([]);
  summaryData.push([
    {
      value: L.expensesByCategory,
      fontWeight: "bold",
      fontSize: 12,
    },
  ]);

  const categoryHeaderIndex = summaryData.length;
  summaryData.push([headerCell(L.category), headerCell(L.total)]);

  const categoryStartIndex = summaryData.length;
  for (const category of categories) {
    summaryData.push([category.name, rupiahCell(category.total)]);
  }
  const categoryEndIndex = summaryData.length - 1;

  const months = Object.values(totalsByMonth(rows)).sort((a, b) =>
    a.month.localeCompare(b.month),
  );

  summaryData.push([]);
  summaryData.push([
    { value: L.monthlyTrend, fontWeight: "bold", fontSize: 12 },
  ]);

  const trendHeaderIndex = summaryData.length;
  summaryData.push([
    headerCell(L.month),
    headerCell(L.income),
    headerCell(L.expense),
    headerCell(L.savings),
  ]);

  const trendStartIndex = summaryData.length;
  for (const month of months) {
    summaryData.push([
      namaBulan(month.month, locale),
      rupiahCell(month.income),
      rupiahCell(month.expense),
      rupiahCell(month.savings),
    ]);
  }
  const trendEndIndex = summaryData.length - 1;

  // -------------------------------------------------------------------------
  // Workbook
  // -------------------------------------------------------------------------
  const buffer = await writeXlsxFile([
    {
      data: transactionData,
      sheet: L.sheetTransactions,
      columns: [
        { width: 14 },
        { width: 14 },
        { width: 22 },
        { width: 12 },
        { width: 18 },
        { width: 14 },
        { width: 18 },
        { width: 45 },
      ],
      stickyRowsCount: 1,
    },
    {
      data: summaryData,
      sheet: L.sheetSummary,
      columns: [
        { width: 30 },
        { width: 18 },
        { width: 16 },
        { width: 16 },
        { width: 16 },
        { width: 16 },
        { width: 16 },
      ],
    },
  ]).toBuffer();

  // -------------------------------------------------------------------------
  // Native charts (1-based Excel row refs)
  // -------------------------------------------------------------------------
  const charts: ChartSpec[] = [];

  if (categories.length > 0) {
    charts.push({
      sheet: L.sheetSummary,
      type: "pie",
      title: L.expensesByCategory,
      categories: `'${L.sheetSummary}'!$A$${categoryStartIndex + 1}:$A$${categoryEndIndex + 1}`,
      series: [
        {
          nameRef: `'${L.sheetSummary}'!$B$${categoryHeaderIndex + 1}`,
          ref: `'${L.sheetSummary}'!$B$${categoryStartIndex + 1}:$B$${categoryEndIndex + 1}`,
        },
      ],
      anchor: { col: 8, row: 0 },
      width: 520,
      height: 320,
      dataLabels: true,
      legend: "b",
      numberFormat: RUPIAH_FORMAT,
    });
  }

  if (months.length > 0) {
    charts.push({
      sheet: L.sheetSummary,
      type: "column",
      title: L.monthlyTrend,
      categories: `'${L.sheetSummary}'!$A$${trendStartIndex + 1}:$A$${trendEndIndex + 1}`,
      series: [
        {
          nameRef: `'${L.sheetSummary}'!$B$${trendHeaderIndex + 1}`,
          ref: `'${L.sheetSummary}'!$B$${trendStartIndex + 1}:$B$${trendEndIndex + 1}`,
          colour: "#22c55e",
        },
        {
          nameRef: `'${L.sheetSummary}'!$C$${trendHeaderIndex + 1}`,
          ref: `'${L.sheetSummary}'!$C$${trendStartIndex + 1}:$C$${trendEndIndex + 1}`,
          colour: "#ef4444",
        },
        {
          nameRef: `'${L.sheetSummary}'!$D$${trendHeaderIndex + 1}`,
          ref: `'${L.sheetSummary}'!$D$${trendStartIndex + 1}:$D$${trendEndIndex + 1}`,
          colour: "#3b82f6",
        },
      ],
      anchor: { col: 8, row: 18 },
      width: 560,
      height: 340,
      legend: "b",
      numberFormat: RUPIAH_FORMAT,
    });
  }

  return charts.length > 0 ? addCharts(buffer, charts) : buffer;
}
