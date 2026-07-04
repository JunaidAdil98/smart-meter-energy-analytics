-- Hourly heartbeat that asks the daily-push-dispatch Edge Function to send
-- morning readings to whichever users' *local* time currently falls in their
-- morning window (the function itself figures out whose morning it is via
-- each profile's birth_tz — this job just needs to tick often enough to
-- catch every timezone's morning at least once).
--
-- Requires the `pg_cron` and `pg_net` extensions, available on Supabase's
-- managed Postgres. Enable them once per project (Dashboard > Database >
-- Extensions, or run the two lines below) before applying this migration.
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Replace <PROJECT_REF> and the service role key via `supabase secrets set`
-- + updating this migration (or set it post-deploy with
-- `select cron.schedule(...)` run manually in the SQL editor, so the
-- service role key never lives in version control). This block is
-- idempotent-ish: unschedule first so re-applying the migration doesn't
-- create duplicate jobs.
do $$
begin
  perform cron.unschedule('synastry-daily-push');
exception when others then
  null; -- job didn't exist yet, that's fine
end $$;

select cron.schedule(
  'synastry-daily-push',
  '0 * * * *', -- top of every hour
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'daily_push_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
    ),
    body := '{}'::jsonb
  );
  $$
);

-- Store the two secrets referenced above once, e.g. from the SQL editor:
--   select vault.create_secret('https://<project-ref>.functions.supabase.co/daily-push-dispatch', 'daily_push_url');
--   select vault.create_secret('<service-role-key>', 'service_role_key');
