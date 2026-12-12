# Sweety frontend

The React and Vite app provides sign-in, registration, a patient dashboard for managing glucose readings, daily and monthly reports, and a not-found page.

## Run locally

From the repository root, configure and initialize the backend using the [project README](../README.md). Set a private `JWT_SECRET` in `backend/.env` and start the API.

```powershell
npm.cmd --prefix backend start
```

In a second PowerShell terminal, start Vite.

```powershell
npm.cmd --prefix frontend run dev
```

Open `http://localhost:5173`. The API base URL defaults to `http://localhost:5000/api`. To override it, copy `frontend/.env.example` to `frontend/.env.local`, set `VITE_API_URL`, and restart Vite. Vite exposes `VITE_*` variables to the browser, so keep the JWT secret and database credentials in the backend environment.

## Authentication flow

Register calls `POST /api/auth/register` and returns to sign-in on success. Sign-in calls `POST /api/auth/login`, then sends the token as a Bearer header to `GET /api/auth/me` to load the account.

The token lives in React memory. **Refreshing the page requires signing in again.** Sign-out clears the local session, and token expiration or a rejected authenticated request returns the user to sign-in. The app does not write passwords or tokens to browser storage.

## Frontend files

| Files | Purpose |
| --- | --- |
| `src/main.jsx`, `src/App.jsx` | Start React and define routes with React Router. |
| `src/context/`, `src/hooks/useAuth.js` | Keep the account and token in memory and expose login and logout to pages. |
| `src/services/api.js`, `src/utils/auth.js` | Configure Axios, call the auth endpoints, read token expiry for the session timer, and display API errors. |
| `src/services/readings.js`, `src/hooks/useReadings.js` | Call the authenticated readings endpoints and refresh the history after changes. |
| `src/components/ReadingForm.jsx`, `DailyProgress.jsx`, `ReadingHistory.jsx`, `DeleteReadingDialog.jsx` | Share reading entry, slot progress, history, and deletion confirmation between dashboard states. |
| `src/pages/Reports.jsx`, `src/components/ReportCard.jsx`, `ReportSummary.jsx`, `src/services/reports.js` | Load and display the three authenticated reports for one date. |
| `src/components/AuthForm.jsx`, `AuthLayout.jsx`, `Brand.jsx` | Share form validation, loading feedback, and styling across sign-in and registration. |
| `src/components/ProtectedRoute.jsx`, `AppLayout.jsx` | Redirect signed-out users and render navigation and sign-out for signed-in users. |
| `src/pages/`, `src/styles/global.css` | Render the five screens and define the responsive healthcare theme. |

To verify the flow, open `/reports` while signed out. Register a local test account, then sign in. The app should return to `/reports`. Open **Dashboard** and add a synthetic reading using a valid date, meal slot, and whole-number value from 40 to 600 mg/dL. Confirm that the history and daily progress update, then edit the reading and delete it through the confirmation dialog.

Dashboard dates use **Asia/Kolkata**. The add form's date controls the daily progress panel. An edit that moves a reading switches the panel to the saved date. Duplicate-slot and daily-limit messages come from the backend.

Open **Reports** and select a date to load the Daily, Month-to-Date, and Previous Monthly reports. The date cannot be in the future in **Asia/Kolkata**. Each card shows the period and its reading count, highest, lowest, and average. A daily slot without a value shows **Not recorded**. An empty period shows a count of zero and dashes for glucose metrics.

The **Monthly glucose trend** plots readings from the calendar month containing the selected date. Each recorded slot has its own point, and days without readings leave gaps in the line. Hover over a point to see its date, time slot, and glucose value. The chart uses the same authenticated readings API as the dashboard.

```powershell
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend test
```

Use `npm.cmd --prefix frontend run test:watch` to rerun tests interactively while editing. The frontend suite mocks its Axios requests and runs without a backend or database.
