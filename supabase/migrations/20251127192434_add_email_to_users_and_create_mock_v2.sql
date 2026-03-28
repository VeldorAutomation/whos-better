/*
  # Add Email to Users Table and Create Mock User

  1. Changes
    - Ensure email column exists in users table
    - Insert mock user with ID 00000000-0000-0000-0000-000000000001
    - Insert mock profile for the user

  2. Notes
    - TEMPORARY: Remove this mock user when auth is re-enabled
    - The user ID matches what's used in AuthContext.tsx mock data
*/

-- Add email column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'email'
  ) THEN
    ALTER TABLE users ADD COLUMN email text;
  END IF;
END $$;

-- Insert mock user if it doesn't exist
INSERT INTO users (id, email, email_verified, created_at)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'test@example.com',
  true,
  now()
)
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  email_verified = EXCLUDED.email_verified;

-- Insert mock profile if it doesn't exist
INSERT INTO profiles (user_id, username, avatar_url, league, title, level, total_xp, streak_days, streak_boost, timezone, settings, created_at)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'TestUser',
  null,
  'Bronze',
  null,
  1,
  0,
  0,
  0,
  'UTC',
  '{}'::jsonb,
  now()
)
ON CONFLICT (user_id) DO UPDATE SET
  username = EXCLUDED.username,
  league = EXCLUDED.league;
