# Sweety development plan

## Assignment scope

Build a JavaScript blood glucose tracker for the Kenpath junior developer assignment. Use React with Vite and Axios for the frontend, Node.js with Express for the API, PostgreSQL 18 for storage, bcrypt for password hashing, JWT for authentication, and Jest with Supertest for API tests.

The features below are a proposed baseline based on the project brief. Confirm required reading fields, units, filters, and submission instructions against Kenpath's assignment sheet before implementing them.

| Phase | Work | Done when |
| --- | --- | --- |
| Setup | Check the folder structure, installed dependencies, Git status, ignore rules, and documentation. | Both packages can be inspected locally and Git ignores private environment files and generated output. |
| 1. Backend foundation | Create the Express app and PostgreSQL pool, add a database-backed health endpoint, and provide repeatable SQL for users and glucose readings. | The API reports database health and the schema initializer can be rerun. |
| 2. Authentication | Add registration and login. Hash passwords with bcrypt, issue expiring JWTs, and validate tokens on protected routes. | A registered user can sign in, and a protected route rejects invalid or expired tokens. |
| 3. Glucose reading API | Add endpoints to create, list, edit, and delete readings. Validate the glucose value, reading date, and allowed time slot. Use parameterized queries scoped to the signed-in user. | Users can manage their own readings and cannot access another user's data. |
| 4. Glucose report APIs | Generate daily, month-to-date, and previous-month reports with PostgreSQL aggregates scoped to the signed-in user. | Report ranges, calculations, and empty responses match the assignment. |
| 5. Automated backend testing | Run Jest and Supertest against a dedicated PostgreSQL database. Cover authentication, readings, reports, input validation, and ownership. | The full test and coverage runs pass with test fixtures isolated from development data. |
| 6. React foundation | Build registration, login, protected navigation, and the shared Axios client. | A user can sign in and navigate between protected pages. |
| 7. Patient dashboard | Connect the reading form, daily progress, and history to the authenticated API. | A user can add, edit, and delete readings and see the updated progress. |
| 8. Reports frontend | Connect a shared date picker and report cards to the three report endpoints. | The browser shows accurate summaries, individual daily slots, and clear loading, error, and empty states. |
| Submission | Update the setup and test instructions as needed. Review Kenpath's hand-in instructions. | A reviewer can set up, run, and test the project from a clean checkout. |
