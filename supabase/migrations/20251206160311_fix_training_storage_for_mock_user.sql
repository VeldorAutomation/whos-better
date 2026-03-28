/*
  # Fix Training Storage Policies for Mock User

  1. Changes
    - Drop existing restrictive RLS policies on training-videos storage bucket
    - Add permissive policies that allow anon users to upload/read/update/delete
    - This enables the mock user setup to work with training media uploads
  
  2. Security Notes
    - In production, these policies should be updated to use proper authentication
    - For development/testing with mock users, these permissive policies are needed
    - Files are still organized by user_id in folder structure
*/

-- Drop existing restrictive storage policies for training-videos
DROP POLICY IF EXISTS "Users can upload own training media" ON storage.objects;
DROP POLICY IF EXISTS "Users can read own training media" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own training media" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own training media" ON storage.objects;

-- Create permissive policies for training-videos bucket (works with mock users)
CREATE POLICY "Allow anon upload to training-videos"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'training-videos');

CREATE POLICY "Allow anon read from training-videos"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'training-videos');

CREATE POLICY "Allow anon update in training-videos"
  ON storage.objects
  FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'training-videos');

CREATE POLICY "Allow anon delete from training-videos"
  ON storage.objects
  FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'training-videos');
