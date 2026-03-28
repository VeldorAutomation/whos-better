/*
  # Add Push Tokens to Profiles

  1. Changes
    - Add push_token column to profiles table
    - Add index for push token lookups
    - Allow users to update their own push tokens

  2. Security
    - Users can only update their own push tokens
*/

-- Add push_token column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'push_token'
  ) THEN
    ALTER TABLE profiles ADD COLUMN push_token text;
  END IF;
END $$;

-- Create index for push token lookups
CREATE INDEX IF NOT EXISTS idx_profiles_push_token ON profiles(push_token);

-- Add policy for users to update their own push tokens
DROP POLICY IF EXISTS "Users can update own push token" ON profiles;

CREATE POLICY "Users can update own push token"
  ON profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());