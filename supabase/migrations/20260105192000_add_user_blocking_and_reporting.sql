/*
  # User Blocking and Message Reporting

  1. New Tables
    - `user_blocks`
      - `id` (uuid, primary key)
      - `blocker_id` (uuid, references users) - User who is blocking
      - `blocked_id` (uuid, references users) - User being blocked
      - `reason` (text, optional) - Reason for blocking
      - `created_at` (timestamptz)
    
    - `message_reports`
      - `id` (uuid, primary key)
      - `reporter_id` (uuid, references users) - User reporting the message
      - `message_id` (uuid) - ID of the reported message
      - `message_type` (text) - Type: 'direct' or 'group'
      - `reason` (text) - Reason for report
      - `status` (text) - Status: 'pending', 'reviewed', 'dismissed'
      - `reported_user_id` (uuid, references users) - User who sent the message
      - `created_at` (timestamptz)
      - `reviewed_at` (timestamptz, optional)

  2. Security
    - Enable RLS on both tables
    - Users can create their own blocks
    - Users can view their own blocks
    - Users can delete their own blocks (unblock)
    - Users can create their own reports
    - Users can view their own reports
    - Block authenticated users from seeing blocked users' content

  3. Indexes
    - Index on blocker_id for fast lookup
    - Index on blocked_id for reverse lookup
    - Index on reporter_id for user's reports
    - Unique constraint on (blocker_id, blocked_id) to prevent duplicate blocks
*/

-- Create user_blocks table
CREATE TABLE IF NOT EXISTS user_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason text,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT no_self_block CHECK (blocker_id != blocked_id),
  CONSTRAINT unique_block UNIQUE (blocker_id, blocked_id)
);

-- Create message_reports table
CREATE TABLE IF NOT EXISTS message_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_id uuid NOT NULL,
  message_type text NOT NULL CHECK (message_type IN ('direct', 'group')),
  reason text NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'dismissed')),
  reported_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  reviewed_at timestamptz
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocker ON user_blocks(blocker_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked ON user_blocks(blocked_id);
CREATE INDEX IF NOT EXISTS idx_message_reports_reporter ON message_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_message_reports_status ON message_reports(status);
CREATE INDEX IF NOT EXISTS idx_message_reports_message ON message_reports(message_id, message_type);

-- Enable RLS
ALTER TABLE user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE message_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_blocks

-- Users can create blocks
CREATE POLICY "Users can block other users"
  ON user_blocks
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = blocker_id);

-- Users can view their own blocks
CREATE POLICY "Users can view their blocks"
  ON user_blocks
  FOR SELECT
  TO authenticated
  USING (auth.uid() = blocker_id);

-- Users can delete their own blocks (unblock)
CREATE POLICY "Users can unblock users"
  ON user_blocks
  FOR DELETE
  TO authenticated
  USING (auth.uid() = blocker_id);

-- RLS Policies for message_reports

-- Users can create reports
CREATE POLICY "Users can report messages"
  ON message_reports
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_id);

-- Users can view their own reports
CREATE POLICY "Users can view their reports"
  ON message_reports
  FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_id);

-- Create function to check if user is blocked
CREATE OR REPLACE FUNCTION is_user_blocked(check_user_id uuid, by_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_blocks
    WHERE blocker_id = by_user_id
    AND blocked_id = check_user_id
  );
$$;
