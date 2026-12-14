# Expense Tracker

Expense Tracker is a personal finance app for tracking income, expenses and savings in Indian rupees (₹). Use it to see where your money goes, set monthly spending limits and compare your progress across different periods.

Your first visit starts with ₹0 balance, income and expenses. Open **Transactions** and choose **Add transaction** to record your first income or expense.

**Live site:** [expense-tracker-one-xi-mauve.vercel.app](https://expense-tracker-one-xi-mauve.vercel.app)

## Features

| Page | What you can do |
| --- | --- |
| Dashboard | Check your balance, monthly income, expenses, savings, recent activity and upcoming transactions. |
| Transactions | Add, edit and delete income and expenses. Search descriptions, combine type, category and date filters, and sort by date or amount. |
| Budgets | Set monthly limits by expense category, monitor overspending and copy missing limits from the previous month. |
| Recurring | Schedule weekly, monthly or yearly entries, pause or resume schedules and review missed dates. |
| Savings goals | Set targets, record contributions and withdrawals, and follow progress towards each goal. |
| Analytics | Compare periods, explore monthly charts and financial insights, and review expense categories, budget usage and savings activity. |

## Screenshots with example records

![Dashboard with sample balances, monthly income and expenses, and spending by category](docs/screenshots/dashboard.png)

**Explore the other pages:** [Transactions](docs/screenshots/transactions.png) · [Budgets](docs/screenshots/budgets.png) · [Recurring](docs/screenshots/recurring.png) · [Savings goals](docs/screenshots/savings-goals.png) · [Analytics](docs/screenshots/analytics.png)

## Data storage and limitations

Your personal records live in **LocalStorage in this browser**. They normally survive refreshes and closing and reopening the browser. Clearing site data can erase them permanently. There is no server backup, user account, authentication system, backend or external database.

Records do not sync across devices, browsers or browser profiles. Each website origin (protocol, hostname and port) has separate storage. For example, a local development server and a preview on another port show different histories. Use the same browser profile and address to return to your records.

The app uses INR and a light theme. Recurring schedules create records while the app is open or when you return. They cannot move money or make bank payments.

## Technology

React 19 and JavaScript power the views. Vite 8 builds the site. The interface uses plain CSS, Lucide React icons, Recharts and locally hosted Plus Jakarta Sans. ESLint checks the source and the Node.js test runner checks the financial logic.

## Run locally

Install Node.js 24 LTS with npm. Open PowerShell in the project folder containing `package.json` and run the following commands. On macOS or Linux, use `npm` in place of `npm.cmd`.

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local address printed in the terminal. No API keys or environment variables are required.

### Checks and production build

Run the checks below, then build before starting the preview. Open the preview address printed in the terminal to inspect the generated site. Rebuild after changing the source.

| Command | Purpose |
| --- | --- |
| `npm.cmd run lint` | Check JavaScript and React code |
| `npm.cmd test` | Run tests for transactions, filters, storage, migration, budgets, schedules, goals, analytics and integrated financial reports |
| `npm.cmd run build` | Generate the production site in `dist/` |
| `npm.cmd run preview` | Serve the latest production build locally |

## Project structure

```text
docs/screenshots/  Sample page previews
public/          Favicon and static assets
src/
  assets/        Local font and licence
  components/    Layout, dialogs, charts and page components
  config/        Navigation links and dashboard shortcuts
  data/          Sample records, categories and storage validation
  hooks/         Shared financial data, current date and recurring updates
  styles/        Design tokens, responsive layouts and component styles
  utils/         Financial calculations, validation and formatting
  views/         Six application pages
  App.jsx        Hash navigation and page selection
  main.jsx       Application entry point
test/            Financial logic and integration tests
index.html       Page metadata and root element
vite.config.js   Build configuration
```

## Reading the numbers

**Analytics** covers the last 3, 6 or 12 months, this year, the previous year or a custom date range. Comparisons use the immediately preceding period of equal length when records are available. A partial month includes only spending in the selected dates against the full monthly limit. Goal activity follows the selected dates, while current progress includes the entire contribution and withdrawal history.

`src/utils/finance.js` works in integer paise. Personal balance includes all transactions. The monthly overview covers six calendar months ending this month. Cards, categories and daily spending use the current month. List filters do not affect dashboard totals.

## Financial planning

- **Budgets** (`#budgets`) tracks one limit per expense category and calendar month. Spending counts even if recorded before creating the limit. The warning starts at 80%. Remaining budget can go negative. Other expenses appear under unbudgeted spending. Copying last month fills missing categories and keeps existing limits.
- **Recurring** (`#recurring`) schedules weekly, monthly or yearly income and expenses. Short months use their last available day, returning to the original day when possible. An end date includes that day. Editing a schedule affects future payments. Resuming skips the paused period through today. Removing a schedule preserves recorded transactions. The app records entries only and cannot initiate bank payments.
- **Savings goals** (`#goals`) tracks contributions and withdrawals independently from income and expenses. The dashboard counts progress up to each goal’s target so surplus savings in one goal cannot fill another. A withdrawal can reopen a completed goal. Goal deletion removes its contribution history.

### Recurring entries and review

Automatic posting runs while the app is open and catches up when reopened. Review earlier start dates, possible duplicates and backlogs over 12 entries on the Recurring page. Each review shows up to 50 dates. Checked dates post when you confirm. Unchecked dates are permanently skipped. Browsers without Web Locks require review for every posting. Use one tab for editing in those browsers because simultaneous writes cannot be fully coordinated.

The original scheduled date and schedule ID identify each generated transaction. Editing or removing a recorded occurrence leaves the schedule’s processed date intact. The schedule and generated entries save together.

## Storage and migration

The storage key is `expense-tracker:v1`. Schema version 2 adds `budgets`, `recurringSchedules` and `savingsGoals`. Valid version 1 records migrate in memory and persist with the next successful save. Empty personal histories remain empty. Invalid or unsupported data pauses saving to protect the original. If another tab changes records during an edit, reopen the latest record before saving.

## Credits

Plus Jakarta Sans is bundled with its [SIL Open Font License](src/assets/fonts/OFL.txt).
