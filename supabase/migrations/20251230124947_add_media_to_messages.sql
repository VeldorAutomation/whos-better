/*
  # Add Media Support to Messages

  1. Changes
    - Add `image_url` column to `direct_messages` table
    - Add `video_url` column to `direct_messages` table
    - Add `image_url` column to `group_messages` table
    - Add `video_url` column to `group_messages` table
    - Add `media_type` column to track the type of media (null, 'image', or 'video')

  2. Notes
    - Media fields are optional (nullable)
    - Messages can have either text, media, or both
*/

-- Add media columns to direct_messages
ALTER TABLE direct_messages ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE direct_messages ADD COLUMN IF NOT EXISTS video_url text;
ALTER TABLE direct_messages ADD COLUMN IF NOT EXISTS media_type text CHECK (media_type IN ('image', 'video'));

-- Add media columns to group_messages
ALTER TABLE group_messages ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE group_messages ADD COLUMN IF NOT EXISTS video_url text;
ALTER TABLE group_messages ADD COLUMN IF NOT EXISTS media_type text CHECK (media_type IN ('image', 'video'));
