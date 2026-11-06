import {
  ArrowLeftRightIcon,
  BanknoteIcon,
  BarChart3Icon,
  CompassIcon,
  HandCoinsIcon,
  HistoryIcon,
  LandmarkIcon,
  LayoutDashboardIcon,
  PiggyBankIcon,
  SettingsIcon,
  SparklesIcon,
  TagsIcon,
  TargetIcon,
} from "lucide-react";
import type { GuideTour, MainGuideStep } from "@/lib/guide-tours";

export const MAIN_GUIDE_STEPS_EN: MainGuideStep[] = [
  {
    title: "Welcome to Ainzz's Planner",
    description:
      "Manage income, expenses, savings, Goals, and debts/bills in one place. Start with the short flow, or pick any feature to see its page tour.",
    icon: SparklesIcon,
  },
  {
    title: "1. Set up monthly income",
    description:
      "Add your salary or recurring income. The app posts it automatically every month and uses it as the base for percentage budgets.",
    tourId: "pemasukan",
    cta: "Open Income & start tour",
    icon: BanknoteIcon,
  },
  {
    title: "2. Create a savings account",
    description:
      "Record bank accounts, time deposits, or investments. Each account has its own category so savings transactions stay in sync.",
    tourId: "tabungan",
    cta: "Open Savings & start tour",
    icon: LandmarkIcon,
  },
  {
    title: "3. Create a Goal",
    description:
      "A Goal is a plan. It is not counted as an expense until you actually deposit money into a savings account.",
    tourId: "goals",
    cta: "Open Goals & start tour",
    icon: TargetIcon,
  },
  {
    title: "4. Set budgets",
    description:
      "Choose a fixed limit or a percentage of income. Flexible mode warns you; Strict mode rejects transactions that exceed the limit.",
    tourId: "anggaran",
    cta: "Open Budgets & start tour",
    icon: TargetIcon,
  },
  {
    title: "5. Record transactions & debts/bills",
    description:
      "Use the Transactions tabs for expenses, income, savings, Goals, or debts/bills. Debt/bill payments can be paid in installments and progress is tracked.",
    tourId: "transaksi",
    cta: "Open Transactions & start tour",
    icon: ArrowLeftRightIcon,
  },
  {
    title: "6. Monitor reports",
    description:
      "The Reports page summarizes trends, category distribution, and spending behavior. Use the 1, 3, 6, or 12-month selector to see your patterns.",
    tourId: "laporan",
    cta: "Open Reports & start tour",
    icon: BarChart3Icon,
  },
  {
    title: "7. Organize categories",
    description:
      "Manage income and expense categories so reports stay tidy. Profile, language, theme, and currency settings are in the All features tab.",
    tourId: "kategori",
    cta: "Open Categories & start tour",
    icon: TagsIcon,
  },
  {
    title: "8. Monitor from the Dashboard",
    description:
      "The Dashboard summarizes cash flow, savings balances, budget status, Goals, and the closest debt/bill. You can reopen this guide from the profile menu or the help icon.",
    tourId: "dashboard",
    cta: "Open Dashboard & start tour",
    icon: LayoutDashboardIcon,
  },
];

