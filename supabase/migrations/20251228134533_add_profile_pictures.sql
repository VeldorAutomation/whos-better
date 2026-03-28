/*
  # Add Profile Pictures Support

  1. Changes
    - Add `profile_picture_url` column to `profiles` table to store the URL of uploaded profile pictures
  
  2. Notes
    - Column is nullable to support users without profile pictures (will show initials)
    - Storage bucket will be created separately for the actual image files
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'profile_picture_url'
  ) THEN
    ALTER TABLE profiles ADD COLUMN profile_picture_url text;
  END IF;
END $$;