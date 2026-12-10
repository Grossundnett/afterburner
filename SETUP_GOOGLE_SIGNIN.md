# Google Sign-In Setup for the Android App

The sign-in code is built. You need to do two things in Google Cloud Console and then add three values to `android/local.properties`.

---

## Step 1: Find your existing Web Client ID

The website already uses Google sign-in via Supabase. The web client ID is in Google Cloud Console:

1. Go to [Google Cloud Console → APIs & Services → Credentials](https://console.cloud.google.com/apis/credentials)
2. Select the project you used for Afterburner's website Google login
3. Under **OAuth 2.0 Client IDs**, find the **Web application** client
4. Copy its **Client ID** (looks like `xxxx.apps.googleusercontent.com`)

This is the `serverClientId` that Credential Manager sends the ID token to. **Nothing changes in Supabase's Google provider config** — the same web client ID works for both web and Android.

## Step 2: Create an Android OAuth Client ID (same project)

This tells Google that your Android app is allowed to request sign-in tokens for that web client.

1. Still in [Credentials](https://console.cloud.google.com/apis/credentials), click **+ CREATE CREDENTIALS → OAuth client ID**
2. Application type: **Android**
3. Name: `Afterburner Android (debug)`
4. Package name: `com.vinayakmishra.afterburner`
5. SHA-1 certificate fingerprint: `F6:3D:5E:CE:AB:9B:86:46:C1:D8:22:BD:54:6C:AF:DD:5F:FA:3D:8D`
6. Click **Create**

You don't need the Android client ID in code — it's only used by Google to verify the app's identity. The app uses the **web** client ID.

> **For release builds later:** you'll add a second Android OAuth client with the release SHA-1 (from Play App Signing). That's a Play Console step, not needed now.

## Step 3: Add values to `android/local.properties`

Open `android/local.properties` and add these three lines (the file is gitignored, so these never leave your machine):

```properties
supabase.url=https://YOUR_PROJECT.supabase.co
supabase.anonKey=eyJ...YOUR_ANON_KEY...
google.webClientId=YOUR_WEB_CLIENT_ID.apps.googleusercontent.com
```

- `supabase.url` — your Supabase project URL (same as `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`)
- `supabase.anonKey` — the publishable anon key (same as `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`)
- `google.webClientId` — the **web** client ID from Step 1

Then rebuild (`Build → Rebuild Project` in Android Studio, or `.\gradlew assembleDebug`).

## Step 4: Test on the emulator

1. Make sure the emulator has a Google account signed in (Settings → Accounts → Add account → Google)
2. Launch the app — you should see the "Sign in with Google" button
3. Tap it — the Credential Manager bottom sheet appears with your Google account
4. After selecting, the app should show "Signed in" with your email

## What this does NOT change

- **Supabase Google provider:** no changes needed. The Android app sends a Google ID token to Supabase via `signInWith(IDToken)`, which Supabase validates against the same web client ID
- **Website login:** unaffected
- **RLS:** the Android app gets the same `auth.uid()` as the website, so all existing RLS policies work
