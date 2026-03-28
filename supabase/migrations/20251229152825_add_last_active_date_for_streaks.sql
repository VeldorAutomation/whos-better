/*
  # Add Last Active Date for Streak Tracking

  1. Changes
    - Add `last_active_date` column to `profiles` table
    - This tracks the last date a user completed any goal
    - Used to calculate consecutive day streaks

  2. Notes
    - Date is stored as DATE type (not timestamp) for daily comparison
    - Defaults to NULL for new profiles
    - Will be updated when user completes their first goal of the day
*/

-- Add last_active_date column to profiles table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'last_active_date'
  ) THEN
    ALTER TABLE profiles ADD COLUMN last_active_date date;
  END IF;
END $$;
