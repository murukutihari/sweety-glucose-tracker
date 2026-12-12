# Sweety — Blood Glucose Tracker

Junior full-stack developer hiring assignment for Kenpath.

## Overview

Sweety is a web application where users can record blood glucose readings in mg/dL, review their history, and compare daily and monthly summaries. Each user has a separate account and can access only their own readings.

### Problem statement

A glucose log can be hard to review when readings are spread across dates and meal times. Sweety gives users one place to record a value for a predefined slot, see which slots are still missing, and summarize their entries over consistent date ranges.

### Features

- Register, sign in, and sign out. Protected pages redirect signed-out users to login.
- Add, view, edit, and delete readings. The dashboard shows progress for the selected date and paginates reading history.
- View daily, month-to-date, and previous-month summaries. The daily report shows each meal slot and marks missing entries.
- Explore the selected calendar month's readings in a responsive line chart with date, slot, and value tooltips.
- Load a synthetic demo account and readings for a quick review.

## Technology and architecture

| Layer | Technology |
| --- | --- |
| Frontend | JavaScript, React, Vite, React Router, Axios, CSS, Recharts |
| Backend | Node.js, Express, `pg`, dotenv, CORS, bcrypt, jsonwebtoken |
| Database | PostgreSQL 18 |
| Testing | Jest and Supertest for the API. Vitest, React Testing Library, and jsdom for the frontend. |
| Optional database tooling | Docker Compose |

React renders the pages and keeps the active session in context. Axios calls the REST API. Express routes requests through authentication and validation, then controllers and services use a shared PostgreSQL pool. PostgreSQL enforces the reading constraints and calculates report summaries.

```mermaid
flowchart LR
    User[User] --> React[React and React Router]
    React -->|Axios, JSON and Bearer JWT| Express[Express REST API]
    Express --> Auth[Authentication and validation]
    Auth --> Logic[Controllers and report service]
    Logic --> Pool[pg connection pool]
    Pool --> Database[(PostgreSQL 18)]
```

### Project structure

```text
sweety-glucose-tracker/
├── backend/
│   ├── database/            # schema.sql, init.js, seed.js
│   ├── src/                 # Express app and server entry point
│   │   ├── config/          # PostgreSQL pool
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── validators/
│   ├── tests/               # API and database integration tests
│   ├── .env.example
│   └── .env.test.example
├── frontend/
│   ├── src/                 # App.jsx and main.jsx
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/        # Axios client and API calls
│   │   ├── styles/
│   │   └── utils/
│   ├── tests/               # UI tests and chart data tests
│   └── .env.example
├── .env.example             # Optional Compose configuration
├── docker-compose.yml
└── PROJECT_PLAN.md
```

## Local setup

### Prerequisites

- Node.js and npm. The project was verified with Node.js **26.15.0** and npm **11.21.3**.
- PostgreSQL 18 with access to create local databases. Use `psql` or pgAdmin.
- Docker with Compose v2 is optional when running PostgreSQL in a container.

Run the following commands from the repository root in PowerShell. On systems where npm is available directly, use `npm` in place of `npm.cmd`.

### 1. Install dependencies

```powershell
npm.cmd --prefix backend ci
npm.cmd --prefix frontend ci
```

### 2. Create the PostgreSQL databases

Start PostgreSQL. Run each command only if the corresponding database is missing, or create the databases in pgAdmin.

```powershell
psql -h localhost -p 5432 -U postgres -d postgres -c "CREATE DATABASE sweet_db;"
psql -h localhost -p 5432 -U postgres -d postgres -c "CREATE DATABASE sweet_test_db;"
```

`sweet_db` stores local development data. `sweet_test_db` is dedicated to automated backend tests.

### 3. Configure environment variables

Use these templates to create missing local files. Keep existing local configuration if it is already correct.

```powershell
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (!(Test-Path backend/.env.test)) { Copy-Item backend/.env.test.example backend/.env.test }
if (!(Test-Path frontend/.env.local)) { Copy-Item frontend/.env.example frontend/.env.local }
```

