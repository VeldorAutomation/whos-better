/*
  # Create user preferences table

  1. New Tables
    - `user_preferences`
      - `user_id` (uuid, primary key, references profiles)
      - `theme` (text, default 'dark')
      - `language` (text, default 'en')
      - `units` (text, default 'imperial')
      - `notifications_enabled` (boolean, default true)
      - `account_visibility` (text, default 'public')
      - `friend_request_permissions` (text, default 'everyone')
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `user_preferences` table
    - Add policy for users to read their own preferences
    - Add policy for users to update their own preferences
*/

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id uuid PRIMARY KEY REFERENCES profiles(user_id) ON DELETE CASCADE,
  theme text DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  language text DEFAULT 'en',
  units text DEFAULT 'imperial' CHECK (units IN ('metric', 'imperial')),
  notifications_enabled boolean DEFAULT true,
  account_visibility text DEFAULT 'public' CHECK (account_visibility IN ('public', 'friends', 'private')),
  friend_request_permissions text DEFAULT 'everyone' CHECK (friend_request_permissions IN ('everyone', 'friends_of_friends', 'none')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own preferences"
  ON user_preferences
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own preferences"
  ON user_preferences
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own preferences"
  ON user_preferences
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

INSERT INTO user_preferences (user_id)
SELECT user_id FROM profiles
WHERE user_id NOT IN (SELECT user_id FROM user_preferences);