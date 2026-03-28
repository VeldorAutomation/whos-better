/*
  # Create Direct Messages Table

  1. New Table
    - `direct_messages`
      - `id` (uuid, primary key) - Unique identifier for each message
      - `sender_id` (uuid, foreign key to users) - User who sent the message
      - `receiver_id` (uuid, foreign key to users) - User who receives the message
      - `content` (text) - Message content
      - `read` (boolean, default false) - Whether the message has been read
      - `created_at` (timestamptz, default now()) - When the message was sent

  2. Security
    - Enable RLS on direct_messages table
    - Add policy for users to view messages they sent or received
    - Add policy for users to send messages to their friends
    - Add policy for users to update read status on received messages

  3. Indexes
    - Add indexes for efficient message queries by sender and receiver
    - Add index for sorting by created_at
*/

-- Create direct_messages table
CREATE TABLE IF NOT EXISTS direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  receiver_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE direct_messages ENABLE ROW LEVEL SECURITY;

-- Users can view messages they sent or received
CREATE POLICY "Users can view their messages"
  ON direct_messages FOR SELECT
  TO authenticated
  USING (
    auth.uid() = sender_id OR auth.uid() = receiver_id
  );

-- Users can send messages to their friends
CREATE POLICY "Users can send messages to friends"
  ON direct_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM friendships
      WHERE status = 'accepted'
      AND (
        (requester_id = sender_id AND addressee_id = receiver_id) OR
        (addressee_id = sender_id AND requester_id = receiver_id)
      )
    )
  );

-- Users can update read status on received messages
CREATE POLICY "Users can mark received messages as read"
  ON direct_messages FOR UPDATE
  TO authenticated
  USING (auth.uid() = receiver_id)
  WITH CHECK (auth.uid() = receiver_id);

-- Create indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_direct_messages_sender ON direct_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_direct_messages_receiver ON direct_messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_direct_messages_created_at ON direct_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_direct_messages_conversation ON direct_messages(sender_id, receiver_id, created_at DESC);