| Example | Local file | Variables |
| --- | --- | --- |
| [backend/.env.example](backend/.env.example) | `backend/.env` | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, `PORT`, `FRONTEND_ORIGIN` |
| [backend/.env.test.example](backend/.env.test.example) | `backend/.env.test` | `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_NAME`, `TEST_DB_USER`, `TEST_DB_PASSWORD` |
| [frontend/.env.example](frontend/.env.example) | `frontend/.env.local` | `VITE_API_URL` |
| [.env.example](.env.example) | Root `.env`, for Docker only | `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_HOST_PORT` |

For local PostgreSQL, the backend examples use `localhost:5432` and the `postgres` role. Enter the appropriate local passwords in the two backend files. Keep `DB_NAME=sweet_db` and `TEST_DB_NAME=sweet_test_db`. Set `JWT_SECRET` to a private, randomly generated value in `backend/.env`. The API defaults to port `5000` and the frontend defaults to `http://localhost:5000/api`. If Vite runs on a different origin, set `FRONTEND_ORIGIN` to that origin and restart the backend.

### 4. Initialize and seed the development database

```powershell
npm.cmd --prefix backend run db:init
npm.cmd --prefix backend run db:seed
```

Initialization creates missing tables. The optional seed creates a synthetic account and adds readings for today, earlier dates in the current month when available, and the previous month. Rerunning it preserves existing readings. It stops if the demo email belongs to an account with different credentials or a different name.

| Demo field | Value |
| --- | --- |
| Name | Demo Patient |
| Email | `demo@sweety.example` |
| Password | `Demo@12345` |

These credentials are for a local synthetic demonstration.

### 5. Start the application

Start the backend in one terminal and the frontend in another.

```powershell
npm.cmd --prefix backend start
```

```powershell
npm.cmd --prefix frontend run dev
```

Open `http://localhost:5173`. Use `npm.cmd --prefix backend run dev` to restart the backend automatically on source changes. Check the API and its database connection with `curl.exe -i http://localhost:5000/api/health`.

## API reference

The base URL is `http://localhost:5000/api`. Send JSON bodies with `Content-Type: application/json`. Protected endpoints require the `Authorization: Bearer <token>` header.

| Method and path | Auth | Input | Success response |
| --- | --- | --- | --- |
| `GET /health` | Public | None | `200` with `{ status, database }` |
| `POST /auth/register` | Public | `name`, `email`, `password` | `201` with `{ user }` |
| `POST /auth/login` | Public | `email`, `password` | `200` with `{ token, user }` |
| `GET /auth/me` | Bearer | None | `200` with `{ user }` |
| `GET /readings` | Bearer | Optional `page`, `limit`, `start_date`, `end_date` | `200` with `{ readings, pagination }` |
| `POST /readings` | Bearer | Reading fields | `201` with `{ reading }` |
| `GET /readings/:id` | Bearer | Reading ID | `200` with `{ reading }` |
| `PUT /readings/:id` | Bearer | Reading ID and all three reading fields | `200` with `{ reading }` |
| `DELETE /readings/:id` | Bearer | Reading ID | `204` with an empty body |
| `GET /reports/daily` | Bearer | Required `date` query parameter | `200` with `{ report }`, including `readings` |
| `GET /reports/mtd` | Bearer | Required `date` query parameter | `200` with `{ report }` |
| `GET /reports/monthly` | Bearer | Required `date` query parameter | `200` with `{ report }` |

A user response contains `id`, `name`, `email`, and `created_at`. A reading response contains `id` and the fields below.

```json
{
  "reading_date": "2026-10-15",
  "time_slot": "After lunch",
  "glucose_value": 112
}
```

The readings list defaults to page 1 and 20 records per page. The maximum limit is 100. It orders readings by date descending and slot order within each day. The `pagination` object contains `page`, `pageSize`, `totalRecords`, and `totalPages`. Supply both range dates to filter inclusively. An out-of-range page returns an empty list with the matching totals.

Error responses contain `status` and `message`. Invalid input returns `400`, invalid credentials or missing, invalid, or expired tokens return `401`, and an unavailable reading returns `404`, including a reading owned by another user. Duplicate-email and slot or daily-limit conflicts return `409`. The health route returns `503` when PostgreSQL is unavailable.

## Database schema

