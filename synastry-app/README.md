# Synastry

A mobile astrology app focused on relationship compatibility. Not a chatbot —
a structured app with four tools: **My Chart**, **Compatibility**, **Daily**,
and **People**.

All astronomy is real. Birth-chart and synastry positions are computed by
[`astronomy-engine`](https://github.com/cosinekitty/astronomy) (a real,
scientifically-accurate ephemeris library) inside Supabase Edge Functions —
the AI model is only ever handed already-computed placements and aspects, and
writes interpretive prose about them. It never calculates a planetary
position itself.

## Architecture

```
synastry-app/
├── App.tsx, index.ts        Expo app entry
├── app.config.ts            Expo config (reads env, no secrets committed)
├── src/
│   ├── screens/              My Chart, Compatibility, Add Person, Daily, People, Paywall, Onboarding
│   ├── components/           ChartWheel (SVG), CompatibilityScoreRing, form + button primitives
│   ├── navigation/            Root (onboarding vs main) → tabs → compatibility stack
│   ├── lib/                   supabase client, edge-function API client, RevenueCat, notifications, geocoding
│   ├── hooks/                 useBootstrap (session/entitlement hydration), usePeople
│   └── store/                 zustand app store
└── supabase/
    ├── migrations/            profiles, people, synastry_reports, daily_readings, subscribers + RLS
    └── functions/
        ├── _shared/           ephemeris.ts (real chart math), aspects.ts, ai.ts, entitlements.ts
        ├── chart/              compute + store the user's own chart, AI personality reading
        ├── synastry/           compute + cache compatibility with a saved/new person, enforces free tier
        ├── daily/               on-demand daily reading (basic vs full transit depth by entitlement)
        ├── daily-push-dispatch/ hourly pg_cron fan-out: generates + pushes morning readings
        └── revenuecat-webhook/  server-side entitlement source of truth
```

### Why an Edge Function does the math

The birth-chart and synastry math (planetary longitudes, houses, aspects) is
pure trigonometry computed server-side in `supabase/functions/_shared/ephemeris.ts`
and `aspects.ts`. The AI model (Anthropic Claude, called from `_shared/ai.ts`)
is only ever given the finished JSON — signs, degrees, houses, aspect list —
and asked to write reflective, entertainment-framed prose about it. This
keeps every chart accurate regardless of what the model does, and keeps the
Anthropic API key out of the client (it lives only in Edge Function secrets).

House system: **whole sign** (each house = the Ascendant's sign forward one
sign at a time) — simple, defensible, and doesn't require assumptions about
which quadrant house system to use. Ascendant/Midheaven use the standard
right-ascension-of-the-midheaven formulas (see comments in `ephemeris.ts`).
When birth time is unknown, houses and the Ascendant are omitted and the app
explains why in the UI, falling back to a Sun/Moon/planets-only chart.

### Free tier vs Synastry Plus

Enforced **server-side**, never trusted from the client:
- Free: own chart, 1 saved person + 1 compatibility check (lifetime), basic
  daily horoscope (Sun sign + today's Moon sign only).
- Plus: unlimited saved people & compatibility checks, full daily readings
  built from actual transit-to-natal aspects, deeper AI readings.

`supabase/functions/_shared/entitlements.ts` reads `subscribers.is_pro`,
which only the `revenuecat-webhook` function (service role) ever writes —
counts of `people` / `synastry_reports` rows enforce the free caps.

## Setup

1. **Supabase**
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push                     # applies migrations/*.sql
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-... ANTHROPIC_MODEL=claude-sonnet-5 REVENUECAT_WEBHOOK_SECRET=...
   npx supabase functions deploy chart synastry daily daily-push-dispatch revenuecat-webhook
   ```
   Then, once per project, enable `pg_cron`/`pg_net` and store the two Vault
   secrets referenced by `migrations/0002_scheduled_daily_push.sql` (see the
   comments in that file) so the hourly daily-push heartbeat can call
   `daily-push-dispatch` with the service role key.

2. **RevenueCat**
   - Create iOS/Android apps in the RevenueCat dashboard, add a `pro`
     entitlement and at least one subscription package/offering.
   - Add a Webhook integration pointing at
     `https://<project-ref>.functions.supabase.co/revenuecat-webhook`, with
     the Authorization header set to the same value as
     `REVENUECAT_WEBHOOK_SECRET`.

3. **App environment** — copy `.env.example` to `.env` and fill in:
   - `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - `EXPO_PUBLIC_REVENUECAT_IOS_KEY` / `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY`

4. **Run**
   ```bash
   npm install
   npm run start        # then press i / a for iOS/Android simulator, or scan the QR with Expo Go
   npm run typecheck
   ```

Push notifications and RevenueCat purchases require a physical device /
development build (Expo Go can't do native purchases) — see
`npx expo prebuild` + EAS Build for a build with `react-native-purchases`
linked.

## Data flow at a glance

1. Onboarding collects birth date/time/city → city search (Open-Meteo
   geocoding, free & keyless) resolves lat/lng/IANA timezone.
2. `chart` Edge Function converts local birth time → UTC (via Luxon, correct
   historical DST), computes planetary longitudes + Ascendant/MC, derives
   natal aspects, asks Claude to write the personality reading, and stores
   everything on `profiles`.
3. `synastry` Edge Function computes the second chart, cross-chart aspects,
   and a deterministic 0–100 compatibility score (pure arithmetic — the AI
   never invents the number), then asks Claude to write the love/communication/
   friction/advice reading grounded in that data.
4. `daily` / `daily-push-dispatch` compute today's transiting planets vs the
   natal chart and produce a cached-per-day reading; the dispatch function is
   triggered hourly by pg_cron and pushes to whichever users' local morning
   (via their birth timezone) it currently is.
