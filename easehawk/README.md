# EaseHawk Tasks

A fast, focused task tracker for the EaseHawk team. Assign work to each other, follow progress on a board,
attach images, voice notes and videos to any ticket, and give admins a clear view of team productivity.

The interface is built on [Plane](https://plane.so)'s open-source design system, so it feels familiar:
a clean sidebar, drag-and-drop boards, keyboard shortcuts and a dark mode.

## Features

**Tasks**
- Board and list views, with drag-and-drop between **To Do**, **In Progress** and **Done**
- Priority, due dates (overdue ones are highlighted), assignee and project on every task
- Create a task from anywhere with the **New task** button or by pressing **C**
- Ticket pages that save automatically as you edit, plus comments
- Search, plus filters by assignee and project, saved in the URL so views can be shared
- **My tasks** shows just what is assigned to you

**Files and voice notes**
- Attach images, audio and video (up to 100 MB each) by clicking or dragging files in
- Record a voice note straight from the browser
- Files play inline on the ticket; only signed-in users can open them

**Projects and people**
- Group tasks into projects and see how far along each one is
- See every teammate's workload and completion rate

**Notifications**
- In-app notifications when a task is assigned to you or someone comments on yours
- Optional email notifications

**Accounts**
- Email and password sign-in
- Everyone can change their own email and password; changing a password signs out other devices

**For admins**
- **Analytics:** team and per-employee numbers for tasks assigned, completed, overdue, recent output
  and average time to complete, with a daily completion chart
- **Employees:** add people, edit their name, email and role, reset passwords, and remove or restore access.
  Removing someone keeps their history but blocks sign-in and unassigns their open tasks

## Tech stack

| Area      | Choice                                                          |
| --------- | --------------------------------------------------------------- |
| App       | Next.js (App Router, server actions), React, TypeScript         |
| UI        | Tailwind CSS and `@makeplane/propel` (Plane's component library) |
| Database  | PostgreSQL                                                      |
| Files     | S3-compatible object storage, uploaded to directly from the browser |
| Email     | Optional, via SMTP                                              |

## Getting started

**Requirements:** Node.js 22 or newer, [pnpm](https://pnpm.io), a PostgreSQL database, and an object storage bucket.

1. Install dependencies

   ```bash
   pnpm install
   ```

2. Create your settings file and fill it in (every setting is explained in the table below)

   ```bash
   cp .env.example .env.local
   ```

3. Start the app

   ```bash
   pnpm dev
   ```

   Open http://localhost:3000. On first start the app creates its tables and the default accounts.

For a faster, production-style run use `pnpm build` followed by `pnpm start`.

## Configuration

Settings live in `.env.local` (never committed). [`.env.example`](.env.example) is the template.

| Setting                                  | Required | What it does                                                          |
| ---------------------------------------- | -------- | --------------------------------------------------------------------- |
| `DATABASE_URL`                           | Yes      | PostgreSQL connection string                                          |
| `DATABASE_SSL`                           | No       | Secure connections are used automatically for remote databases; set to `false` to turn off |
| `S3_BUCKET`                              | Yes      | Bucket that stores attachments                                        |
| `S3_REGION`                              | Yes      | Region of that bucket                                                 |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Yes    | Credentials with read/write access to that bucket only                |
| `S3_ENDPOINT`                            | No       | Only for S3-compatible services that aren't Amazon S3                 |
| `APP_URL`                                | No       | Address people use to open the app; used for links in emails          |
| `SMTP_URL`, `MAIL_FROM`                  | No       | Turn on email notifications (leave `SMTP_URL` empty to skip)          |

The bucket must allow cross-origin `POST` requests from the address you serve the app on, because browsers
upload files directly to it.

## Default accounts

Created on first start. The password is the person's first name followed by `@123`.

| Role     | Email                                                            | Example password |
| -------- | ---------------------------------------------------------------- | ---------------- |
| Admin    | rajat@easehawk.com                                               | `rajat@123`      |
| Employee | harsh@, mayukh@, palak@, anish@, suraj@, soubhik@ `easehawk.com` | `harsh@123`      |

> These are easy to guess. Ask everyone to change theirs under **Account settings** right after the first sign-in.

## Who can do what

| Action                                          | Employee | Admin |
| ----------------------------------------------- | :------: | :---: |
| See all tasks, projects and people              |    ✓     |   ✓   |
| Create tasks and assign them to anyone          |    ✓     |   ✓   |
| Comment and attach files on any task            |    ✓     |   ✓   |
| Edit, move or delete a task                     | If assigned to them or created by them | ✓ |
| Remove an attachment                            | Their own | ✓ |
| Change their own email and password             |    ✓     |   ✓   |
| View analytics                                  |          |   ✓   |
| Add, edit, remove employees and reset passwords |          |   ✓   |

## Project structure

```
src/
  app/            Pages and API routes (sign-in, tasks, projects, people, analytics, admin, settings)
  components/     UI: board, ticket page, dialogs, sidebar, attachments, comments
  lib/
    db.ts         PostgreSQL connection, schema and first-run setup
    actions.ts    Server actions for tasks, comments, projects
    user-actions.ts  Account settings and admin employee management
    queries.ts    Read queries      analytics.ts  Productivity numbers
    storage.ts    Attachment storage and signed links
    auth.ts       Sessions          permissions.ts  Who may edit what
```

## Scripts

| Command          | What it does                      |
| ---------------- | --------------------------------- |
| `pnpm dev`       | Start the development server      |
| `pnpm build`     | Create a production build         |
| `pnpm start`     | Run the production build          |
| `pnpm typecheck` | Check the code with TypeScript    |
