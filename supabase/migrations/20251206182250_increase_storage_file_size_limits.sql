/*
  # Increase Storage File Size Limits

  1. Changes
    - Update training-videos bucket to allow larger file uploads (up to 100MB)
    - This enables users to upload workout videos without size restrictions
    
  2. Security
    - Maintains existing RLS policies
    - Only increases file size limits, no other changes
*/

UPDATE storage.buckets
SET file_size_limit = 104857600
WHERE id = 'training-videos';
