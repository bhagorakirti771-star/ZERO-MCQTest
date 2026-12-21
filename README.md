# ZERO MCQ TEST — Phase 1 Starter

Phase 1 includes:
- Supabase PostgreSQL schema for profiles, subjects, topics, and question-bank foundation.
- Row Level Security (RLS) policies.
- Student phone + OTP authentication using Supabase Auth.
- Responsive Next.js admin starter for managing subjects and topics.
- Flutter phone OTP login starter for the Android app.
- Environment templates and setup instructions.

## Architecture
- Backend/database/auth: Supabase
- Web + responsive admin: Next.js (App Router) + TypeScript
- Android starter: Flutter + supabase_flutter
- Student login: phone number + OTP
- Admin: same secure Supabase identity, role checked by database policies

## 1. Create Supabase project
1. Create a project at https://supabase.com.
2. Open SQL Editor and run `supabase/schema.sql`.
3. In Authentication > Providers, enable Phone.
4. Configure an SMS provider supported by Supabase and its credentials. OTP delivery may not work until this is configured.
5. In Authentication > URL Configuration, add your local and production redirect URLs if using them.

## 2. Create the first admin safely
Do not put a service-role key in browser/mobile code.
1. Sign in once using the intended admin phone number through the app or Supabase Auth.
2. In Supabase Dashboard > Authentication > Users, copy that user's UUID.
3. In SQL Editor, run the following, replacing the UUID:
   `update public.profiles set role = 'admin' where id = 'YOUR-AUTH-USER-UUID';`
4. Keep admin role assignment restricted to the project owner. Never allow users to update their own role.

The `profiles` row is created automatically by the database trigger when a new auth user is created. The trigger assigns `student` by default.

## 3. Run the web/admin app
Requirements: Node.js 20+ and npm.

```bash
cd web
cp .env.local.example .env.local
```

Set:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Then:
```bash
npm install
npm run dev
```
Open http://localhost:3000.

The admin page is at `/admin`. Sign in with the admin phone number and OTP. The database RLS policies enforce admin-only writes.

## 4. Run the Flutter starter
Requirements: Flutter SDK.

```bash
cd mobile
cp .env.example .env
```

Set your Supabase URL and anon key in `lib/main.dart` (for this minimal starter, values are read from compile-time defines):
```bash
flutter pub get
flutter run \
  --dart-define=SUPABASE_URL=https://YOUR_PROJECT.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Supabase Auth sends an OTP to the phone number. Enter the phone number in international format, e.g. `+91XXXXXXXXXX`.

## 5. Important production checklist
- Configure a real SMS provider and test OTP delivery, resend limits, and abuse protection.
- Add CAPTCHA / rate limits as appropriate.
- Configure backups and database monitoring.
- Add privacy policy, terms, and support contact before public launch.
- Never ship the Supabase service-role key in the web or mobile app.
- Use HTTPS in production.
- Add server-side payment verification in a later phase; never trust a client-side "paid" flag.

## Phase 1 boundaries
This is a starter scaffold, not a deployed app. It does not yet include test-taking, scoring, payments, video hosting, notifications, or Play Store publishing. Those belong in later phases.
