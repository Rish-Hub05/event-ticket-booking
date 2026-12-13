# Stubs: Event Ticket Booking System

A full-stack ticket booking app built test-first for the Incubyte TDD kata. Users sign up, browse and search upcoming events, book tickets and cancel bookings. Admins manage the event catalogue and seat inventory.

**Stack:** MongoDB · Express 5 · React 19 · Node.js, all in TypeScript, with Tailwind CSS 4, Vite, Jest + Supertest, and Vitest + Testing Library.

![Events dashboard](docs/screenshots/desktop-events.png)

---

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Business rules and where they live](#business-rules-and-where-they-live)
- [API reference](#api-reference)
- [Run it locally](#run-it-locally)
- [Testing](#testing)
- [Deployment](#deployment)
- [Screenshots](#screenshots)
- [My AI Usage](#my-ai-usage)

## Features

**For everyone (signed in)**
- Register and sign in with JWT-based authentication.
- A dashboard of upcoming events, soonest first, each shown as a ticket stub with a date, price and seats left.
- Search by name, plus filters for venue, category, date range and price range.
- A **Book** button with a quantity picker and a live total. The button is disabled when an event is sold out or has started.
- **My bookings**, with the price paid, the booking time and a **Cancel booking** button wherever cancellation is still allowed.

**For admins**
- Create, edit and delete events, and add seats, from the **Manage events** console.
- Clear errors for invalid input or duplicate event codes.

**Quality**
- Responsive down to small phones, visible keyboard focus, native `<dialog>` modals, `aria-live` toasts, and reduced motion respected.

## Architecture

```
event-ticket-booking/
├── backend/                     Express + MongoDB API (TypeScript)
│   ├── src/
│   │   ├── domain/              Pure domain: models, errors, ports (interfaces), zod validation
│   │   ├── services/            Use cases: AuthService, EventService, BookingService
│   │   ├── infrastructure/
│   │   │   ├── mongo/           Mongoose models + repository adapters + seeding
│   │   │   └── security/        bcrypt hasher, JWT token service
│   │   ├── http/                Routes, auth/admin middleware, JSON error handler
│   │   ├── container.ts         Composition root (wires services to adapters)
│   │   ├── app.ts               Express app factory (no side effects, easy to test)
│   │   ├── bootstrap.ts         Connects to MongoDB, seeds, builds the app
│   │   ├── server.ts            Long-running server (local, Render)
│   │   └── serverless.ts        Vercel function entry (cached app + connection)
│   └── tests/
│       ├── unit/                Service specs + repository contract on in-memory fakes
│       ├── api/                 HTTP specs through Supertest
│       ├── contracts/           One repository contract shared by fakes and MongoDB
│       ├── integration/         Contract + seeding against real MongoDB (mongodb-memory-server)
│       └── fakes/, helpers/, support/
├── frontend/                    React SPA (Vite + Tailwind)
│   └── src/{api,auth,components,pages,lib}
├── docs/                        Screenshots and TEST_REPORT.md
├── prompts/                     AI chat history (see My AI Usage)
├── api/index.js                 Vercel function → backend/dist/serverless.js
├── vercel.json                  Vercel build and routing
└── render.yaml                  Render deployment (alternative)
```

**Design choices**
- **Ports and adapters (dependency inversion).** Services depend on repository interfaces, not on Mongoose. Tests use in-memory fakes, and production uses MongoDB. A shared **repository contract test** runs against both, so the fakes can't drift from real behaviour.
- **Validation lives in the services.** zod schemas run on every use case, so the rules hold whatever calls the service: HTTP, a script or a test.
- **Concurrency safety.** Seats are reserved with one conditional `findOneAndUpdate` (`seatsAvailable >= n` and the event hasn't started, then `$inc: -n`), so two requests can never oversell. Cancellation is an atomic `confirmed → cancelled` transition, so a booking can't be cancelled twice, even by simultaneous requests. If storing a booking fails after seats were reserved, the seats are given back.
- **Injected clock.** Time-based rules ("has the event started?") take a clock, so tests are deterministic.
- **Single deployable.** In production, Express also serves the built React app, so one service hosts everything.

## Business rules and where they live

| Rule | Implementation | Tests |
| --- | --- | --- |
| Unique event code (case-insensitive, trimmed) on create and update | `EventService.assertCodeAvailable` + unique index | `eventService.test.ts`, `events.api.test.ts`, integration |
| Tickets: a whole number ≥ 1 and ≤ seats available; invalid requests leave seats unchanged | `bookTicketsSchema`, `BookingService.assertBookable`, atomic `reserveSeats` | `bookingService.test.ts`, `bookings.api.test.ts` |
| Events that have started can't be booked | `hasEventStarted` + the `dateTime > now` reservation guard | both of the above |
| Booking record: user, event, tickets, total (price at booking × tickets), booked at, status | `BookingService.book` (also snapshots the event name, venue and date) | `bookingService.test.ts` |
| Only the owner can cancel, only before the event starts, never twice; seats are returned | `BookingService.cancel` + atomic `markCancelled` | `bookingService.test.ts`, `bookings.api.test.ts` |
| Admin-only management | `requireAdmin` middleware; public sign-up always creates `user` | `events.api.test.ts`, `authService.test.ts` |

Other decisions:
- `GET /api/events` returns upcoming events. Search covers all events, so you can still look up a past one. Its Book button is disabled in the UI and rejected by the API.
- Admins are created with a seed script or environment variables, never through public sign-up.
- Deleting an event keeps people's existing bookings in their history, thanks to the snapshot. Those bookings can no longer be cancelled, and the API returns `409 EVENT_UNAVAILABLE`.

## API reference

All endpoints except register, login and health need `Authorization: Bearer <token>`. Errors always look like `{ "error": { "code": "...", "message": "...", "details"?: [...] } }`.

| Method | Path | Who | Notes |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | `{ name, email, password }` → `201 { token, user }` |
| POST | `/api/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/events` | user | Upcoming events, soonest first |
| GET | `/api/events/search` | user | `?name=&venue=&category=&from=&to=&minPrice=&maxPrice=` |
| GET | `/api/events/:id` | user | One event |
| POST | `/api/events` | admin | `{ code, name, venue, category, dateTime, ticketPrice, seatsAvailable, description? }` |
| PUT | `/api/events/:id` | admin | Any subset of the fields above |
| DELETE | `/api/events/:id` | admin | `204` |
| POST | `/api/events/:id/add-seats` | admin | `{ "seats": 50 }` |
| POST | `/api/events/:id/book` | user | `{ "tickets": 2 }` → `201 { booking }` |
| GET | `/api/bookings/me` | user | The caller's bookings, newest first |
| POST | `/api/bookings/:id/cancel` | owner | → `{ booking }` with `status: "cancelled"` |
| GET | `/api/health` | public | `{ "status": "ok" }` |

Categories: `concert`, `conference`, `sports`, `theatre`, `comedy`, `festival`.

Status codes: `400` validation, `401` not signed in, `403` not allowed, `404` not found, `409` business-rule conflict (`EVENT_CODE_TAKEN`, `EMAIL_TAKEN`, `NOT_ENOUGH_SEATS`, `SOLD_OUT`, `EVENT_STARTED`, `ALREADY_CANCELLED`, `EVENT_UNAVAILABLE`).

## Run it locally

**Prerequisites:** Node.js 20+ (22 recommended), plus MongoDB 6+. For MongoDB, either run it locally (`mongod`, or `docker run -d -p 27017:27017 mongo:7`) or use a free MongoDB Atlas cluster.

```bash
git clone https://github.com/Rish-Hub05/event-ticket-booking.git
cd event-ticket-booking
npm run install:all                 # installs backend and frontend dependencies

cp backend/.env.example backend/.env
# edit backend/.env: set MONGODB_URI and a long random JWT_SECRET

npm run seed:sample --prefix backend   # creates the admin (admin@example.com / Admin@123) and demo events
```

Start the two dev servers in separate terminals:

```bash
npm run dev --prefix backend     # API on http://localhost:4000
npm run dev --prefix frontend    # App on http://localhost:5173 (proxies /api to :4000)
```

Open http://localhost:5173, register a user, or sign in as the admin.

**Production-style run (single server):**

```bash
npm run build      # builds React into frontend/dist and the API into backend/dist
npm start          # Express serves the API and the React app on http://localhost:4000
```

### Environment variables (`backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | yes | MongoDB connection string |
| `JWT_SECRET` | yes | Secret for signing tokens |
| `JWT_EXPIRES_IN` | no | Token lifetime, default `1d` |
| `PORT` | no | Default `4000` |
| `CLIENT_ORIGIN` | no | CORS origin if the frontend is hosted elsewhere |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | no | Used by `npm run seed`. If email and password are set, the server also ensures this admin exists on start-up |
| `SEED_SAMPLE_EVENTS` | no | `true` inserts demo events on start-up (idempotent) |

## Testing

```bash
npm test                     # backend (Jest) + frontend (Vitest)
npm run test:coverage --prefix backend
npm run test:integration     # repository contract against real MongoDB via mongodb-memory-server
npm run test:report          # regenerates docs/TEST_REPORT.md (add -- --integration to include MongoDB)
```

- **154 tests passing**: 124 backend tests at 99.6% line coverage, and 30 frontend tests. The full list is in **[docs/TEST_REPORT.md](docs/TEST_REPORT.md)**.
- The MongoDB integration suite downloads a `mongod` binary on first run, so it needs internet access. GitHub Actions runs it on every push (`.github/workflows/ci.yml`).
- **TDD workflow:** the commit history follows red → green → refactor. Specs are committed first and marked `(red)`, implementations follow as `(green)`, and behaviour-preserving changes are marked `refactor:`. Try `git log --oneline`.

## Deployment

### Vercel (used for the live demo)

`vercel.json` serves the React build as static files and runs the Express API as one serverless function (`api/index.js` → `backend/src/serverless.ts`). The function reuses its MongoDB connection between requests.

1. **MongoDB Atlas:** create a free cluster and a database user. Under Network Access, allow `0.0.0.0/0`, because Vercel has no fixed IP. Copy the connection string and add a database name, for example `mongodb+srv://USER:PASS@cluster0.xxxx.mongodb.net/event-ticket-booking?retryWrites=true&w=majority`.
2. **Vercel:** choose Add New → Project and import this repository. Keep the root directory as the repo root; the build settings come from `vercel.json`.
3. **Environment variables:** set `MONGODB_URI`, `JWT_SECRET` (a long random string), `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `SEED_SAMPLE_EVENTS=true`.
4. Deploy. The first request creates the admin account and the demo events.

### Render (alternative)

`render.yaml` runs the same app as one long-running Node service: New → Blueprint, then set `MONGODB_URI`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

Live app: https://event-ticket-booking-iota-dusky.vercel.app/

## Screenshots

| | |
| --- | --- |
| ![Sign in](docs/screenshots/desktop-login.png) | ![Search and filters](docs/screenshots/desktop-search.png) |
| Sign in | Search and filters |
| ![Booking dialog](docs/screenshots/desktop-book.png) | ![My bookings](docs/screenshots/desktop-bookings.png) |
| Booking tickets | My bookings, with a cancelled booking |
| ![Admin console](docs/screenshots/desktop-admin.png) | ![New event form](docs/screenshots/desktop-admin-form.png) |
| Admin: manage events | Admin: new event |

Mobile:

<p>
  <img src="docs/screenshots/mobile-events.png" width="240" alt="Events on mobile" />
  <img src="docs/screenshots/mobile-book.png" width="240" alt="Booking on mobile" />
  <img src="docs/screenshots/mobile-bookings.png" width="240" alt="My bookings on mobile" />
</p>

The screenshots were captured with Playwright against the real app and React build. They ran through `backend/tests/support/demoServer.ts`, which wires the app to the in-memory repositories with sample data, so no database was needed for the capture.

## My AI Usage

**Tool used:** Claude (Anthropic), in the Claude app. It worked agentically: it ran commands, wrote files and made commits in a cloud workspace. My full, unedited conversation is linked from [`prompts/`](prompts/).

**How I used it**
- My laptop was not working, so I ran the whole assessment from my phone through Claude. I gave it the kata PDF, chose the stack (MERN with TypeScript), decided to submit through GitHub with a live deployment, and gave the Git author details.
- Claude planned the architecture, then wrote the tests and the implementation in red → green → refactor steps. It ran the suites after each step and committed. Every commit has a `Co-authored-by: Claude` trailer, and each message body says what Claude did.
- Claude also designed the UI (the ticket-stub visual idea, palette and type), took Playwright screenshots of the running app, and fixed the layout problems they showed. It also wrote the CI workflow, the Render blueprint, the test-report generator and this README.
- The specs caught real bugs during development. One example: a synchronous throw in search turned into an uncaught error instead of a rejected promise, and it was fixed in the green step.

**Reflection**
- AI let me deliver a complete, tested full-stack app under unusual constraints (no laptop, phone only). Writing the specs first kept the AI-generated code honest: every business rule in the brief has a failing test that was made to pass, and the repository contract keeps the test fakes aligned with MongoDB.
- AI writing most of the code means I have to understand it well enough to defend it. Before the interview I plan to walk through the service layer, the atomic seat reservation and the test suite line by line.
- _(Add your own thoughts here: what you would do differently and what you learned.)_
