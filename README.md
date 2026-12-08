# Gatepass

An event registration platform. Organizations sign up, create events, build a landing page without writing code, choose what to ask registrants, set ticket categories with seat limits, and share one public link. Registrations close themselves when seats run out or the closing date passes.

Built for the Addon Shareware fresher take-home (Event Management & Registration Platform).

## Test accounts

Run `npm run setup` first (see below).

| Role | Email | Password |
|---|---|---|
| Organization | `demo@gatepass.dev` | `demo1234` |
| Platform admin | `admin@gatepass.local` | `admin1234` (at `/admin/login`) |

The seed creates one live event with a full page and 46 registrations (`/event/amravati-dev-summit-2027`), one past closed event and one draft.

## Stack and why

| Part | Choice | Why |
|---|---|---|
| App | Next.js 15 (App Router) + TypeScript | One codebase for pages, server actions and the CSV route. Server components let every page check ownership on the server before rendering anything. |
| Database | PostgreSQL 16 + Prisma | The data is relational: organizations own events, and events own fields, tickets and registrations. Seat limits need transactions with row locks, which Postgres does well. Prisma gives typed queries and migrations. |
| Auth | bcrypt + signed JWT in an httpOnly cookie (`jose`) | Small and easy to explain. The cookie only carries the org id; every request reloads the org, so a deactivated org loses access immediately. |
| Validation | zod on the server, one shared validator for registrations | The same `validateAnswers` function runs in the browser (instant errors) and in the server action (the check that counts). |
| Email | Nodemailer over SMTP | Works with Gmail, Mailtrap or Resend SMTP. Without SMTP settings, emails print to the server log so the app runs with zero setup. |
| Files | Images stored in Postgres (`Upload` table), served from `/files/[id]` with long cache headers | Keeps the app stateless, so it deploys to Vercel (no disk) with only a database. The real file signature is checked, not just the browser's type. For heavy traffic this moves to S3/Cloudinary; uploads go through one function (`src/lib/upload.ts`). |
| Styling | Tailwind with custom tokens | See [DESIGN.md](DESIGN.md). |
| Tests | Vitest | Validation, seat availability and page-config safety rules. |

## Run it locally

Needs Node 20+ and Docker (for Postgres).

```bash
cp .env.example .env          # then put a long random string in SESSION_SECRET
docker compose up -d          # Postgres on localhost:55433
npm install
npm run setup                 # applies migrations and loads demo data
npm run dev                   # http://localhost:3000
npm test                      # unit tests
```

Already have Postgres? Point `DATABASE_URL` at it and skip Docker.

To send real emails, fill in the `SMTP_*` values in `.env`. Otherwise the confirmation email text is printed in the terminal running `npm run dev`.

## What is built

**Core (modules 1-9), all done**

1. **Organization auth**: sign-up with name, email, phone, password, logo and description; login and logout. An org can only ever load its own events: every dashboard query goes through `requireOwnedEvent()` (`src/lib/auth.ts`), which filters by `orgId` on the server and returns 404 for anything else.
2. **Dashboard**: events created, live events, total registrations, upcoming and past lists, recent registrations, and a create button.
3. **Event creation**: a 4-step flow (basics, when and where, organizer, media) with banner, logo and promo video link. Online or in person.
4. **Landing page builder**: two layouts (Poster, Program), accent colour, background (paper, white, night) and heading type (condensed, serif, mono). Edit the headline, tagline and highlights. Add, remove, hide and reorder sections: About, Schedule, Speakers, Sponsors, Venue, Images, FAQs, Contact. Reorder with arrows or drag and drop. Upload images for speakers, sponsors and the gallery. A live preview updates as you type, and there is a full-page preview before publishing.
5. **Form builder**: short text, long text, email, phone, number, dropdown, single choice, checkboxes and date. Required or optional, custom options, min/max length and min/max value. Common questions (college, branch, year, company, designation, age, gender, address) are one click. Name and email are built in and cannot be deleted, because search and the confirmation email depend on them.
6. **Tickets and capacity**: multiple categories with their own seat counts, an optional event-wide limit, and registration open/close times. Seats left show on the public page. Registrations stop automatically when seats or time run out.
7. **Publishing**: readable unique URLs (`/event/techfest-2027`, with `-2` and so on for clashes; editable). Publish, unpublish, close registrations, cancel.
8. **Registration**: every answer is saved with its field label, so records survive later form edits. Each registration gets a readable unique code (like `AMRA-7KQ2MX`), a confirmation page, a confirmation email, and a QR ticket that can be printed to PDF or saved as an image.
9. **Event dashboard**: total registrations, per-category counts and seats left. Search by name, email, phone or code; filter by ticket and date; view every answer; export the filtered list to CSV. Edit details, page, form and tickets; delete with a typed confirmation.

**Bonus**

