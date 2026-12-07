# ChefShop Angular frontend

ChefShop is the Angular interface for the ICS 511 culinary institute. Follow the [full-stack setup and evaluation instructions](../README.md) to start Laravel and MySQL before opening the storefront.

From this directory, `npm ci` installs the locked dependencies and `npm start` starts Angular at http://localhost:4200/. The development server proxies `/api/` to Laravel. Run `npm test` for Jasmine/Karma and `npm run build` for the production build.

Store, account and institute finance pages are in `src/app/store/`, `account/` and `finance/`. Shared application services live in `src/app/core/`. The admin performance dashboard and LogRocket integration live in `src/app/monitoring/`. The local V6 imagery, fonts and meal explorer are under `public/assets/`.
