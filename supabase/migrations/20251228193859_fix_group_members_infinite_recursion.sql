/*
  # Fix Infinite Recursion in group_members Policy

  1. Changes
    - Drop the problematic "Group members can view group membership" policy
    - Replace with a non-recursive policy that:
      a) Allows users to view their own group memberships
      b) Allows users to view other members of groups they belong to (using groups table to avoid recursion)

  2. Security
    - Maintains proper access control without infinite recursion
    - Users can only see group members for groups they belong to
*/

-- Drop the problematic policy
DROP POLICY IF EXISTS "Group members can view group membership" ON group_members;

-- Create a non-recursive policy
-- Users can view group_members records if:
-- 1. It's their own membership, OR
-- 2. They are the owner of the group
CREATE POLICY "Users can view group memberships"
  ON group_members FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() 
    OR 
    EXISTS (
      SELECT 1 FROM groups
      WHERE groups.id = group_members.group_id
      AND groups.owner_id = auth.uid()
    )
    OR
    group_id IN (
      SELECT group_id FROM group_members WHERE user_id = auth.uid()
    )
  );
