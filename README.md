# ChefShop · ICS 511

ChefShop connects the student-run culinary store to institute fees, payroll and departmental finances. Angular renders the interface. Laravel owns the business records, account permissions and prices in MySQL. The course uses demonstration payments.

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

The shared classroom password is `ChefShop@2026`. Select **November 2026** for the seeded finance examples. Use the app's checkout test values or campus pickup with cash. Newsletter confirmations use the Laravel log mailer locally. Set real mail transport credentials separately to deliver mail.

## Quality checks

| Working directory | Command | Checks |
| --- | --- | --- |
| `backend/` | `php artisan test` | PHPUnit unit and HTTP feature tests in an isolated SQLite database |
| `chefshop/` | `npm test` | Jasmine and Karma in a headless browser |
| `chefshop/` | `npm run build` | Production Angular build |

## Performance and LogRocket

Open `/#/performance` as admin for this tab's first contentful paint, Angular navigation duration and API round-trip time. Each value is in milliseconds. The local case study and the implementation guide accompany the report in `deliverables/milestone-2/`.

For hosted monitoring, place the **public** LogRocket app ID (`organization/project`) in the `chefshop-logrocket-app` meta tag in `chefshop/src/index.html`, then rebuild or restart the development server. Choose the analytics option in **Cookie preferences**. The SDK emits **ChefShop Paint**, **ChefShop Navigation** and **ChefShop API** with `durationMs`, `durationBand`, `area` and `outcome`. The app disables DOM replay, network/console capture and IP collection. The health dashboard works locally without an account.

In the hosted project, create a dashboard named **ChefShop performance**. Add three **Timeseries → Total Events** charts, select a different event above in each, and group by its **durationBand** custom event property. Generate fresh activity, then open the matching sessions to inspect exact milliseconds. The dashboard needs an authorized LogRocket workspace. [Custom events](https://docs.logrocket.com/reference/track) · [Timeseries](https://docs.logrocket.com/docs/timeseries-1)

