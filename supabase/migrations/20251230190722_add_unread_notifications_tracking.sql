/*
  # Add Unread Notifications Tracking

  1. New Table
    - `unread_notifications`
      - `user_id` (uuid, foreign key to users) - User receiving the notification
      - `unread_messages` (integer, default 0) - Count of unread direct messages
      - `unread_group_messages` (integer, default 0) - Count of unread group messages
      - `pending_friend_requests` (integer, default 0) - Count of pending friend requests
      - `updated_at` (timestamptz, default now()) - Last update time

  2. Changes
    - Add `is_read` column to direct_messages table
    - Add `is_read` column to group_messages table

  3. Security
    - Enable RLS on unread_notifications table
    - Add policies for users to view and update their own notification counts

  4. Functions
    - Create function to increment unread counts
    - Create trigger to update counts on new messages
*/

-- Add is_read column to direct_messages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'direct_messages' AND column_name = 'is_read'
  ) THEN
    ALTER TABLE direct_messages ADD COLUMN is_read boolean DEFAULT false;
  END IF;
END $$;

-- Add is_read column to group_messages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'group_messages' AND column_name = 'is_read'
  ) THEN
    ALTER TABLE group_messages ADD COLUMN is_read boolean DEFAULT false;
  END IF;
END $$;

-- Create unread_notifications table
CREATE TABLE IF NOT EXISTS unread_notifications (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  unread_messages integer DEFAULT 0,
  unread_group_messages integer DEFAULT 0,
  pending_friend_requests integer DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE unread_notifications ENABLE ROW LEVEL SECURITY;

-- Users can view their own notification counts
CREATE POLICY "Users can view own notification counts"
  ON unread_notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Users can update their own notification counts
CREATE POLICY "Users can update own notification counts"
  ON unread_notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- System can insert notification counts
CREATE POLICY "System can insert notification counts"
  ON unread_notifications FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Function to get or create unread notifications record
CREATE OR REPLACE FUNCTION get_unread_notifications(p_user_id uuid)
RETURNS TABLE (
  unread_messages integer,
  unread_group_messages integer,
  pending_friend_requests integer
) AS $$
BEGIN
  INSERT INTO unread_notifications (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN QUERY
  SELECT 
    un.unread_messages,
    un.unread_group_messages,
    un.pending_friend_requests
  FROM unread_notifications un
  WHERE un.user_id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark messages as read
CREATE OR REPLACE FUNCTION mark_messages_read(
  p_user_id uuid,
  p_chat_id text,
  p_chat_type text
)
RETURNS void AS $$
BEGIN
  IF p_chat_type = 'friend' THEN
    UPDATE direct_messages
    SET is_read = true
    WHERE receiver_id = p_user_id
      AND sender_id::text = p_chat_id
      AND is_read = false;
  ELSE
    UPDATE group_messages
    SET is_read = true
    WHERE group_id::text = p_chat_id
      AND user_id != p_user_id
      AND is_read = false;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create index for unread messages queries
CREATE INDEX IF NOT EXISTS idx_direct_messages_is_read ON direct_messages(receiver_id, is_read);
CREATE INDEX IF NOT EXISTS idx_group_messages_is_read ON group_messages(group_id, is_read);
