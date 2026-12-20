# Database security tests

These run the real migration against a plain local Postgres and try to break the privacy rules
(reading other users' data, forging AI messages, under-18 profiles, back-dated moods, etc.).

`00_supabase_shim.sql` imitates the parts of Supabase the migration needs (`auth.users`, `auth.uid()`
and the `anon` / `authenticated` / `service_role` roles). Never run these files on your real Supabase
project; they are for a throwaway local database only.

```bash
createdb navitest
psql -d navitest -f scripts/db-tests/00_supabase_shim.sql
psql -d navitest -f supabase/migrations/20261217000000_initial_schema.sql
psql -d navitest -f supabase/migrations/20261217120000_companion_preferences.sql
psql -d navitest -f supabase/migrations/20261220000000_message_reports.sql
psql -d navitest -f supabase/migrations/20261221000000_phase7_styles_and_morning.sql
psql -d navitest -f supabase/migrations/20261222000000_phase8_profile_goals_wellness.sql
psql -d navitest -f supabase/migrations/20261223000000_phase9_memories.sql
psql -d navitest -f scripts/db-tests/10_rls_tests.sql
```

Every line printed should start with `PASS`.
