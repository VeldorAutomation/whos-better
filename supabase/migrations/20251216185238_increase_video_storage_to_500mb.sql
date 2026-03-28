/*
  # Increase Video Storage Limit to 500MB

  1. Changes
    - Update training-videos bucket to allow 500MB file uploads
    - Update meal-photos bucket to allow 100MB file uploads
    - Enables users to upload longer and higher quality videos
    
  2. Security
    - Maintains existing RLS policies
    - Only increases file size limits
*/

UPDATE storage.buckets
SET file_size_limit = 524288000
WHERE id = 'training-videos';

UPDATE storage.buckets
SET file_size_limit = 104857600
WHERE id = 'meal-photos';
