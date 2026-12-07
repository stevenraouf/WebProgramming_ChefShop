# ChefShop · ICS 511

ChefShop connects the student-run culinary store to institute fees, payroll and departmental finances. Angular renders the interface. Laravel owns the business records, account permissions and prices in MySQL. The course uses demonstration payments.

The full-stack Milestone 2 application is on `main`. The [Milestone 1 review branch](https://github.com/stevenraouf/WebProgramming_ChefShop/tree/milestone-1-review) runs entirely in the browser and includes the offline shopping assistant.

## Start on Steven's Windows workstation

From the folder containing this file, run `.\start-chefshop.ps1` in PowerShell. Leave the terminal open and visit **http://localhost:4200/#/**. If the application is already running, open that address directly. The local machine settings point the launcher to its private MySQL instance and installed PHP.

## First run on another computer

Install MySQL 8, PHP 8.4.1 or newer with the Laravel extensions and `pdo_mysql`, Composer 2, and Node 22.12+ with npm. For the PHP tests also enable `pdo_sqlite` and `sqlite3`. Use a recent Chrome or Edge for Angular tests.

1. In MySQL, create a database named `chefshop` and an application user with privileges on that database. Use a password you choose and keep the database running.
2. From `backend/`, run `composer install`. Copy `.env.example` to `.env`. Set `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME` and `DB_PASSWORD` for your database. Keep `APP_ENV=local` for the classroom fixtures.
3. Run `php artisan key:generate` on first installation, then `php artisan migrate --seed`. Keep the generated key for subsequent runs. It protects encrypted records and sessions.
4. From `chefshop/`, run `npm ci`.
5. Start `php artisan serve --host=127.0.0.1 --port=8000` in `backend/` and `npm start` in `chefshop/` in separate terminals. On Windows the root launcher can start both. Open **http://localhost:4200/#/**.

Angular's development proxy forwards `/api/**` to port 8000 under the browser's origin. A production host needs the same routing arrangement, the compiled Angular output, HTTPS, a private Laravel application key and production credentials. The local fixtures include shared classroom passwords.

## Evaluation login

| Username | Workspace |
| --- | --- |
| `alex` | Student invoices, receipts and store orders |
| `nadia` | Own pay and catering allowances |
| `accounts` | Finance, budgets, payroll, fees and profitability |
| `admin` | Finance, role management and site performance |

The shared classroom password is `ChefShop@2026`. Select **November 2026** for the seeded finance examples. Use the app's checkout test values or campus pickup with cash. The Operations dashboard counts ledger income categorized as sales in its Sales total and department chart. Net income includes all income categories and deducts expenses and payroll.

## Shopping assistant and subscription confirmations

Open **Ask the kitchen** in the footer. Try “Greek meals under EGP 150”, open a suggestion, or ask for the price of a menu item. The local assistant classifies questions and looks up products in the catalog. For optional Together AI classification, set `TOGETHER_API_KEY` and `TOGETHER_MODEL` in Laravel's private environment and refresh its configuration. The customer can then opt to send the current question to Together.

On Steven's workstation, Laravel sends newsletter opt-in confirmations to a local SMTP inbox at **http://127.0.0.1:8026/**. The launcher starts Mailpit when it is installed and configured in the local settings. On another machine, follow the Mailpit example in `backend/.env.example` or supply your SMTP provider's host, port, credentials and verified sender for external delivery. Run `php artisan config:clear` after editing the mail settings. A fresh profile using the example environment writes email to the application log until a mail transport is configured.

## Quality checks

| Working directory | Command | Checks |
| --- | --- | --- |
| `backend/` | `php artisan test` | PHPUnit unit and HTTP feature tests in an isolated SQLite database |
| `chefshop/` | `npm test` | Jasmine and Karma in a headless browser |
| `chefshop/` | `npm run build` | Production Angular build |

To rebuild the Milestone 2 submission from a Git checkout, stage any new source and evidence files, then run `python deliverables/milestone-2/package_submission.py` from the repository root. It includes the tracked application, reports, evidence and demo, and verifies every archived file against its source.

## Performance and LogRocket

Open `/#/performance` as admin for this tab's first contentful paint, Angular navigation duration and API round-trip time. Each value is in milliseconds. The local case study and the implementation guide accompany the report in `deliverables/milestone-2/`.

The `chefshop-logrocket-app` meta tag in `chefshop/src/index.html` contains the public app ID `mkknev/chefshop`. Team members can view the hosted charts when signed in to LogRocket. In **Cookie preferences**, choose **Allow performance monitoring**, then open the shop and switch the theme. The SDK emits **ChefShop Paint**, **ChefShop Navigation** and **ChefShop API** with `durationMs`, `durationBand`, `area` and `outcome`. The app disables DOM replay, network/console capture and IP collection. The local health dashboard works without a LogRocket account.

The team dashboard has three saved time series. Each point shows the median `durationMs` for one event during that hour. The default view covers the last day. To revisit the evaluation run, select a date range that includes **7 December 2026** while the data is retained, or use the saved screenshot. [Open ChefShop performance in LogRocket](https://app.logrocket.com/mkknev/chefshop/metrics/314631) · [View the verified dashboard screenshot](deliverables/milestone-2/evidence/logrocket-hosted-dashboard.jpg)

| Chart | What it measures |
| --- | --- |
| [First contentful paint](https://app.logrocket.com/mkknev/chefshop/metrics/314631/metric/2075841) | Time from the start of page navigation until the browser first draws content. |
| [Angular navigation](https://app.logrocket.com/mkknev/chefshop/metrics/314631/metric/2075842) | Time from the start to the completion of an Angular route change. |
| [API round-trip time](https://app.logrocket.com/mkknev/chefshop/metrics/314631/metric/2075843) | Time the browser waits for a ChefShop API request to finish. |

