# Pocketbook Cloud

Front end for **https://pocketbook.nullivy.workers.dev**.

- `index.html`, `img/`: landing page
- `app/`: the Pocketbook web app in cloud mode (email sign-in, data in Cloudflare D1)
- `backend/`: the Cloudflare Worker (API + proxy to this repo) and the D1 schema, for reference

The Worker serves `/api/*` itself and fetches every other path from this repo's GitHub Pages site, so pushing here updates the live app in about a minute.

© 2026 Muhammad Rizki Firmansyah Bahtiar (NullIvy). All rights reserved.