```mermaid
erDiagram
    USERS ||--o{ READINGS : owns
    USERS {
        integer id PK
        text name
        text email UK
        text password_hash
        timestamptz created_at
    }
    READINGS {
        integer id PK
        integer user_id FK
        date reading_date
        text time_slot
        integer glucose_value
        timestamptz created_at
        timestamptz updated_at
    }
```

Both tables use identity primary keys. The `readings.user_id` foreign key uses `ON DELETE CASCADE`. The composite unique constraint on `(user_id, reading_date, time_slot)` disallows duplicate slots and provides an index for user/date queries. Database checks enforce the allowed slots and glucose range. See [schema.sql](backend/database/schema.sql) for the definitions.

### Validation rules

- Registration requires a name, a valid email, and a password of at least eight characters and at most 72 UTF-8 bytes. Name and email are trimmed, and email is lowercased and unique.
- A reading requires a valid calendar date in `YYYY-MM-DD` format and a whole-number glucose value from 40 through 600 mg/dL. Dates after today in Asia/Kolkata are rejected.
- The four slots are **Morning (fasting)**, **After breakfast**, **After lunch**, and **After dinner**. A user can record at most one value per slot per day. An update can keep its current slot.
- Pagination arguments must be positive integers, and a date range must be in chronological order. The backend enforces the rules for all clients.

## Report calculations

All date boundaries are inclusive and use the authenticated user's readings. For a selected date of **15 October 2026**, the periods are:

| Report | Range |
| --- | --- |
| Daily | 15 October 2026 |
| Month-to-date | 1–15 October 2026 |
| Previous monthly | 1–30 September 2026 |

Each report returns `start_date`, `end_date`, `highest`, `lowest`, `average`, and `reading_count`. PostgreSQL averages all readings in the range and rounds to one decimal. The UI always formats the average with one decimal. Empty periods return null glucose metrics, a zero count, and a message. The daily report includes recorded slots and values, and the UI labels other slots **Not recorded**.

## Automated tests

Configure `backend/.env.test` before running backend tests. The suite checks the connected database name before setting up the schema and cleaning up synthetic fixtures. It uses its own signing key and does not run against `sweet_db`. Frontend tests mock API requests and run without PostgreSQL or a running API.

```powershell
npm.cmd --prefix backend test
npm.cmd --prefix backend run test:coverage
npm.cmd --prefix frontend test
npm.cmd --prefix frontend run test:watch
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build
```

Backend coverage output is written to `backend/coverage/lcov-report/index.html`.

## Implemented bonus features

- **Monthly chart** — Recharts plots actual readings across the calendar month containing the selected report date. Same-day slots have separate points, and missing days leave gaps.
- **Server-side pagination** — PostgreSQL serves bounded history pages. Daily dashboard progress, reports, and chart data are independent of the displayed history page.
- **Docker database** — Compose runs PostgreSQL 18 with a health check and persistent named volume. The host port defaults to `127.0.0.1:5433`, allowing local PostgreSQL to keep using `5432`.

### Optional Docker setup

Copy the root `.env.example` to `.env` if missing and set a private `POSTGRES_PASSWORD`. From the repository root, run:

```powershell
docker compose config --quiet
docker compose up --wait postgres
docker compose ps
```

Set `DB_HOST=127.0.0.1` and `DB_PORT` to `POSTGRES_HOST_PORT` in `backend/.env`. Match `DB_NAME`, `DB_USER`, and `DB_PASSWORD` to the Compose values. Then run `npm.cmd --prefix backend run db:init` and start both apps with npm as above. PostgreSQL creates the configured database and role on first startup with an empty volume.

Use `docker compose stop postgres` to stop the service and `docker compose up --wait postgres` to resume it. The named volume retains the database. Compose passed static checks. Container startup and health were not runtime-tested because Docker was unavailable on the development machine.

## Security considerations

- Passwords are hashed with bcrypt and excluded from API responses. PostgreSQL queries use parameters and scope reads and writes to the user identified by the verified token.
- Authentication, reading, and report responses include `Cache-Control: no-store` so HTTP caches should not store tokens or reading data.
- The API issues one-hour JWTs. React context holds the active token in memory and Axios sends it as a Bearer header. Refreshing or reopening the page requires signing in again. The app clears the session on sign-out, token expiry, or a protected API request returning `401`.
- Sign-out clears browser memory. A previously issued token remains valid until its expiration because the API has no token revocation or refresh flow.
- Keep database passwords and JWT secrets in backend configuration. `VITE_*` values are visible to the browser. Environment examples contain placeholders or local defaults.

