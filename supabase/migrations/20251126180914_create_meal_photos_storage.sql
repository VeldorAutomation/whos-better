/*
  # Create Storage Bucket for Meal Photos

  1. New Storage Bucket
    - `meal-photos` bucket for storing user meal images
    - Public bucket to allow direct URL access
    - 10MB file size limit

  2. Security
    - Enable RLS on storage.objects table
    - Authenticated users can upload their own photos
    - Anyone can read photos (needed for OpenAI API access)
    - Users can only delete their own photos
*/

-- Create the storage bucket for meal photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'meal-photos',
  'meal-photos',
  true,
  10485760, -- 10MB in bytes
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Policy: Allow authenticated users to upload their own photos
CREATE POLICY "Users can upload meal photos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'meal-photos' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Allow public read access (needed for OpenAI API)
CREATE POLICY "Anyone can view meal photos"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'meal-photos');

-- Policy: Users can update their own photos
CREATE POLICY "Users can update own meal photos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'meal-photos' AND
  auth.uid()::text = (storage.foldername(name))[1]
)
WITH CHECK (
  bucket_id = 'meal-photos' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Policy: Users can delete their own photos
CREATE POLICY "Users can delete own meal photos"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'meal-photos' AND
  auth.uid()::text = (storage.foldername(name))[1]
);
