# MedFinder backend

Express API for the MedFinder frontend. Accounts, pharmacy inventory, medicines, reservations, preferences, and reports persist in PostgreSQL through Prisma. Public registration cannot create administrator accounts.

## Local setup

1. Copy `.env.example` to `.env` and set the PostgreSQL and Cloudinary values.
2. Install dependencies with `npm install`.
3. Generate the Prisma client with `npm run db:generate`.
4. Apply committed migrations with `npm run db:deploy`.
5. Start the API with `npm run dev`.
6. Create an administrator interactively with `npm run admin:create`.

The administrator command prompts for the account name, email, and masked password. There is no public admin registration route.

`DATABASE_URL` is the pooled runtime connection and `DIRECT_URL` is used for Prisma migrations. Set `SMTP_URL`, `SMTP_FROM`, and `APP_BASE_URL` to enable production password reset email. Image uploads use Cloudinary when all three Cloudinary credentials are set; uploads accept JPG, PNG, or WebP up to 5 MB.

## API documentation

Open [Swagger UI](https://medifinde01.vercel.app/api/docs/) or the [OpenAPI specification](https://medifinde01.vercel.app/api/docs/openapi.json). To test connectivity, expand `GET /health`, select **Try it out**, then **Execute**. Swagger UI sends the HTTP-only session cookie set during login and registration.

Locally, open `http://localhost:4000/api/docs/`. During installation, `scripts/prepare-swagger.js` copies the Swagger UI assets into `public/api/docs/` for Vercel. Express serves the documentation page, initialization script and OpenAPI specification.

The specification covers health and docs, account registration/login/profile/password recovery, public medicine and pharmacy discovery, patient reservations, pharmacy profile/settings/inventory/reservations, administrator statistics/patient/pharmacy/medicine/reservation/report operations, and Cloudinary image uploads.

## Verification

With the API running and the database configured, run `npm run smoke:api` to exercise Swagger, account sessions, role checks, catalog, inventory CRUD, reservation stock changes and status transitions, admin operations, password/session behavior, and Cloudinary profile uploads when Cloudinary is configured. The script uses uniquely named temporary records and removes the exact records and image assets it creates.

Pharmacy listing removal archives the listing so reservation history keeps its medicine and price reference. Cancelling a reservation returns its held quantity to inventory. Status transitions are `Pending → Confirmed → Ready for collection → Completed`; cancellation is also available before completion.
