# CollegeCompare

CollegeCompare is an INST377 web application for comparing the costs and outcomes of U.S. colleges. It is designed for prospective students, families and counselors. Search schools by name, location, institution type, enrollment and degree; compare up to four schools; save a shortlist for later. The comparison includes net price, median debt, completion rate and earnings 10 years after entry.

**Project team:** Manasa Chekuri and Siva Gotike (mentioned that in the proposal).

## Target browsers

Designed for current desktop Chrome, Firefox, Edge and Safari, and mobile Chrome on Android and Safari on iOS. The responsive layout adapts to narrow screens. Cross-browser verification is a remaining acceptance test, not a completed claim.

## Developer manual

See [Developer Manual](docs/DEVELOPER_MANUAL.md) for full setup, schema, tests, endpoints, deployment and roadmap.

## Quick start (local demo)

Use Node.js 22. Run `npm ci`, copy `.env.example` to `.env`, set `DEMO_MODE=true`, then run `npm start`. Open `http://localhost:3000`. Demo records are fictional and saved lists are temporary. Run `npm test` to exercise local backend behavior.

## Live mode

Set `DEMO_MODE=false`, configure the three credentials in `.env` or Vercel, and execute [the Supabase schema](docs/schema.sql). Never commit secrets. Live data requires an actual College Scorecard API key and a Supabase project.

## Deployment and provenance

Built from the instructor's [Week 13 sample Express application](https://github.com/anmoldash98/inst377-week13-sampleapp-fa26). The project keeps its root Express entry point, dependencies and public frontend folder. The Vercel configuration uses current Express framework detection. The application code was prepared with AI assistance; the team should review, understand, test and disclose that assistance as required by the instructor.

The final GitHub repository and Vercel URLs must be added after publishing. See [acceptance checklist](docs/IMPLEMENTATION_CHECKLIST.md).
