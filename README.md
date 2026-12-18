# MedFinder

MedFinder lets people find, compare and reserve medicines at participating pharmacies in Rwanda. The React frontend calls an Express API backed by PostgreSQL.

## Local development

Follow the [backend setup](backend/README.md) to configure the database and start the API. In a second terminal, run `npm install` and `npm run dev` from `frontend/`. Vite forwards `/api` to port 4000.

## Vercel

Deploy the two directories as separate projects from the same repository.

- The Express project uses `backend/` as its root. Set `DATABASE_URL` in the backend's production environment to the pooled PostgreSQL connection. Use `DIRECT_URL` when running migrations. The install step generates Prisma Client.
- The Vite project uses `frontend/` as its root. Its [rewrites](frontend/vercel.json) forward `/api/*` to `https://medifinde01.vercel.app` and serve React routes from `index.html`. Browser requests and session cookies stay on the frontend domain.
- The default production frontend is `https://medifinder00.vercel.app`. Set `APP_BASE_URL` on the backend if the frontend domain changes. Use `CORS_ORIGIN` for additional trusted origins.

Check [API health](https://medifinde01.vercel.app/api/health) and [health through the frontend](https://medifinder00.vercel.app/api/health). Both should return `{"status":"ok"}`. The [medicine catalog](https://medifinder00.vercel.app/api/catalog/medicines) also checks database access and should return JSON with an `items` array.
