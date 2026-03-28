/*
  # Add Delete Policies for Messages and Challenges

  1. Changes
    - Add DELETE policy for direct_messages (users can delete their own messages)
    - Add DELETE policy for group_messages (users can delete their own messages)
    - Add DELETE policy for challenges (users can delete challenges they created)

  2. Security
    - Users can only delete messages they sent
    - Users can only delete challenges they created
    - All policies are restrictive and check ownership
*/

-- Allow users to delete their own direct messages
CREATE POLICY "Users can delete own direct messages"
  ON direct_messages
  FOR DELETE
  TO authenticated
  USING (auth.uid() = sender_id);

-- Allow users to delete their own group messages
CREATE POLICY "Users can delete own group messages"
  ON group_messages
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Allow users to delete challenges they created
CREATE POLICY "Users can delete challenges they created"
  ON challenges
  FOR DELETE
  TO authenticated
  USING (auth.uid() = created_by);
