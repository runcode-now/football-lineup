# Chia đội nội bộ

## Setup
1. Vercel → Storage / Marketplace → add **Upstash Redis** and connect it to the project.
   (env vars KV_REST_API_URL and KV_REST_API_TOKEN are injected automatically)
2. Optional env vars: ADMIN_USER, ADMIN_PASS (default: admin / admin).
3. Local run: `npm install` then `npm run dev` (needs the same env vars in `.env.local`).
