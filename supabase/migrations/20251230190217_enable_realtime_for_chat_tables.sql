/*
  # Enable Real-time for Chat Tables

  1. Configuration
    - Enable replica identity FULL for direct_messages table
    - Enable replica identity FULL for group_messages table
    - This allows real-time subscriptions to receive all column values on INSERT events

  2. Purpose
    - Ensures real-time chat functionality works seamlessly
    - Allows both users in a chat to see messages appear instantly
*/

-- Enable replica identity FULL for direct_messages
ALTER TABLE direct_messages REPLICA IDENTITY FULL;

-- Enable replica identity FULL for group_messages
ALTER TABLE group_messages REPLICA IDENTITY FULL;
