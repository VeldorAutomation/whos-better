/*
  # Add Haptic Feedback Preference

  1. Changes
    - Add haptic_enabled column to user_preferences table
    - Default to true for better UX
    
  2. Notes
    - Users can disable haptic feedback in preferences if they prefer
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'user_preferences' AND column_name = 'haptic_enabled'
  ) THEN
    ALTER TABLE user_preferences ADD COLUMN haptic_enabled boolean DEFAULT true NOT NULL;
  END IF;
END $$;
