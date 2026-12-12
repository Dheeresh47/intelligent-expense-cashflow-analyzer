# Intelligent Expense & Cashflow Analyzer

[![CI](https://github.com/Dheeresh47/intelligent-expense-cashflow-analyzer/actions/workflows/ci.yml/badge.svg)](https://github.com/Dheeresh47/intelligent-expense-cashflow-analyzer/actions/workflows/ci.yml)

A full-stack personal finance app. Sign in, record income and expenses, and see your
net cashflow, savings rate and spending by category, search and filter every transaction,
follow your money through an interactive flow diagram, and see a clearly-labelled
projection of the next few months.

## Screenshots

Captured from the running app with fake demo data (not real financial data).

| Overview | Money flow |
|---|---|
| ![Overview](docs/screenshots/overview.png) | ![Money flow with Food selected](docs/screenshots/money-flow.png) |

| Cashflow forecast | Transaction explorer |
|---|---|
| ![Forecast](docs/screenshots/forecast.png) | ![Transactions](docs/screenshots/transactions.png) |

| Sign in |
|---|
| ![Sign in](docs/screenshots/login.png) |

## Features

- **Accounts** – register and log in; each user sees only their own data.
- **Transaction explorer** – add, edit and delete transactions; search category and description, filter by type, category, date range and amount, sort, and page through results.
- **Highlights** – plain facts worked out from your own numbers (biggest spending category, savings, month-over-month change). They come from fixed rules and are labelled as such; there is no AI in this app.
- **Money flow** – an interactive Sankey diagram: income flows into your cashflow, then out to expense categories and savings (or a "Shortfall" when you overspend). Click a category to see it month by month, then jump straight to its transactions.
- **Cashflow forecast** – monthly income and expense history with a dashed projection of the next 3 or 6 months. It is a straight-line trend, labelled as an estimate, and it warns when your data is too irregular to trust.
- **Dashboard** – total income, total expenses, net cashflow and savings rate.
- **Charts** – spending by category (pie) and monthly income vs expense (line).
- **Range filter** – all time, or the last 1, 3, 6 or 12 months.
- **Validation and error handling** – every API input is validated; the UI shows the server's error message.

## Tech stack

| Layer | Technology |
|---|---|
| Client | React 19, Vite, React-Bootstrap, Recharts, Axios |
| Server | Node.js, Express 5, Mongoose 9 |
| Database | MongoDB |
| Auth | JWT (jsonwebtoken), bcrypt (bcryptjs) |
| Validation | Zod |
| Tests | Vitest, Supertest, Testing Library, mongodb-memory-server |
| CI | GitHub Actions |

## Architecture

```
client/  (React SPA)                      server/  (Express REST API)
┌──────────────────────┐   JSON / HTTPS   ┌─────────────────────────────────────┐
│ AuthContext (JWT in  │ ───────────────▶ │ routes ─▶ validate (Zod) ─▶ auth    │
│ localStorage)        │ Authorization:   │        ─▶ controllers ─▶ Mongoose   │
│ Dashboard + hooks    │ Bearer <token>   │ errorHandler (one error shape)      │
└──────────────────────┘                  └───────────────┬─────────────────────┘
                                                          ▼
                                                      MongoDB
                                           users, transactions (indexed by user + date)
```

Design decisions worth knowing:

- **Ownership is enforced on the server.** The user id comes from the verified token, never from the request body, and every query filters by it. A spoofed `userId` is ignored, and deleting another user's transaction returns 404.
- **Analytics run in MongoDB** using aggregation pipelines (`$group` by type, month and category), so the server returns small summaries instead of every transaction.
- **One error shape** everywhere: `{ "success": false, "message": "...", "errors": [{ "field", "message" }] }`. 500 responses never leak internals.
- **Login doesn't reveal whether an email exists**: wrong password and unknown email return the same 401, and a dummy hash is compared so timing is similar.
- **Search is built safely.** User text is regex-escaped before it reaches Mongo, date filters are inclusive UTC days, and sorting adds an `_id` tie-breaker so paging never repeats or skips rows.
- **The money-flow data is balanced by construction.** Income feeds a hub node, the hub feeds expenses plus a "Saved" node; if expenses exceed income a "Shortfall" source makes up the difference. Small categories merge into "Other" so the diagram stays readable.
- **The forecast is deliberately simple and honest.** It fits a least-squares line to the last 3–12 *complete* months (the current partial month is excluded), floors results at zero, treats empty months as zero, and reports R² so the UI can say when the trend is unreliable. It is an extrapolation, not a prediction of events.
- **Why MongoDB:** transactions are self-contained documents and the reporting needs are simple aggregations. A relational schema would also work well for this domain.

## Getting started

**Prerequisites:** Node.js 20+ and a MongoDB database. Either install MongoDB locally, or use a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

```bash
git clone https://github.com/Dheeresh47/intelligent-expense-cashflow-analyzer.git
cd intelligent-expense-cashflow-analyzer
```

**1. Server**

```bash
cd server
npm install
cp .env.example .env      # then edit .env (see below)
npm run dev               # http://localhost:5000
```

**2. Client** (in a second terminal)

```bash
cd client
npm install
cp .env.example .env      # optional; defaults to http://localhost:5000/api
npm run dev               # http://localhost:5173
```

Open http://localhost:5173, register an account, and add a few transactions.

### Environment variables

Server (`server/.env`):

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Random string of at least 32 characters; the server refuses to start without it |
| `PORT` | no | Defaults to `5000` |
| `JWT_EXPIRES_IN` | no | Token lifetime, defaults to `7d` |
| `CLIENT_ORIGIN` | no | Comma-separated allowed browser origins. Any origin is allowed if unset, so set it in production |

Generate a secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Client (`client/.env`): `VITE_API_URL` – base URL of the API, e.g. `http://localhost:5000/api`.

## API

All endpoints are under `/api`. Everything except `/health`, `/auth/register` and `/auth/login` needs `Authorization: Bearer <token>`.

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Liveness check |
| POST | `/auth/register` | Create an account: `{ name, email, password }` (password 8–72 chars) |
| POST | `/auth/login` | Log in: `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | Current user |
| POST | `/transactions` | Create: `{ type: "expense"\|"income", amount > 0, category, description?, date }` |
| GET | `/transactions` | Search and page the user's transactions. Optional: `q` (category/description text), `type`, `category`, `from`, `to` (inclusive days), `minAmount`, `maxAmount`, `sort` (`date`\|`amount`), `order`, `page`, `limit` (max 100). Returns `count`, `total`, `page`, `pages` |
| GET | `/transactions/categories` | The user's distinct category names |
| PUT | `/transactions/:id` | Update one of the user's transactions (same fields as create) |
| DELETE | `/transactions/:id` | Delete one of the user's transactions |
| GET | `/analytics/overview?range=` | Totals, savings rate, monthly trend, spending by category; `range` is `all`, `1`, `3`, `6` or `12` (months) |
| GET | `/analytics/flow?range=` | Sankey nodes and links: income categories → cashflow → expense categories and savings |
| GET | `/analytics/category?name=&type=&range=` | One category's total, count, average and gap-filled monthly series |
| GET | `/analytics/forecast?horizon=` | Monthly history plus a linear-trend projection (`horizon` 1–6 months) |

Ready-made example requests are in [`server/requests.http`](server/requests.http).

## Testing

```bash
cd server && npm test     # API tests against an in-memory MongoDB; no setup needed
cd client && npm test     # component tests
cd client && npm run lint
```

The server tests cover registration and login, rejection of missing, forged and expired tokens, input validation, per-user data isolation, search/filter/sort/paging (including regex injection and stable paging), the analytics calculations, the money-flow builder (balance, shortfall, grouping) and the forecast maths (known linear data, clamping, partial-month exclusion, gaps, year rollover). The client tests cover the auth pages, the transaction form and explorer, the dashboard tabs and drill-down from the flow diagram to transactions, and the forecast view, including error and empty states. The Sankey and line chart internals are checked by eye, not by unit tests, because the test DOM has no layout.

[GitHub Actions](.github/workflows/ci.yml) runs the server tests and the client lint, tests and build on every push and pull request.

## Deployment

Configuration is included, but this repository does not claim a live deployment. A typical free setup:

1. **Database** – create a free MongoDB Atlas cluster and copy its connection string.
2. **API** – on [Render](https://render.com), create a Blueprint from this repo ([`render.yaml`](render.yaml)). Set `MONGO_URI` and `CLIENT_ORIGIN`; `JWT_SECRET` is generated for you. The free tier sleeps when idle, so the first request after a pause is slow.
3. **Client** – on [Vercel](https://vercel.com), import the repo with **Root Directory** `client` and set `VITE_API_URL` to `https://<your-api>.onrender.com/api`.
4. Set the API's `CLIENT_ORIGIN` to the client's final URL and redeploy.

## Limitations and ideas for next steps

- The token is kept in `localStorage` for simplicity. HttpOnly cookies would be safer against XSS but need CSRF handling.
- No password reset, email verification or refresh tokens.
- Amounts are in rupees only.
- The forecast is a linear trend: it cannot anticipate seasonality, bonuses or one-off purchases.
- Categories are free text rather than a managed list, and there are no budgets or recurring transactions.
- Possible extension: receipt OCR to pre-fill a transaction from a photo.
