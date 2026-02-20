# Google Authentication Setup Guide

## Overview
This guide will help you set up Google OAuth authentication for Special Wishes using Supabase.

## Prerequisites
- Supabase account (free tier available at https://supabase.com)
- Google Cloud Console account

## Step 1: Create Supabase Project

1. Go to https://supabase.com and sign in
2. Click "New Project"
3. Fill in project details and create
4. Wait for the project to be provisioned

## Step 2: Get Supabase Credentials

1. In your Supabase project dashboard, go to Settings > API
2. Copy the following:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon/public key**

3. Create a `.env` file in the `greeting-gallery-main` folder:
```env
VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key
```

## Step 3: Set Up Google OAuth

### A. Get Google OAuth Credentials

1. Go to https://console.cloud.google.com
2. Create a new project or select existing
3. Navigate to "APIs & Services" > "Credentials"
4. Click "Create Credentials" > "OAuth client ID"
5. Configure consent screen if prompted
6. Choose "Web application"
7. Add authorized redirect URIs:
   - `https://your-project-ref.supabase.co/auth/v1/callback`
   - For local dev: `http://localhost:5173`
8. Save and copy:
   - **Client ID**
   - **Client Secret**

### B. Configure Supabase

1. In Supabase Dashboard, go to Authentication > Providers
2. Find "Google" and enable it
3. Paste your Google OAuth credentials:
   - Client ID
   - Client Secret
4. Click Save

## Step 4: Test Authentication

1. Start your development server:
```bash
cd greeting-gallery-main
npm install
npm run dev
```

2. Open http://localhost:5173
3. Click "Continue with Google"
4. Sign in with your Google account
5. You should be redirected back to the app

## Features Enabled

✅ Google OAuth sign-in
✅ Session persistence
✅ Auto token refresh
✅ Logout functionality

## Troubleshooting

### "Invalid redirect URI"
- Make sure the redirect URI in Google Console matches exactly with Supabase callback URL
- Include both http://localhost:5173 (dev) and your production domain

### "Google provider not configured"
- Verify credentials are saved in Supabase Dashboard
- Check that Google provider is enabled

### Authentication not working
- Check browser console for errors
- Verify `.env` file has correct Supabase credentials
- Restart dev server after changing `.env`

## Security Notes

- Never commit `.env` files to version control
- Use environment variables for all sensitive data
- Keep Google OAuth credentials secure
- Regularly rotate secrets in production

## Need Help?

- Supabase Docs: https://supabase.com/docs/guides/auth
- Google OAuth: https://developers.google.com/identity/protocols/oauth2

---
Built by Sam | Special Wishes
