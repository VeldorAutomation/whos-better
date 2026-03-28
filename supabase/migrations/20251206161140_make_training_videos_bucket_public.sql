/*
  # Make Training Videos Bucket Public

  1. Changes
    - Update the training-videos storage bucket to be public
    - This allows OpenAI Vision API to access the images for analysis
  
  2. Why This Is Needed
    - OpenAI's API needs to download images from a public URL
    - Private buckets require authentication which OpenAI can't provide
    - Making the bucket public allows OpenAI to analyze the workout images
  
  3. Security Notes
    - Files are still protected by RLS policies for insert/update/delete
    - Anyone with a direct URL can view images (needed for OpenAI)
    - Folder structure keeps files organized by user_id
*/

-- Update the training-videos bucket to be public
UPDATE storage.buckets
SET public = true
WHERE id = 'training-videos';
