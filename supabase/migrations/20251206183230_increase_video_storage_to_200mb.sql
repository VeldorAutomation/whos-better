/*
  # Increase Video Storage Limit to 200MB

  1. Changes
    - Update training-videos bucket to allow larger file uploads (up to 200MB)
    - Enables users to upload longer workout videos
    
  2. Security
    - Maintains existing RLS policies
    - Only increases file size limits
*/

UPDATE storage.buckets
SET file_size_limit = 209715200
WHERE id = 'training-videos';
