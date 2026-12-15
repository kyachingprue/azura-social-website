# Azura Social

Azura Social is a production-oriented Next.js 16 App Router application with
authenticated social feeds, role-based dashboards, PostgreSQL persistence,
Firebase Google sign-in, Stripe billing, and Socket.IO messaging.

## Architecture

- `app/`: App Router pages, route groups, layouts, and REST route handlers.
- `src/features/`: interactive UI feature modules.
- `src/lib/`: server/client integrations, validation, auth, cache, and data access.
- `src/providers/`: Auth.js, Redux, React Query, theme, and realtime providers.
- `prisma/schema.prisma`: relational schema for auth, social content, moderation,
  subscriptions, payments, and audit data.
- `server.ts`: custom Next.js server that hosts both Next.js and Socket.IO.

The app uses Next.js Cache Components for static shells and tagged cached reads.
User-specific reads remain dynamic and stream through Suspense boundaries.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the required values.

   Add your server-only ImgBB API key as `IMGBB_API_KEY` to enable image
   uploads. The key is never sent to the browser.

3. Apply the initial database migration:

   ```bash
   npm run db:deploy
   ```

   For a development database, use `npm run db:migrate` instead.

4. Start the application and realtime server:

   ```bash
   npm run dev
   ```

5. Open `http://localhost:3000`.

## Environment

The application intentionally does not require Google OAuth client ID/secret
variables. Firebase Google sign-in uses the public Firebase web configuration
listed below, and the resulting Firebase ID token is validated through the
Firebase Identity Toolkit before Auth.js creates a JWT session.

Required values:

- `DATABASE_URL`: Neon PostgreSQL connection string.
- `AUTH_SECRET`: long random value used by Auth.js.
- `AUTH_URL`: canonical application URL.
- `APP_URL`: canonical application URL used for redirects and Socket.IO CORS.
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- `STRIPE_PRICE_STARTER`
- `STRIPE_PRICE_GROWTH`
- `STRIPE_PRICE_ENTERPRISE`
- `SOCKET_TOKEN_SECRET`: separate long random value for realtime JWTs.
- `NEXT_PUBLIC_SOCKET_URL`: public origin of the realtime server.

Firebase Authentication must have Google provider enabled. In Stripe, create
three recurring Prices and set their IDs in the corresponding environment
variables. Configure the Stripe webhook endpoint at:

```text
https://your-domain.example/api/billing/webhook
```

Subscribe it to `checkout.session.completed`,
`customer.subscription.updated`, `customer.subscription.deleted`, and
`invoice.payment_succeeded`.

## Commands

```bash
npm run dev         # Next.js + Socket.IO custom server
npm run build       # production build
npm run start       # production server
npm run lint        # ESLint
npm run db:generate # generate Prisma Client
npm run db:migrate  # create/apply development migrations
npm run db:deploy   # apply migrations in deployment
npm run db:studio   # inspect the database
```

## API surface

- `POST /api/auth/register`: validates and creates a bcrypt-protected account.
- `GET /api/posts`: authenticated, tagged-cache-backed feed endpoint.
- `POST /api/posts`: validates and creates a post, then revalidates the feed cache.
- `POST /api/billing/checkout`: creates a Stripe Checkout subscription session.
- `POST /api/billing/webhook`: validates and persists Stripe events.
- `POST /api/socket/token`: issues a short-lived realtime JWT.

All protected pages are guarded in Next.js Proxy and server layouts. API routes
also enforce authentication independently; authorization is not delegated to
the client.
