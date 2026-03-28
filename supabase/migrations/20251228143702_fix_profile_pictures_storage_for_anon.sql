/*
  # Fix Profile Pictures Storage for Anonymous Users

  1. Changes
    - Drop existing restrictive policies on profile-pictures storage
    - Add permissive policies that allow anon and authenticated users to upload
    - Maintain public read access for all users
  
  2. Security
    - Allow anon and authenticated users to insert, update, and delete files
    - Anyone can view profile pictures (public read access)
*/

DROP POLICY IF EXISTS "Users can upload own profile picture" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own profile picture" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own profile picture" ON storage.objects;
DROP POLICY IF EXISTS "Public can view profile pictures" ON storage.objects;

CREATE POLICY "Anyone can upload profile pictures"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'profile-pictures');

CREATE POLICY "Anyone can update profile pictures"
  ON storage.objects
  FOR UPDATE
  TO anon, authenticated
  USING (bucket_id = 'profile-pictures');

CREATE POLICY "Anyone can delete profile pictures"
  ON storage.objects
  FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'profile-pictures');

CREATE POLICY "Anyone can view profile pictures"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated, public
  USING (bucket_id = 'profile-pictures');
