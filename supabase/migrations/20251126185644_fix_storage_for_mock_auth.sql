/*
  # Fix Storage Policies for Mock Auth Development

  1. Changes
    - Temporarily allow anon/public uploads to meal-photos bucket
    - This enables photo upload during development while auth is bypassed
    - IMPORTANT: When auth is re-enabled, remove these policies and use authenticated-only policies

  2. Security Note
    - This is a TEMPORARY development configuration
    - In production, only authenticated users should upload photos
    - The storage path still uses user IDs for organization
*/

-- Drop the existing authenticated-only insert policy
DROP POLICY IF EXISTS "Users can upload meal photos" ON storage.objects;

-- Create a new policy that allows anon/public uploads for development
-- This matches the mock auth setup where users aren't actually authenticated
CREATE POLICY "Allow uploads for development"
ON storage.objects
FOR INSERT
TO anon, public
WITH CHECK (bucket_id = 'meal-photos');

-- Keep the public read policy as-is (already allows public access)
-- Keep the update/delete policies for when auth is re-enabled