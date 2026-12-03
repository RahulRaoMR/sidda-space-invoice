# Sidda Space backend

Keep local settings in the Git-ignored `backend/.env` file. Set `DATABASE_URL` to your PostgreSQL connection string and `JWT_SECRET` to a private random value of at least 32 characters. The local API defaults to port 4000 and the frontend to `http://127.0.0.1:5173`.

To keep Neon credentials in that same file, run `neon deploy --no-env-pull` followed by `neon env pull --file backend/.env` from the project root. The app uses the pooled `DATABASE_URL` and Prisma migrations use `DATABASE_URL_UNPOOLED` when available.

Run `npm run prisma:migrate` to apply the schema, then `npm start` to launch the app. On Vercel, set `DATABASE_URL` and `JWT_SECRET` in the project's server environment variables.

For first-time owner setup on localhost, configure a private random `OWNER_SETUP_KEY` in `backend/.env` (generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`). Launch the app with `npm start`, then continue from the welcome screen to **Owner Login**. Fill in the owner details and choose a password. The local development server supplies the key privately. The owner goes directly to the dashboard with a 30-day session, and the database records that setup is complete.

The owner migration marks the earliest active, approved administrator as the owner for an existing workspace. After setup, visitors can create an account and existing users can sign in. The owner and administrators review public sign-ups in **Account → Access requests**.

To provision an administrator from a trusted terminal, run `npm run auth:create-admin -- your-email@example.com "Full Name" 9876543210`. Use the email and generated password on the regular Login page. For an existing account whose owner you have verified, use `npm run auth:make-admin -- your-email@example.com`.

An approved administrator can also use **Account → Access requests → Create account** to create a member or another administrator. Share the setup code privately so the new user can choose their password on the Forgot Password page.

Share an approved reset code privately after verifying the user's identity. Codes expire after 30 minutes and work once. If the only administrator is locked out, a trusted operator can run `npm run auth:reset-admin -- your-email@example.com` and use the code on the Forgot Password page.
