# Sidda Space backend

Keep local settings in the Git-ignored `backend/.env` file. Set `DATABASE_URL` to your PostgreSQL connection string and `JWT_SECRET` to a private random value of at least 32 characters. The local API defaults to port 4000 and the frontend to `http://127.0.0.1:5173`.

To keep Neon credentials in that same file, run `neon deploy --no-env-pull` followed by `neon env pull --file backend/.env` from the project root. The app uses the pooled `DATABASE_URL` and Prisma migrations use `DATABASE_URL_UNPOOLED` when available.

Run `npm run prisma:migrate` to apply the schema, then `npm start` to launch the app. On Vercel, set `DATABASE_URL` and `JWT_SECRET` in the project's server environment variables.
