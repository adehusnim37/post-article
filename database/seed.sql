-- Optional sample data for testing the API and frontend dashboard.
-- Every record satisfies backend validation (title >= 20, content >= 200, category >= 3).

USE `article`;

INSERT INTO `posts` (`Title`, `Content`, `Category`, `Status`) VALUES
(
  'Designing Resilient REST APIs in Go',
  'Building a reliable HTTP service starts with explicit contracts, predictable error payloads, and strict input validation at the boundary. In Go, the standard library net/http package already provides method-aware routing, context cancellation, and graceful shutdown hooks without pulling in a sprawling framework.\n\nKeep handlers thin: decode JSON, validate fields, delegate persistence to a small repository interface, and map domain errors to accurate status codes. Over time, that restraint pays off far more than clever abstractions.',
  'Engineering',
  'publish'
),
(
  'Why Editorial Typography Matters on the Web',
  'Most reading fatigue on modern web pages comes from wide lines, cramped leading, and overly bright contrast rather than the screen itself. Constraining body copy to roughly sixty-five characters per line and pairing a crisp serif or humanist sans with generous line height immediately slows the reader down in a good way.\n\nGood typography is rarely loud. It establishes a calm hierarchy between section labels, headlines, metadata, and paragraphs so the reader focuses entirely on the argument being made.',
  'Design',
  'publish'
),
(
  'MySQL Indexing Habits for Growing Tables',
  'When an application launches, almost every query looks fast because the entire dataset fits comfortably in memory. Six months later, a missing index on a frequently filtered column like status or created_date quietly turns a two-millisecond lookup into a full table scan.\n\nBefore adding indexes blindly, inspect the actual query plan with EXPLAIN, pay attention to column cardinality, and remember that every secondary index carries a write-time cost during inserts and updates.',
  'Database',
  'publish'
),
(
  'Practical Notes on Graceful Service Shutdown',
  'Deploying a new backend release should never abruptly sever in-flight requests from connected clients. By listening for SIGINT and SIGTERM signals and invoking http.Server.Shutdown with a bounded timeout context, your service stops accepting fresh connections while giving active handlers a fair window to finish.\n\nOnce HTTP traffic drains, close database connection pools cleanly so MySQL releases locks and session slots immediately instead of waiting on idle timeouts.',
  'Engineering',
  'publish'
),
(
  'Writing Changelogs Engineers Actually Read',
  'A useful changelog translates commit history into decisions and observable impact. Dumping raw pull request titles forces readers to piece together whether a release fixes a bug they hit yesterday, changes a default behavior, or simply tidies up an internal helper.\n\nGroup entries by added, changed, and fixed, link back to the relevant issue when context is subtle, and call out required migration steps right at the top where nobody can miss them.',
  'Workflow',
  'draft'
),
(
  'Evaluating Pagination Strategies Beyond Offset',
  'Offset pagination is straightforward to implement and lets users jump straight to page four, which makes it a natural default for editorial lists and admin tables of moderate size. However, on rapidly changing feeds with hundreds of thousands of rows, deep offsets force the database to scan and discard rows it never returns.\n\nWhen latency starts climbing on later pages, keyset pagination anchored on a unique, indexed sort column keeps response times flat regardless of scroll depth.',
  'Database',
  'draft'
),
(
  'Archived Draft About Legacy Deployment Scripts',
  'This older note documented our manual deployment checklist before containerizing the database and automating schema migrations. Keeping it temporarily in the trash tab lets the team confirm that every useful environment variable and backup reminder has already been moved into the current repository README.\n\nOnce verified during the next release review, this article can either be permanently removed or rewritten to cover automated staging rollbacks.',
  'Operations',
  'thrash'
);
