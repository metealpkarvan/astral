# Deployment

Astral is a Next.js app using Clerk and PostgreSQL. Provision your own services, configure the variables from `.env.example` in the deployment environment, apply the PostgreSQL migrations, and deploy the app. Never commit environment files or service credentials.

The iOS home-screen icon and web-app manifest are in `public/`. The app uses same-origin Clerk frontend API proxying and stores accounts and profile data in the configured database.
