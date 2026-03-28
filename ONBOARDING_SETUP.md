# Onboarding Setup Guide

This document explains the complete onboarding flow and how to configure email verification in Supabase.

## Onboarding Flow

1. **Sign Up** (`/auth/sign-up`)
   - User enters email and password
   - System creates Supabase auth user
   - Verification email is sent automatically
   - User is redirected to verify-email page

2. **Email Verification** (`/auth/verify-email`)
   - User enters 6-digit code from email
   - System verifies the code with Supabase
   - Upon success, user is automatically logged in
   - Auth state changes trigger redirect to onboarding

3. **Onboarding** (`/onboarding`)
   - Collects dedication answers (4 questions)
   - Collects baseline data (username, age, height, weight)
   - Sets fitness goal type (bulk/cut/maintain/custom)
   - Configures nutrition goals (calories, protein, carbs, fat)
   - Creates user record in database
   - Creates profile in database
   - Creates nutrition goals in database
   - Redirects to main app

4. **Main App** (`/(tabs)`)
   - User can access all features
   - Profile is loaded and available

## Supabase Email Configuration

### CRITICAL: Enable OTP-Based Email Verification

By default, Supabase sends confirmation links (which won't work in this app). You MUST configure it to send OTP codes instead.

**Step 1: Enable Email Confirmation**
1. Go to your Supabase dashboard: https://supabase.com/dashboard
2. Select your project
3. Navigate to **Authentication** → **Providers** → **Email**
4. Enable **Confirm email**
5. Save changes

**Step 2: Configure Email Template for OTP**
1. Go to **Authentication** → **Email Templates**
2. Select **Confirm signup** template
3. Replace the template with this OTP-based version:

```html
<h2>Confirm your signup</h2>

<p>Enter this code in the app to verify your email:</p>
<h1 style="font-size: 32px; letter-spacing: 4px; color: #0066ff;">{{ .Token }}</h1>

<p>This code will expire in 1 hour.</p>

<p style="margin-top: 30px; color: #666; font-size: 14px;">
  If you can't enter the code, you can also
  <a href="{{ .ConfirmationURL }}">click here to confirm</a>
</p>
```

4. Save the template

**Note:** The app supports both methods:
- **Preferred**: Enter the 6-digit code shown in the email
- **Fallback**: Click the confirmation link (works but less convenient)

**Step 3: Verify Configuration**
- Test by creating a new account
- You should receive an email with a 6-digit code
- If you still see only a link, double-check the email template

### Important Settings

- **Enable email confirmations**: YES
- **Secure email change**: Recommended
- **Disable sign-ups**: NO (unless you want invite-only)
- **Email template**: Must include `{{ .Token }}` for OTP code

## Database Schema

The onboarding process creates/updates the following tables:

### users
- Stores basic auth information
- Links to Supabase auth.users
- Tracks email verification status

### profiles
- Stores user profile information
- Contains username, league, level, XP
- Stores dedication answers and baseline in `settings` JSONB field

### nutrition_goals
- Stores daily nutrition targets
- Linked to user_id
- Can be updated anytime from settings

## Testing the Flow

1. Start the app - should redirect to sign-in
2. Click "Sign Up"
3. Enter email and password
4. Check email for 6-digit code
5. Enter code on verify-email screen
6. Complete onboarding steps
7. Should land on main app (tabs)

## Troubleshooting

### Email not received
- Check spam folder
- Verify email provider settings in Supabase
- Use "Resend" button on verify-email screen
- Check Supabase logs in dashboard

### Verification code not working
- Ensure code is entered correctly (6 digits)
- Code expires after 1 hour
- Request new code if expired
- Check Supabase auth logs
- As a fallback, click the confirmation link in the email

### Email link not working
- The email contains both a code AND a link
- **Recommended**: Use the 6-digit code (more reliable)
- If clicking the link, ensure you're accessing the app URL (not localhost)
- The link opens `/auth/callback` which verifies and redirects automatically

### Stuck on onboarding
- Check browser console for errors
- Verify database RLS policies allow inserts
- Check if profile already exists for user
- Review network tab for failed requests

## Development Notes

- Authentication is now fully enabled (no mock users)
- Email verification is required before onboarding
- All data is saved to Supabase database
- RLS policies protect user data
- Auth state is managed globally via AuthContext
