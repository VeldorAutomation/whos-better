/*
  # Create Chat Media Storage Bucket

  1. New Storage Buckets
    - `chat-media` - Public bucket for storing chat images and videos

  2. Security
    - Public access for viewing
    - Authenticated users can upload
    - Users can upload files up to 100MB
    - Allowed file types: images and videos
*/

-- Create chat-media bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'chat-media',
  'chat-media',
  true,
  104857600,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm']
)
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public access for chat media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload chat media" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own chat media" ON storage.objects;

-- Allow anyone to view files
CREATE POLICY "Public access for chat media"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'chat-media');

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload chat media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'chat-media');

-- Allow users to delete their own files
CREATE POLICY "Users can delete own chat media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'chat-media' AND (storage.foldername(name))[1] = auth.uid()::text);
