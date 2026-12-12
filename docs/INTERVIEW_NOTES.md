# Interview notes

Talking points for explaining this project. Everything here describes what the code
actually does; where something is a limitation, it says so.

## 30-second pitch

A full-stack expense tracker where each user signs in and sees only their own data. Beyond
CRUD, it lets you search and filter every transaction, shows where your money goes as an
interactive flow diagram, and projects the next few months of cashflow with a method I can
explain and an honest "this is an estimate" label. The server is Express and MongoDB with
JWT auth, Zod validation and about 100 tests; the client is React.

## Architecture in one breath

React SPA -> REST API (`routes -> validate (Zod) -> requireAuth -> controller -> Mongoose`)
-> MongoDB. One error handler produces one error shape. Analytics are computed in MongoDB
with aggregation pipelines, and the interesting logic (`services/flow.js`,
`services/forecast.js`) is pure functions so it can be unit-tested without a database.

## Design decisions and the "why"

**Ownership is enforced on the server.** The user id comes from the verified JWT (`req.userId`),
never from the request body, and every query filters by it. Another user's id on update or
delete returns 404, not 403, so the API doesn't confirm the record exists.

**Login doesn't leak which emails exist.** Wrong password and unknown email return the same
401, and a dummy bcrypt hash is compared for unknown emails so response time is similar.

**The server refuses to start without a strong `JWT_SECRET`** (missing or under 32 chars).
Failing loudly at boot beats running with a guessable secret.

**Search is safe by construction.** The text query is regex-escaped before it reaches Mongo,
so a search for `.*` matches the literal characters rather than everything. Date filters are
inclusive UTC days (`to` means end of that day). Sorting adds an `_id` tie-breaker, because
sorting only by date or amount with duplicates can repeat or skip rows between pages.

**Analytics run in the database.** `$group` pipelines return small summaries instead of
shipping every transaction to Node. Month maths is all UTC so a transaction near midnight
doesn't flip months depending on the server's timezone.

**Money-flow diagram is balanced by construction.** Income categories feed a "Cashflow" hub;
the hub feeds expense categories plus a "Saved" node. If expenses exceed income, a "Shortfall"
source node makes up the difference so the flows still add up. Zero-value links are dropped,
and when a side has more than 8 nodes the smallest merge into "Other (n)" to keep it readable.
Recharts' Sankey wants numeric node indices, so the client maps ids to indices.

**The forecast is deliberately simple.**
- Fit: ordinary least squares, `y = intercept + slope * month`, separately for income and
  expenses, then net = income - expenses.
- Data: the last 3 to 12 *complete* months. The current month is excluded because a half-finished
  month would drag the trend down. Months with no transactions between the first and last count
  as zero.
- Safety: projections are floored at zero; fewer than 3 months returns `sufficient: false` and
  the UI explains what's missing instead of drawing a meaningless line.
- Honesty: the API returns R^2 (how much of the month-to-month variation the line explains).
  When it's low, the UI warns that the estimate is unreliable.
- It is extrapolation, not prediction: it can't know about a bonus, a holiday or a big purchase.

## Questions you should expect

**Why MongoDB and not SQL?** Transactions are self-contained documents and the reporting is
simple aggregation, so Mongo fits. A relational schema would also work well here, and I'd
choose it if I added things like budgets with foreign keys or reporting joins.

**Why JWT in localStorage?** Simplicity. It is exposed to XSS; HttpOnly cookies are safer but
need CSRF protection. It's listed as a known limitation in the README.

**Why linear regression and not something fancier?** With 3 to 12 data points per user, a
complex model would overfit and be impossible to justify. A line is explainable in one sentence,
and R^2 tells the user when to distrust it.

**How would you scale it?** Indexes on `userId + date` already exist for the main queries.
Next steps would be pagination cursors instead of skip/limit for very large histories, caching
analytics per user, and moving rate limiting to a shared store (it's in-memory per instance now).

**How did you test it?** Server: Vitest + Supertest against an in-memory MongoDB, covering
auth, validation, per-user isolation, search edge cases (regex injection, stable paging), the
flow builder and the forecast maths with known data. Client: Testing Library for forms, the
explorer, tabs, drill-down and error/empty states. CI runs both on every push.

**Did tests ever catch a real bug?** Yes: they caught form labels not tied to their inputs
(an accessibility bug), and I mutation-checked the flow and forecast code by deliberately
breaking it to confirm the tests fail.

## Honest limitations (say these before they ask)

- No live deployment (screenshots are from a local run with fake data).
- Token in localStorage; no password reset, email verification or refresh tokens.
- Rupees only; categories are free text; no budgets or recurring transactions.
- Forecast is a linear trend; no seasonality.
- The Sankey and line-chart rendering is verified by eye, not unit tests, because the test DOM
  has no layout. Component logic around them is tested.
- Test gap: in a mutation check, removing the forecast's "exclude current month" rule was not
  caught by the combined run, so that rule has weaker coverage than the others.

## If asked "what would you do next?"

Receipt OCR to pre-fill a transaction, budgets with alerts, seasonality-aware forecasting, and
a deployed demo with seeded fake data.