## Application demonstration

These screenshots were captured in Chrome using the local application and synthetic demo data.

### Login and registration

| Sign in | Create an account |
| --- | --- |
| ![Sweety sign-in page with empty email and password fields](docs/screenshots/01-login.png) | ![Sweety registration page with empty name, email, and password fields](docs/screenshots/02-register.png) |

### Patient dashboard

The dashboard shows the selected day's progress alongside the reading form and paginated history.

![Demo Patient dashboard with the reading form, four recorded slots, and reading history](docs/screenshots/03-dashboard.png)

### Glucose reading management

| Add a reading | Edit an existing reading |
| --- | --- |
| ![Confirmation after saving a synthetic glucose reading](docs/screenshots/04-add-reading.png) | ![Edit form populated with the selected reading's date, slot, and value](docs/screenshots/06-edit-reading.png) |

Values below 40 or above 600 mg/dL receive an inline validation message.

![Reading form showing a validation error for an out-of-range glucose value](docs/screenshots/05-validation.png)

### Reports and monthly trend

The daily report shows the summary metrics and each recorded slot.

![Daily report showing highest, lowest, average, count, and readings by slot](docs/screenshots/07-daily-report.png)

| Month-to-date | Previous calendar month |
| --- | --- |
| ![Month-to-date summary with its date range and glucose metrics](docs/screenshots/08-month-to-date.png) | ![Previous-month summary with the full calendar-month date range and glucose metrics](docs/screenshots/09-monthly-report.png) |

![Monthly glucose trend chart with separate points for recorded readings and gaps on unrecorded days](docs/screenshots/10-chart.png)

### Automated test results

![Jest and Vitest output showing 64 backend tests and 18 frontend tests passing](docs/screenshots/11-test-results.png)

### Screen recording script (2 minutes 35 seconds)

Before recording, start both apps, seed the local demo database, and pick a past date with an unused slot. Pause recording while entering login credentials. Use synthetic readings throughout.

| Time | Show | Say |
| --- | --- | --- |
| 0:00–0:25 | Open Login, follow **Create an account**, then return and sign in. | “Sweety is a blood glucose tracker. Users can create an account and sign in to access their own readings.” |
| 0:25–0:50 | Show the dashboard, select the prepared date, and point to daily progress and history. | “The dashboard shows which slots have been recorded for this date. The history below lists saved readings.” |
| 0:50–1:20 | Select the unused slot, try **39 mg/dL**, then enter **112 mg/dL** and save. | “Sweety accepts whole numbers from 40 to 600. The invalid value shows an inline error. Saving the valid value refreshes progress and history.” |
| 1:20–1:45 | Edit the new synthetic entry to **118 mg/dL**, save it, then confirm its deletion. | “I can update an existing reading or remove it after confirming.” |
| 1:45–2:20 | Open Reports, select a seeded date, show the three report periods, and hover over a chart point. | “The daily report shows values by slot. Month-to-date ends on the selected date, and the monthly report covers the previous calendar month. The chart shows individual readings for the selected month.” |
| 2:20–2:35 | Show the automated test results, then sign out. | “The backend and frontend test suites passed. Signing out returns me to the login page.” |

## Notes and assumptions

- The assignment explicitly requires PostgreSQL, so Sweety uses PostgreSQL instead of MongoDB.
- The application timezone is **Asia/Kolkata**. Reading and report dates are calendar dates.
- The monthly report covers the entire previous calendar month relative to the selected date. The trend chart covers the month containing the selected date.
- Each user can save a maximum of four readings per day, one per predefined slot.
- Sweety tracks user-entered readings. Medical diagnosis and treatment are outside its scope.

## Improvements with more development time

- Add browser end-to-end tests and run all suites in continuous integration.
- Introduce versioned migrations for schema changes.
- Add login rate limiting and a session design with server-side revocation.
- Expand keyboard and screen-reader testing, especially for chart interactions.