- Admin panel (`/admin`): all organizations and events, platform totals, activate/deactivate organizations, take down events.
- QR code tickets.
- Drag-and-drop section ordering.
- Two layouts, three backgrounds and three heading styles.
- Registrations-per-day chart.
- Custom validation rules (min/max length, number range).
- Multiple event images (gallery section) and a promo video link.
- Unit tests.

**Not built**

- File-upload field type on the registration form.
- Real email delivery is off until SMTP credentials are added.

## How the important parts work

**No overselling.** Registration runs in one database transaction (`src/app/actions/register.ts`). It locks the event row, then the ticket row, with `SELECT ... FOR UPDATE`, recounts registrations, checks availability, and only then inserts. Two people taking the last seat at the same moment are handled one after the other; the second sees "just sold out". The lock order is always event, then ticket, so two registrations cannot deadlock.

**One registration per email per event.** This is a unique index on `(eventId, email)`, so it holds even under concurrent requests, not only because the code checks first.

**Server-side access control.** The middleware only bounces logged-out users. The real check is in every page and action: `requireOwnedEvent(id)` loads the event with `where: { id, orgId }`. Changing an id in the URL gives a 404. The CSV route does the same check itself.

**The landing page is one JSON document.** `Event.page` holds the layout, theme and an ordered list of typed sections, validated by a zod schema (`src/lib/page.ts`). New section types need no migration. The same `EventPage` component renders the public page, the preview and the builder's live preview, so they cannot drift apart. Links and image URLs must be `https://` or our own `/files/`, which blocks `javascript:` links (stored XSS).

**Form edits never break old registrations.** Answers are stored as `[{ fieldId, label, type, value }]`. Deleting or renaming a field later does not touch what people already submitted; removed fields still appear in their record and in the CSV as "(removed field)".

**CSV export** prefixes cells that start with `=`, `+`, `-` or `@` so a registrant cannot plant a spreadsheet formula, and adds a UTF-8 BOM so Excel shows names in Indian languages correctly.

## Deploying (Vercel + Neon)

1. Create a free Postgres database on [Neon](https://neon.tech) and copy its connection string.
2. Import this repo on [Vercel](https://vercel.com/new). Add env vars: `DATABASE_URL` (Neon string), `SESSION_SECRET` (long random string), `APP_URL` (your Vercel URL), `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, and optionally `SMTP_*`.
3. Deploy. The build runs `prisma migrate deploy`, so tables are created automatically.
4. Load demo data once from your machine: `DATABASE_URL=<neon string> npm run db:seed`.

## Database schema

```mermaid
erDiagram
  Organization ||--o{ Event : owns
  Event ||--o{ FormField : asks
  Event ||--o{ TicketCategory : sells
  Event ||--o{ Registration : receives
  TicketCategory ||--o{ Registration : "booked as"

  Organization {
    string id PK
    string email UK
    string name
    string phone
    string passwordHash
    string logoUrl
    bool isActive
  }
  Event {
    string id PK
    string orgId FK
    string slug UK
    string name
    date date
    string startTime
    string endTime
    enum mode
    enum status
    bool takenDown
    int maxCapacity
    datetime regOpensAt
    datetime regClosesAt
    json page
  }
  FormField {
    string id PK
    string eventId FK
    string label
    enum type
    bool required
    string_array options
    int position
    string systemKey
  }
  TicketCategory {
    string id PK
    string eventId FK
    string name
    int quantity
    int position
  }
  Registration {
    string id PK
    string code UK
    string eventId FK
    string ticketId FK
    string name
    string email
    string phone
    json answers
    datetime createdAt
  }
```

Indexes: `Registration(eventId, email)` unique, `Registration(eventId, createdAt)` for the participant list and chart, `Event(orgId)` for the dashboard. Full schema: `prisma/schema.prisma`.

## Assumptions

- Times are entered and shown in IST. Event dates are calendar dates; registration open/close are exact instants.
- One registration per email per event. Someone registering a friend uses the friend's email.
- "Seats left" on the public page is the lower of the category's seats and the event-wide limit.
- A ticket category with registrations cannot be deleted or reduced below its count; lower the event limit or close registrations instead.
- Drafts are never public. The organizer sees them through `/preview/<id>`.
- For online events, the meeting link goes only in the confirmation email, not on the public page.
- The platform admin is one account set by environment variables, so no sign-up can become an admin.

## Known issues

- Images are kept in Postgres, which is fine at this scale but wasteful for large media; S3/Cloudinary would be next.
- No email verification for organizations, and no password reset.
- The builder's live preview is a scaled desktop render; use "Full page" to check mobile.

## Project layout

```
prisma/              schema, migrations, seed
src/app/(auth)       signup, login
src/app/dashboard    org dashboard, event workspace (overview, landing, form, tickets, details, export)
src/app/event/[slug] public page, ticket/confirmation page
src/app/preview      organizer-only preview
src/app/admin        platform admin
src/app/actions      server actions (auth, events, register, admin)
src/components       EventPage renderer, form/field inputs, UI primitives
src/lib              auth, session, validation, availability, page schema, uploads, mail
tests/               vitest unit tests
```
