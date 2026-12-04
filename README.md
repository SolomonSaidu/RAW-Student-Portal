# RAW Student Portal API:

A secure, well-structured student portal REST API built with **Express.js, TypeScript, PostgreSQL, and Prisma**. It handles student registration and authentication, course management, and course registration, with role-based access control and a consistent validation, error-handling, and logging foundation.

It is also designed as a backend performance case study: build a correct API first, measure its behavior, then optimize the database, application, security, and reliability based on evidence.

---

## Table of Contents:

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [API Overview](#api-overview)
- [Data Model](#data-model)
- [Testing](#testing)
- [Security](#security)
- [Roadmap](#roadmap)
- [Documentation](#documentation)

---

## Features:

- Student self-registration with server-generated, collision-safe matriculation numbers.
- Email normalization and secure password hashing with bcrypt.
- JWT authentication with issuer, audience, expiry, and role claims.
- Role-based access control for `STUDENT` and `ADMIN` routes.
- Admin account provisioning through a seed script.
- Course management: create, list, update, activate, and deactivate.
- Batch course registration that is transactional and all-or-nothing.
- Duplicate registration prevention enforced by a database unique constraint.
- Pagination on list endpoints with bounded page size.
- Request validation with Zod.
- Centralized error handling with consistent response shapes.
- Structured logging with Pino, with secrets redacted.
- Security middleware: Helmet, CORS, rate limiting, and request body size limits.
- Health (liveness) and readiness (database) endpoints.
- Unit and integration test suites with Vitest and Supertest.

---

## Tech Stack:

| Area | Technology |
| ---- | ---------- |
| Runtime | Node.js |
| Language | TypeScript (strict) |
| Framework | Express.js 5 |
| Database | PostgreSQL |
| ORM | Prisma 7 |
| DB driver | `pg` with `@prisma/adapter-pg` |
| Validation | Zod |
| Authentication | JWT (`jsonwebtoken`) |
| Password hashing | bcryptjs |
| Logging | Pino and pino-http |
| Security | Helmet, CORS, custom rate limiter |
| Testing | Vitest and Supertest |
| Load testing | Autocannon (planned for Phase 6) |

---

## Architecture:

The code is organized into small modules with clear responsibilities:

```
Request
  -> Route            (maps HTTP method + path to middleware and controller)
  -> Middleware       (authentication, authorization, validation, rate limiting)
  -> Controller       (handles HTTP request/response only)
  -> Service          (business rules and database operations)
  -> Prisma Client    (database access)
```

Cross-cutting concerns (error handling, logging, security) are applied centrally in the app.

---

## Project Structure:

```text
src/
├── app.ts                     # createApp(): Express app, middleware, routes
├── server.ts                  # Start server, connect DB, graceful shutdown
├── config/
│   └── env.ts                 # Validated environment configuration
├── lib/
│   ├── prisma.ts              # Prisma client with pg adapter
│   ├── logger.ts              # Pino logger with redaction
│   └── jwt.ts                 # Sign/verify JWT helpers
├── middleware/
│   ├── authenticate.ts        # Verify bearer token, attach req.user
│   ├── authorize.ts           # Role-based access control
│   ├── validate.ts            # Zod request validation
│   ├── rate-limit.ts          # In-memory rate limiter
│   └── error-handler.ts       # 404 + centralized error handling
├── modules/
│   ├── auth/                  # Student register/login, admin login
│   ├── students/              # Profiles, admin student listing
│   ├── courses/               # Admin course management, public listing
│   └── registrations/         # Student course registration
├── types/
│   └── express.d.ts           # Express Request augmentation
└── utils/
    ├── errors.ts              # Typed HTTP error classes
    ├── async-handler.ts       # Async controller wrapper
    └── pagination.ts          # Pagination schema and helpers
prisma/
├── schema.prisma
├── seed.ts                    # Initial admin seeding
└── migrations/
tests/
├── unit/
└── integration/
```

---

## Prerequisites:

- **Node.js 20+**
- **PostgreSQL 14+** running locally or remotely
- **npm**

---

## Quick Start:

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/SolomonSaidu/RAW-Student-Portal.git
   cd RAW-Student-Portal
   npm install
   ```

2. Create a `.env` file in the project root (see [Environment Variables](#environment-variables)).

3. Generate the Prisma client and apply migrations:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

4. Seed the initial admin account:

   ```bash
   npm run db:seed
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

6. Open the API at `http://localhost:3001/api/v1`. Check `GET /api/v1/health`.

---

## Environment Variables

| Variable | Required | Default | Description |
| -------- | -------- | ------- | ----------- |
| `DATABASE_URL` | Yes | - | PostgreSQL connection string |
| `JWT_SECRET` | Yes | - | JWT signing secret (minimum 16 characters) |
| `PORT` | No | `3001` | HTTP port |
| `NODE_ENV` | No | `development` | `development`, `test`, or `production` |
| `LOG_LEVEL` | No | `info` | Pino log level |
| `JWT_EXPIRES_IN` | No | `1h` | Token lifetime |
| `JWT_ISSUER` | No | `raw-student-portal` | Expected token issuer |
| `JWT_AUDIENCE` | No | `raw-student-portal-client` | Expected token audience |
| `CORS_ORIGIN` | No | `*` | Allowed origin(s), comma-separated |
| `MATRIC_PREFIX` | No | `CHM` | Prefix for generated matric numbers |
| `ADMIN_NAME` | Seed only | - | Initial admin login name |
| `ADMIN_PASSWORD` | Seed only | - | Initial admin password |
| `TEST_DATABASE_URL` | Tests only | - | Dedicated database for integration tests |

Example `.env`:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/raw_student_portal
JWT_SECRET=replace-with-a-strong-secret-at-least-16-chars
JWT_EXPIRES_IN=1h
CORS_ORIGIN=*
MATRIC_PREFIX=CHM
ADMIN_NAME=Admin
ADMIN_PASSWORD=admin-dev-password-123
```

> `.env` is gitignored. Never commit real secrets.

---

## Available Scripts:

| Command | Description |
| ------- | ----------- |
| `npm run dev` | Start the server in watch mode |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled build |
| `npm run typecheck` | Type-check without emitting |
| `npm test` | Run all tests (integration skipped without a test DB) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:unit` | Run unit tests only |
| `npm run test:integration` | Run integration tests (requires `TEST_DATABASE_URL`) |
| `npm run db:generate` | Generate the Prisma client |
| `npm run db:migrate` | Apply database migrations |
| `npm run db:seed` | Create/update the initial admin account |

---

## API Overview:

Base path: `/api/v1`

| Method | Endpoint | Access | Description |
| ------ | -------- | ------ | ----------- |
| GET | `/health` | Public | Liveness check |
| GET | `/ready` | Public | Database readiness check |
| POST | `/students/register` | Public | Register a student |
| POST | `/students/login` | Public | Student login |
| POST | `/admin/login` | Public | Admin login |
| GET | `/courses` | Public | List active courses |
| GET | `/students/me` | Student | Get own profile |
| GET | `/students/me/courses` | Student | List own registered courses |
| POST | `/students/me/courses` | Student | Register for courses |
| DELETE | `/students/me/courses/:courseId` | Student | Withdraw from a course |
| GET | `/admin/students` | Admin | List students |
| GET | `/admin/students/:id` | Admin | Get a student by id |
| POST | `/admin/courses` | Admin | Create a course |
| GET | `/admin/courses` | Admin | List all courses |
| PATCH | `/admin/courses/:id` | Admin | Update course details |
| PATCH | `/admin/courses/:id/status` | Admin | Activate/deactivate a course |

List endpoints support `?page=1&limit=20` (limit max 100).

For request/response bodies and curl examples, see **[doc.md](./doc.md)**.

---

## Data Model:

- **Student** - unique email and matric number, hashed password, role, timestamps.
- **Admin** - unique name, hashed password, role, timestamps.
- **Course** - unique course code, name, active/elective flags, timestamps.
- **CourseRegistration** - links students to courses.

Key constraints:

- Unique `Student.email`, `Student.matricNumber`, `Admin.name`, `Course.courseCode`.
- Composite unique `CourseRegistration(studentId, courseId)` prevents duplicates.
- Index on `CourseRegistration.courseId`.
- Foreign keys preserve referential integrity.

---

## Testing:

```bash
npm run test:unit
```

Integration tests run against a real database. Create a dedicated test database and set `TEST_DATABASE_URL`:

```bash
# example (Git Bash / bash)
TEST_DATABASE_URL=postgresql://postgres:password@localhost:5432/raw_student_portal_test npm run test:integration
```

```powershell
# PowerShell
$env:TEST_DATABASE_URL="postgresql://postgres:password@localhost:5432/raw_student_portal_test"
npm run test:integration
```

> Never point `TEST_DATABASE_URL` at your development database. Integration tests clear tables between runs.

Test coverage includes:

- Registration, email normalization, duplicate emails, and mass-assignment protection.
- Login success and generic failure responses.
- Missing/invalid tokens and role-based denial.
- Course creation, duplicate codes, and active-only public listing.
- Registration for active/inactive/unknown courses, duplicates, and batch rollback.
- Pagination and input validation.

---

## Security:

- Passwords are hashed with bcrypt and never returned by the API.
- JWTs include issuer, audience, expiry, and role claims, and are verified on each request.
- Authorization is enforced per role; identity is always derived from the token, never from client input.
- Zod validates request bodies and parameters; unknown fields are stripped.
- Centralized error handling avoids leaking stack traces or database internals.
- Pino redacts authorization headers and sensitive fields.
- Helmet, CORS, rate limiting, and body size limits are applied globally.
- Login and registration endpoints have stricter rate limits.

---

## Roadmap:

- [x] Phase 1 - Database design and setup
- [x] Phase 2 - API implementation
- [x] Phase 3 - Application structure and engineering practices
- [x] Phase 4 - Testing and functional verification
- [ ] Phase 5 - Docker and reproducible development environment
- [ ] Phase 6 - Performance case study (baseline, database/API optimization, security, reliability, final report)

See **[project_plan.md](./project_plan.md)** for the full plan.

---

## Documentation:

- **[doc.md](./doc.md)** - step-by-step guide to run and test every endpoint.
- **[project_plan.md](./project_plan.md)** - full project plan and phases.
