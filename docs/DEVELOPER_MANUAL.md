# CollegeCompare Developer Manual

## Architecture

The browser loads three HTML pages from `public/`. React manages the interactive comparison page, and Chart.js produces the four comparison charts. Both are pinned browser libraries loaded from jsDelivr; no frontend build step is required. The browser calls the same-origin Express API with Fetch. The backend calls the U.S. Department of Education College Scorecard API and stores saved schools in Supabase. The API key and database credential remain on the server.

## Install and run

1. Install Node.js 22 and Git. Clone the project or unzip it and open a terminal in the folder containing `package.json`.
2. Run `npm ci` to install dependencies.
3. Copy `.env.example` to `.env` (`cp .env.example .env` on macOS/Linux, `Copy-Item .env.example .env` in PowerShell).
4. For local UI exploration without external accounts, set `DEMO_MODE=true`. The application clearly labels fictional data and uses process-memory storage. This does not meet the live database or API requirement.
5. For live operation, create a Supabase project, run `docs/schema.sql` in its SQL Editor, and fill the environment variables below. Set `DEMO_MODE=false`.
6. Run `npm start` and open `http://localhost:3000`. Use `npm run dev` for automatic reloads. Set `PORT` if necessary.

| Environment variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_KEY` | Server-only legacy service role key (or compatible server secret key) |
| `COLLEGE_SCORECARD_API_KEY` | API key from api.data.gov |
| `DEMO_MODE` | `true` for fictional local data; `false` for real services |

Do not put any private key in browser code, screenshots, GitHub, or a committed `.env` file. The SQL schema enables row-level security and does not grant browser roles access. A randomly generated 128-bit browser list token identifies a saved shortlist; this is not account authentication. Treat the token as private. No personal information is required.

## API endpoints

All endpoints return JSON. Browser requests are same-origin. List endpoints require the `x-list-id` header (32 hexadecimal characters) generated in the browser.

| Method and route | Purpose | Inputs | Success |
| --- | --- | --- | --- |
| GET `/api/status` | Configuration indicators, no credentials | None | 200, demo and configuration booleans |
| GET `/api/colleges` | Retrieve external Scorecard data | Optional `name`, `state`, `ownership` (1/2/3), `degree` (1–4), `size` (small/medium/large), `sort` (earnings), `page` (zero-based) | 200, `{schools,total,demo}` |
| GET `/api/saved` | Retrieve saved schools from Supabase | List header | 200, `{schools}` |
| POST `/api/saved` | Fetch a school by ID and upsert it into Supabase | List header, JSON `{ "schoolId": 123456 }` | 201, `{school}` |
| DELETE `/api/saved/:id` | Remove a saved school | List header, numeric school ID | 200, `{ok:true}` |

Errors are returned as `{message}` with 400 (invalid input), 404 (not found), 502 (external API failure), 503 (missing credentials), or 500 (server/database failure). No automatic demo fallback is used in live mode. Missing numerical metrics are null, displayed as Not available. Net price uses the public/private field according to ownership. Earnings are 10 years after entry, not graduation. Page size is 12.

## Testing

Run `npm test`. The Node test suite starts a temporary Express server and exercises demo-mode retrieval, filters, saved list writes/reads/deletion, invalid inputs, page delivery, and mocked external response normalization. These tests do not verify real external services. To verify live behavior, set real credentials and use the browser or Insomnia to search for a real institution, save it, refresh, compare two schools, and remove it. Check that the Supabase table actually gains and loses rows and confirm the three required requests in browser developer tools. Repeat the browser check in Chrome, Firefox, Edge and Safari.

## Deployment to Vercel

1. Create a public GitHub repository in the team's account; add both teammates as collaborators. Commit the project files, not `.env` or `node_modules`.
2. In Vercel, import the GitHub repository and choose the Express framework preset (the provided `vercel.json` specifies Express). Use the root folder with `index.js` and Node 22. No frontend build step is needed.
3. Add `SUPABASE_URL`, `SUPABASE_KEY`, `COLLEGE_SCORECARD_API_KEY`, and `DEMO_MODE=false` to the deployment environment. Redeploy after changing variables.
4. Open the deployment URL; verify all three pages, CSS, JS, library loading and live GET/POST/DELETE flows. Confirm both members contributed and add the two real URLs to the README and submission.

Official references: [Express on Vercel](https://vercel.com/docs/frameworks/backend/express), [College Scorecard](https://collegescorecard.ed.gov/data/), [Supabase](https://supabase.com/docs).

## Known limitations and roadmap

- Live credentials and actual Vercel deployment have not been verified in the preparation environment. Verify the College Scorecard range filters against the real API, especially enrollment ranges.
- CDN libraries require internet connectivity. Pinning versions avoids unplanned upgrades, but browser availability must be tested.
- Saved schools contain a snapshot of metrics and can become stale. No caching of search results has been implemented, despite the proposal mentioning it as an option. Add caching and a refresh strategy later.
- Saved lists are browser-specific, not accounts; clearing browser storage loses access. Production-grade authentication, rate limiting and abuse protection are future improvements.
- No guarantees of personalized costs or outcomes; data may be suppressed or reported for different cohorts and years.
- Future development: user accounts, sharing, updated snapshots, improved accessibility and broader cross-browser automated testing.
