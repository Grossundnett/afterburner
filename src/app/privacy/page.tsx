import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Afterburner",
};

export default function PrivacyPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-12 text-[var(--text-primary)]">
      <h1 className="text-2xl font-semibold mb-2">Privacy Policy</h1>
      <p className="text-sm text-[var(--text-muted)] mb-8">
        Last updated: 10 December 2026
      </p>

      <div className="space-y-6 text-sm leading-relaxed text-[var(--text-secondary)]">
        <section>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-2">
            What Afterburner is
          </h2>
          <p>
            Afterburner is a personal multi-sport training tracker. It records
            workouts, body metrics, sleep and wake times, and race events so you
            can see your progress over time. It is built for a single user but
            designed with multi-tenant isolation so every account&rsquo;s data is
            kept separate by default.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-2">
            Data we collect
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Account:</strong> your Google account email and name, used
              only for authentication.
            </li>
            <li>
              <strong>Training data:</strong> workouts (sport, distance,
              duration, notes), body metrics (weight), sleep and wake times,
              blockers, and race events you save.
            </li>
            <li>
              <strong>Health Connect data (Android app):</strong> exercise
              sessions, distance, sleep, weight and resting heart rate, read
              from Health Connect on your device. The app requests read-only
              access and never writes to Health Connect.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-2">
            How we use your data
          </h2>
          <p>
            Your data is used solely to show you your training history,
            progress, streaks and readiness. We do not sell, share or monetise
            your data. We do not run advertising. We do not use your data to
            train machine-learning models.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-2">
            Where your data is stored
          </h2>
          <p>
            Data is stored in a Supabase-hosted PostgreSQL database. All
            connections use HTTPS. Row-Level Security (RLS) ensures that every
            database query is scoped to your authenticated user, and no other
            account can read or write your rows.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-2">
            Health Connect data
          </h2>
          <p>
            The Android app reads Health Connect data with your explicit
            permission. Only per-workout and per-night summaries leave your
            phone — raw per-second data streams are never uploaded. Background
            reads sync hourly via WorkManager and use the Changes API to fetch
            only new data since the last sync. You can revoke Health Connect
            permissions at any time in Android Settings.
          </p>
        </section>

        <section>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-2">
            Your rights
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Export:</strong> you can export all your data as CSV or
              JSON at any time from the app or website.
            </li>
            <li>
              <strong>Delete:</strong> you can delete your account and all
              associated data from the app or website. Deletion is immediate and
              irreversible.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-2">
            Third-party services
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Supabase:</strong> database hosting and authentication.
            </li>
            <li>
              <strong>Vercel:</strong> website hosting.
            </li>
            <li>
              <strong>Google Sign-In:</strong> authentication only. We receive
              your email and display name; we do not access your Google
              contacts, calendar or other Google data.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-2">
            Contact
          </h2>
          <p>
            For questions about this policy or your data, open an issue on the
            project&rsquo;s GitHub repository or reach out to the developer
            directly.
          </p>
        </section>
      </div>
    </main>
  );
}
