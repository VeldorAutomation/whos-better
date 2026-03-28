/*
  # Fix Infinite Recursion Between groups and group_members

  1. Changes
    - Drop and recreate group_members policies to only check direct ownership
    - Keep groups policy that checks group_members (no cycle since group_members won't check back)

  2. Security
    - Users can view their own group_members records (user_id = auth.uid())
    - Users can view groups they're members of (via group_members check)
    - No circular dependencies
*/

-- Drop all group_members policies
DROP POLICY IF EXISTS "Users can view group memberships" ON group_members;
DROP POLICY IF EXISTS "Group owners can add members" ON group_members;
DROP POLICY IF EXISTS "Users can leave groups" ON group_members;

-- Create simple, non-recursive group_members policies
CREATE POLICY "Users can view their own memberships"
  ON group_members FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Group owners can add members v2"
  ON group_members FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM groups
      WHERE groups.id = group_members.group_id
      AND groups.owner_id = auth.uid()
    )
  );

CREATE POLICY "Users can leave groups v2"
  ON group_members FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
