/*
  # Allow users to view all profiles for friend search
  
  1. Changes
    - Adds RLS policy to allow authenticated users to view all profiles
    - This enables friend search functionality
  
  2. Security
    - Only authenticated users can view profiles
    - Users can still only update their own profile
    - Profile information (username, level, etc.) is public within the app
*/

CREATE POLICY "Authenticated users can view all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (true);