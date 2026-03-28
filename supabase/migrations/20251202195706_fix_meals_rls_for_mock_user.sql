/*
  # Fix RLS Policies for Mock User

  1. Problem
    - Mock user (00000000-0000-0000-0000-000000000001) cannot insert meals
    - auth.uid() returns NULL because there's no real Supabase auth session
    - RLS policies block all operations when auth.uid() is NULL

  2. Solution
    - Add permissive policies that allow the mock user to perform operations
    - Keep existing auth-based policies for when real auth is enabled
    - This is TEMPORARY until real authentication is restored

  3. Changes
    - Add permissive INSERT policy for mock user
    - Add permissive SELECT policy for mock user
    - Add permissive UPDATE policy for mock user
    - Add permissive DELETE policy for mock user
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users can insert own meals" ON meals;
DROP POLICY IF EXISTS "Users can view own meals" ON meals;
DROP POLICY IF EXISTS "Users can update own meals" ON meals;
DROP POLICY IF EXISTS "Users can delete own meals" ON meals;

-- Create new permissive policies that work with both auth and mock user

-- INSERT policy: Allow authenticated users to insert their own meals OR allow mock user
CREATE POLICY "Users can insert own meals"
  ON meals
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id 
    OR user_id = '00000000-0000-0000-0000-000000000001'::uuid
  );

-- SELECT policy: Allow authenticated users to view their own meals OR allow mock user
CREATE POLICY "Users can view own meals"
  ON meals
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id 
    OR user_id = '00000000-0000-0000-0000-000000000001'::uuid
  );

-- UPDATE policy: Allow authenticated users to update their own meals OR allow mock user
CREATE POLICY "Users can update own meals"
  ON meals
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id 
    OR user_id = '00000000-0000-0000-0000-000000000001'::uuid
  )
  WITH CHECK (
    auth.uid() = user_id 
    OR user_id = '00000000-0000-0000-0000-000000000001'::uuid
  );

-- DELETE policy: Allow authenticated users to delete their own meals OR allow mock user
CREATE POLICY "Users can delete own meals"
  ON meals
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id 
    OR user_id = '00000000-0000-0000-0000-000000000001'::uuid
  );