export const GUIDE_TOURS_EN: GuideTour[] = [
  {
    id: "dashboard",
    route: "/dashboard",
    label: "Dashboard",
    description: "Cash flow, budgets, Goals, and savings at a glance.",
    icon: LayoutDashboardIcon,
    steps: [
      {
        target: '[data-tour="dashboard-header"]',
        title: "Current month overview",
        description:
          "The top section shows the month being summarized. Every number below follows this month.",
      },
      {
        target: '[data-tour="dashboard-actions"]',
        title: "Quick actions",
        description:
          "Use Record Transaction to open the transaction form, or View Report to go to the analytics page.",
      },
      {
        target: '[data-tour="dashboard-metrics"]',
        title: "Four key numbers",
        description:
          "Net balance, total income, total expenses, and this month's savings. Green means income, red expenses, blue savings.",
      },
      {
        target: '[data-tour="dashboard-getting-started"]',
        title: "Getting-started checklist",
        description:
          "This checklist shows steps you have not finished. Hide it when you no longer need it; the full guide remains available from the profile menu.",
        optional: true,
      },
      {
        target: '[data-tour="dashboard-trend"]',
        title: "6-month cash flow trend",
        description:
          "Compare income and expenses over the last six months to see where your finances are heading.",
      },
      {
        target: '[data-tour="dashboard-categories"]',
        title: "Expense categories",
        description:
          "See which categories used the most money this month. Click Reports for a deeper analysis.",
      },
      {
        target: '[data-tour="dashboard-recent"]',
        title: "Recent transactions",
        description:
          "The last five transactions appear here. Click View All to open the full transaction history.",
      },
      {
        target: '[data-tour="dashboard-debt"]',
        title: "Debt/bill reminder",
        description:
          "The closest upcoming debt/bill appears here. Click Manage to pay, settle, or view the payment history.",
      },
      {
        target: '[data-tour="dashboard-budget"]',
        title: "Budget status",
        description:
          "Track categories that are still safe, near the limit, or already over this month's budget.",
      },
      {
        target: '[data-tour="dashboard-goals"]',
        title: "Goal progress",
        description:
          "Your financial Goals and progress are summarized here. Goal deposits are still recorded as savings transactions.",
      },
      {
        target: '[data-tour="dashboard-savings"]',
        title: "Savings balance",
        description:
          "The total balance of bank, time deposit, and investment accounts. Click Manage to add an account or record a deposit.",
      },
    ],
  },
  {
    id: "transaksi",
    route: "/transaksi",
    label: "Transactions",
    description: "Record, filter, edit, and delete every cash flow.",
    icon: ArrowLeftRightIcon,
    steps: [
      {
        target: '[data-tour="transaksi-header"]',
        title: "Cash flow hub",
        description:
          "This page holds expenses, income, savings, Goals, and debts/bills in one list.",
      },
      {
        target: '[data-tour="transaksi-stats"]',
        title: "Summary follows filters",
        description:
          "The summary numbers change with the active filters. With no filters, they cover the selected period as a whole.",
      },
      {
        target: '[data-tour="transaksi-filters"]',
        title: "Search and filter",
        description:
          "Search descriptions, pick a month, type, or category. Reset Filters restores every filter.",
      },
      {
        target: '[data-tour="transaksi-add"]',
        title: "Record a transaction",
        description:
          "The form has Expense, Income, Savings, Goals, and Debt/Bill tabs. Fill in the date, category, amount, and description. Savings and Goals use an account or Goal you already created.",
      },
      {
        target: '[data-tour="transaksi-table"]',
        title: "Transaction list",
        description:
          "Each row shows the date, description, category, type, and amount. Income is positive; expenses are negative.",
      },
      {
        target: '[data-tour="transaksi-row-actions"]',
        title: "Edit and delete",
        description:
          "Use the pencil icon to correct a transaction and the trash icon to delete it. Debt/bill transactions link to the Debts/Bills page.",
      },
      {
        target: '[data-tour="transaksi-pagination"]',
        title: "Page navigation",
        description:
          "If there are more than 20 transactions, use Previous and Next. A new filter always returns to the first page.",
        optional: true,
      },
    ],
  },
  {
    id: "pemasukan",
    route: "/pemasukan",
    label: "Income",
    description: "Set up recurring income that posts automatically.",
    icon: BanknoteIcon,
    steps: [
      {
        target: '[data-tour="pemasukan-header"]',
        title: "Recurring income",
        description:
          "Income on this page is a schedule, not a regular transaction. The app uses it as the base for percentage budgets.",
      },
      {
        target: '[data-tour="pemasukan-stats"]',
        title: "Plan vs actual",
        description:
          "Compare planned income, income already recorded this month, active schedules, and automatic schedules.",
      },
      {
        target: '[data-tour="pemasukan-add"]',
        title: "Add a schedule",
        description:
          "Set the name, category, amount, posting day, active period, and whether the income posts automatically every month.",
      },
      {
        target: '[data-tour="pemasukan-post"]',
        title: "Manual posting",
        description:
          "This button posts schedules not yet recorded this month. Schedules whose date has not arrived still wait.",
      },
      {
        target: '[data-tour="pemasukan-list"]',
        title: "Income cards",
        description:
          "Each card shows Active/Paused, Automatic, posting status, amount, date, period, and notes. Use the pencil and trash icons to edit or delete a schedule.",
      },
    ],
  },
  {
    id: "anggaran",
    route: "/anggaran",
    label: "Budgets",
    description: "Monthly spending limits per category.",
    icon: TargetIcon,
    steps: [
      {
        target: '[data-tour="anggaran-header"]',
        title: "Monthly budgets",
        description:
          "Pick a month with the month picker. Total budgets cannot exceed that month's income base.",
      },
      {
        target: '[data-tour="anggaran-mode"]',
        title: "Flexible or Strict mode",
        description:
          "Flexible only warns when you exceed a limit. Strict rejects transactions that go over. Each budget can also override the global setting.",
      },
      {
        target: '[data-tour="anggaran-stats"]',
        title: "Budget summary",
        description:
          "See total budget, total spent, remaining, and how many categories are over. Allocation percentages are calculated from income.",
      },
      {
        target: '[data-tour="anggaran-add"]',
        title: "Add a budget",
        description:
          "Pick an expense category, then set a fixed limit or a percentage of income. Existing budgets can be edited or deleted.",
      },
      {
        target: '[data-tour="anggaran-list"]',
        title: "Budget cards",
        description:
          "Each card shows the limit, spent, remaining, and progress. Debt/bill payments count toward the Debt/Bill category.",
      },
    ],
  },
  {
    id: "hutang",
    route: "/hutang",
    label: "Debts/Bills",
    description: "Track due dates and installment payments.",
    icon: HandCoinsIcon,
    steps: [
      {
        target: '[data-tour="hutang-header"]',
        title: "Debts and bills",
        description:
          "Record loans or bills you need to pay. Due dates and remaining amounts are tracked here.",
      },
      {
        target: '[data-tour="hutang-stats"]',
        title: "Debt health",
        description:
          "See active debts/bills, those due within seven days, overdue ones, and the number of counterparties.",
      },
      {
        target: '[data-tour="hutang-tabs"]',
        title: "Status filters",
        description:
          "Switch between Unpaid, Paid, and All. The number beside each tab shows how many records have that status.",
      },
      {
        target: '[data-tour="hutang-add"]',
        title: "Add a debt/bill",
        description:
          "Fill in the counterparty, amount, due date, and notes. Incoming loan proceeds can be recorded as a transaction immediately.",
      },
      {
        target: '[data-tour="hutang-list"]',
        title: "Debt/bill cards",
        description:
          "Use Pay to make an installment, Settle to mark it done, or the history icon to view payments. The pencil and trash icons edit or delete.",
      },
    ],
  },
  {
    id: "tabungan",
    route: "/tabungan",
    label: "Savings",
    description: "Manage bank, time deposit, and investment accounts.",
    icon: PiggyBankIcon,
    steps: [
      {
        target: '[data-tour="tabungan-header"]',
        title: "Accounts and deposit limit",
        description:
          "This month's deposit limit follows net cash flow. Deposits cannot exceed available funds.",
      },
      {
        target: '[data-tour="tabungan-stats"]',
        title: "Savings summary",
        description:
          "See total balance, active accounts, this month's deposits, and this month's withdrawals.",
      },
      {
        target: '[data-tour="tabungan-tabs"]',
        title: "Active and archived",
        description:
          "Active accounts can receive new transactions. Archived accounts keep their balance and history.",
      },
      {
        target: '[data-tour="tabungan-add"]',
        title: "Add an account",
        description:
          "Choose the account type, then fill in the name, opening balance, color, and notes. A savings category is created automatically for the account.",
      },
      {
        target: '[data-tour="tabungan-list"]',
        title: "Account cards",
        description:
          "Deposit adds to the balance; Withdraw reduces it. The pencil edits, the archive icon hides the account, and the trash icon deletes accounts with no transactions.",
      },
    ],
  },
  {
    id: "goals",
    route: "/goals",
    label: "Goals",
    description: "Plan financial Goals and record deposits.",
    icon: TargetIcon,
    steps: [
      {
        target: '[data-tour="goals-header"]',
        title: "Financial Goals",
        description:
          "A Goal is a funding plan. Money only counts as savings after you record a deposit into an account.",
      },
      {
        target: '[data-tour="goals-stats"]',
        title: "Goal progress",
        description:
          "See total funds raised, total active targets, and the average progress across all Goals.",
      },
      {
        target: '[data-tour="goals-tabs"]',
        title: "Goal status",
        description:
          "Separate Active, Achieved, and Archived Goals. A Goal that reaches its target is automatically considered achieved.",
      },
      {
        target: '[data-tour="goals-add"]',
        title: "Create a Goal",
        description:
          "Set the name, target amount, deadline, and source account. A Goal without a source account can still be recorded, but it will not create a savings transaction.",
      },
      {
        target: '[data-tour="goals-list"]',
        title: "Goal cards",
        description:
          "Cards show progress, remaining, estimated monthly set-aside, and status. Use Add Deposit to record funds; deposits still follow this month's cash-flow limit.",
      },
    ],
  },
  {
    id: "laporan",
    route: "/analisis",
    label: "Reports",
    description: "Trends, category distribution, and spending behavior.",
    icon: BarChart3Icon,
    steps: [
      {
        target: '[data-tour="analisis-header"]',
        title: "Choose a report range",
        description:
          "Use the 1, 3, 6, or 12-month selector. Every number and chart follows the selected range.",
      },
      {
        target: '[data-tour="analisis-stats"]',
        title: "Key numbers",
        description:
          "Income, expenses, savings, debt/bill payments, and net balance for the selected range.",
      },
      {
        target: '[data-tour="analisis-trend"]',
        title: "Cash flow trend",
        description:
          "The chart shows income, expenses, savings, and net balance per month, or per day for short ranges.",
      },
      {
        target: '[data-tour="analisis-category"]',
        title: "Expense distribution",
        description:
          "See each category's share of expenses. Use it to find the categories putting the most pressure on your budget.",
      },
      {
        target: '[data-tour="analisis-behavior"]',
        title: "Spending behavior",
        description:
          "This section highlights the largest expense, daily average, savings rate, and budget adherence.",
      },
    ],
  },
  {
    id: "histori",
    route: "/histori",
    label: "History",
    description: "Browse every transaction and export data.",
    icon: HistoryIcon,
    steps: [
      {
        target: '[data-tour="histori-header"]',
        title: "Full history",
        description:
          "History shows every transaction without a month filter, which is ideal for auditing and exporting.",
      },
      {
        target: '[data-tour="histori-export"]',
        title: "Export CSV or XLSX",
        description:
          "Exports follow the active date range. Files include the display currency, exchange rate, and base IDR value.",
      },
      {
        target: '[data-tour="histori-filter"]',
        title: "Date filters",
        description:
          "Pick a start and end date. The order is automatically swapped if the start is after the end. Reset clears the range.",
      },
      {
        target: '[data-tour="histori-table"]',
        title: "Transaction table",
        description:
          "Click a column header to sort by date or amount. Use the arrow icon to change the sort direction.",
      },
      {
        target: '[data-tour="histori-pagination"]',
        title: "History pages",
        description:
          "The list is split into 25 transactions per page. New filters and sorting return to the first page.",
        optional: true,
      },
    ],
  },
  {
    id: "kategori",
    route: "/kategori",
    label: "Categories",
    description: "Manage income and expense categories.",
    icon: TagsIcon,
    steps: [
      {
        target: '[data-tour="kategori-header"]',
        title: "Transaction categories",
        description:
          "Categories power reports and budgets. Savings categories are created automatically from accounts on the Savings page.",
      },
      {
        target: '[data-tour="kategori-add"]',
        title: "Add a category",
        description:
          "Set the name, kind, and color. Default categories are protected and cannot be deleted or renamed.",
      },
      {
        target: '[data-tour="kategori-groups"]',
        title: "Category groups",
        description:
          "Categories are grouped into income, expense, and savings. Each group shows its category count.",
      },
      {
        target: '[data-tour="kategori-row-actions"]',
        title: "Edit and delete",
        description:
          "Use the pencil icon to change the name or color. Categories still used by transactions are explained before deletion.",
      },
    ],
  },
  {
    id: "pengaturan",
    route: "/pengaturan",
    label: "Settings",
    description: "Profile, avatar, language, theme, and currency.",
    icon: SettingsIcon,
    steps: [
      {
        target: '[data-tour="pengaturan-header"]',
        title: "Account settings",
        description:
          "Manage your identity and display preferences. Changes are saved to your profile.",
      },
      {
        target: '[data-tour="pengaturan-guide"]',
        title: "Reopen the guide",
        description:
          "This card shows the main guide. Use Show Guide to return to the starting flow or open another feature tour.",
      },
      {
        target: '[data-tour="pengaturan-profile"]',
        title: "Profile and avatar",
        description:
          "Change your display name and upload an avatar. Email and join date are shown as account information.",
      },
      {
        target: '[data-tour="pengaturan-preferences"]',
        title: "Display preferences",
        description:
          "Choose the app language, light/dark/system theme, and display currency. Data is still stored in IDR.",
      },
    ],
  },
  {
    id: "navigasi",
    route: null,
    label: "Navigation & account",
    description: "Get to know the sidebar, profile menu, and help button.",
    icon: CompassIcon,
    steps: [
      {
        target: '[data-tour="nav-sidebar"], [data-tour="nav-mobile"]',
        title: "Main navigation",
        description:
          "The sidebar links every feature. On small screens, use the menu button at the top left to open the same navigation.",
      },
      {
        target: '[data-tour="nav-profile"]',
        title: "Profile menu",
        description:
          "From here you can change language or theme, open the guide, go to Settings, or sign out.",
      },
      {
        target: '[data-tour="topbar-guide"]',
        title: "Help anytime",
        description:
          "The book icon at the top right opens the main guide from any page without losing tour progress.",
        optional: true,
      },
    ],
  },
];
