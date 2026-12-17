# Post Article — Full-Stack App

Full-stack implementation of the **Post Article** technical test (Sharing Vision 2023):

- **Database:** MySQL (`article` database, `posts` table) with both manual SQL and Go migrations (`golang-migrate`).
- **Backend:** Go REST microservice using standard-library `net/http` routing, explicit JSON validation, and `go-sql-driver/mysql`.
- **Frontend:** React + Vite + TypeScript editorial dashboard (**All Posts**, **Add New**, **Edit Article**, and paginated **Preview**).
- **Postman:** Importable v2.1 collection covering every endpoint plus a validation-error request.

---

## Project Structure

```text
post-article/
├── docker-compose.yml                                 # Local MySQL 8.0 service
├── database/
│   ├── manual_init.sql                                # Backend #1: manual DB & table DDL
│   └── seed.sql                                       # Optional sample records
├── postman/
│   └── Post_Article_API.postman_collection.json       # Backend #5: Postman collection
├── backend/
│   ├── cmd/server/main.go                             # HTTP API server (:8080)
│   ├── cmd/migrate/main.go                            # Backend #2: Go migration CLI
│   ├── migrations/                                    # Embedded up/down SQL migrations
│   ├── internal/                                      # config, db, model, validator, repository, handler, middleware
│   ├── .env.example
│   └── Makefile
└── frontend/
    ├── src/
    │   ├── api/articles.ts                            # Typed API client
    │   ├── components/                                # Layout, ArticleForm, Icons, ConfirmDialog
    │   ├── pages/                                     # AllPostsPage, AddNewPage, EditArticlePage, PreviewPage
    │   └── styles/                                    # tokens.css, reset.css, app.css
    └── .env.example
```

---

## Point-by-Point Requirement Coverage

### Backend
1. **Manual `posts` table in database `article`:** See `database/manual_init.sql` (`Id`, `Title`, `Content`, `Category`, `Created_date`, `Updated_date`, `Status`).
2. **Database & table via Go migration:** `backend/cmd/migrate` creates database `article` if missing and applies `backend/migrations/000001_create_posts_table.up.sql` via `golang-migrate`.
3. **Endpoints:**
   - `POST /article/` — creates an article, returns `201 Created` with `{}`.
   - `GET /article/<limit>/<offset>` — returns paginated articles as a JSON array (`[]` when empty).
   - `GET /article/<id>` — returns a single article (`404` when missing).
   - `PUT` / `PATCH` / `POST /article/<id>` — updates an article, returns `200 OK` with `{}`.
   - `DELETE /article/<id>` — deletes an article, returns `200 OK` with `{}`.
   - *(Note: `GET` responses include `id`, `created_date`, and `updated_date` alongside `title`, `content`, `category`, and `status` so the frontend can address individual articles by ID and display publish dates.)*
4. **Validation (create & update):**
   - `title`: required, 20–200 characters (trimmed).
   - `content`: required, minimum 200 characters (trimmed).
   - `category`: required, 3–100 characters (trimmed).
   - `status`: required, strictly one of `publish`, `draft`, or `thrash` (matching the specification spelling).
5. **Postman Collection:** `postman/Post_Article_API.postman_collection.json`.

### Frontend
1. **All Posts (`/`):** Tabs for **Published**, **Drafts**, and **Trashed** with inline counts.
   - **a.** Table columns: **Title**, **Category**, **Action** (edit icon + trash icon).
   - **b.** Edit icon navigates to **Edit Article** (`/edit/:id`) with editable Title, Content, Category, and **Publish** / **Draft** buttons.
   - **c.** Trash icon moves an article from Published/Drafts to Trashed (`status: "thrash"`) with an inline Undo option. Clicking trash on an already-trashed article prompts before permanent deletion (`DELETE /article/<id>`).
2. **Add New (`/new`):** Form with Title, Content, Category, live minimum-length indicators, and **Publish** / **Draft** buttons.
3. **Preview (`/preview`):** Paginated blog view displaying only articles with status `publish` (3 per page).

---

## Quick Start

### 1. Start MySQL
```bash
docker compose up -d
```
*(Or use your local MySQL server and update `backend/.env` accordingly.)*

### 2. Run Backend & Migrations
```bash
cd backend
cp .env.example .env

# Option A: Go migration (Backend #2)
go run ./cmd/migrate -dir=up

# Option B: Manual SQL (Backend #1)
# mysql -u root -proot < ../database/manual_init.sql

# Optional: load sample articles
# mysql -h 127.0.0.1 -u root -proot article < ../database/seed.sql

# Start API server on http://localhost:8080
go run ./cmd/server
```

Run backend tests:
```bash
cd backend
go test -v ./...
```

### 3. Run Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open http://localhost:5173.
