# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Content editors managing articles day to day (drafting, publishing, editing, trashing, and previewing published posts) and technical reviewers evaluating the full-stack Sharing Vision Post Article implementation.

## Product Purpose

Provide a clean, reliable full-stack article management dashboard and paginated blog preview backed by a Go REST API and MySQL database. Success means every CRUD flow, status transition, validation rule, and preview page works predictably and reads like a real, thoughtfully engineered web application.

## Positioning

A focused, zero-bloat article manager built directly against an explicit REST contract (Go standard-library `net/http`, MySQL, React + Vite + TypeScript) without unnecessary CMS chrome or heavy dependencies.

## Operating Context

- Desktop-first web application that also adapts cleanly to mobile viewports.
- Used in standard office/daylight or evening browser sessions to scan article lists, write/edit long-form text with live character minimums, move items between Published/Drafts/Trashed, and inspect how published entries appear to readers.
- Routes: `/` (All Posts), `/new` (Add New), `/edit/:id` (Edit Article), `/preview` (Preview).

## Capabilities and Constraints

- **All Posts (`/`):** Tabs for Published, Drafts, and Trashed with inline counts. Table columns: Title, Category, Action (edit icon + trash icon). Clicking trash on Published/Drafts sets status to `thrash` with an inline Undo option; clicking trash on Trashed opens a confirmation dialog before permanent `DELETE /article/<id>`.
- **Add New (`/new`) & Edit Article (`/edit/:id`):** Editable Title (required, 20–200 chars trimmed), Category (required, 3–100 chars trimmed), Content (required, min 200 chars trimmed), live minimum-length indicators, and Publish / Draft action buttons.
- **Preview (`/preview`):** Paginated blog view displaying only articles with status `publish`, 3 articles per page.
- **API contract:** `POST /article/`, `GET /article/<limit>/<offset>`, `GET /article/<id>`, `PUT`/`PATCH`/`POST /article/<id>`, `DELETE /article/<id>`. Backend status value `thrash` must remain spelled `thrash`.
- **No fabricated data/claims:** Only render real API data from the backend (plus existing sample seed records when loaded). No invented analytics, authors, avatars, thumbnails, or comments.
- **Clean code:** Remove code comments across the repository (except required compiler/type directives) and remove temporary Impeccable artifacts at the end of the session.

## Brand Commitments

- **Name:** Post Article (neutral, replacing the previous "Folio — Article Desk" name).
- **Language:** English UI copy and labels matching the README specification.
- **No third-party visual assets:** Keep everything lightweight and self-contained; standard web fonts or crisp local/system typography and minimal semantic SVG icons.

## Evidence on Hand

- Sample seed records in `database/seed.sql` (7 articles: 4 publish, 2 draft, 1 thrash) across categories Engineering, Design, Database, Workflow, Operations.
- Backend API endpoints and Go unit tests in `backend/`.
- No real images, user accounts, author profiles, or rich-text/markdown rendering.

## Product Principles

1. **Task clarity first:** Every screen immediately exposes its primary action and state without decorative clutter.
2. **Faithful to the contract:** Preserve exact tab names, table columns, validation thresholds, and `thrash` status semantics.
3. **Calm writing and reading:** Give headlines, form fields, and published article bodies generous measure and scannable hierarchy.
4. **Honest states:** Surface loading, empty, validation, API error, and undo/delete states clearly without inventing fake content.
