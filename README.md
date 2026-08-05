# Zentro Frontend

The business-user web app for Zentro Business Management (dashboard, sales,
inventory, proforma, staff, reports, settings, etc.). Talks to
[zentro-backend](https://github.com/sugira0/zentro-backend), which also
serves [zentro-superadmin](https://github.com/sugira0/zentro-superadmin)'s
platform-admin API — the two frontends are otherwise fully independent.

## Setup

```
npm install
npm run dev
```

If the backend is deployed on a different host from this app, copy
`.env.example` to `.env` and set `VITE_API_BASE_URL` — see that file for
details. `VITE_API_BASE_URL` is read at **build time**, so re-run `npm run
build` after changing it.
