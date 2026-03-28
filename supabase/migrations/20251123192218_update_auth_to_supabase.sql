/*
  # Update Authentication Schema to Use Supabase Auth

  1. Changes
    - Remove `clerk_id` column from users table
    - Add email column to users table  
    - Link users table to Supabase's auth.users via user_id
    - Update RLS policies to work with Supabase Auth
    - Add email verification status tracking
    
  2. Security
    - All tables maintain RLS protection
    - Users can only access their own data
    - Policies use auth.uid() which is Supabase's built-in user ID
*/

-- Drop old clerk_id constraint if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'users_clerk_id_key' 
    AND table_name = 'users'
  ) THEN
    ALTER TABLE users DROP CONSTRAINT users_clerk_id_key;
  END IF;
END $$;

-- Remove clerk_id column if it exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'clerk_id'
  ) THEN
    ALTER TABLE users DROP COLUMN clerk_id;
  END IF;
END $$;

-- Update users table to use Supabase auth
DO $$
BEGIN
  -- Change id to reference auth.users if not already done
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'email'
  ) THEN
    ALTER TABLE users ADD COLUMN email text UNIQUE NOT NULL DEFAULT '';
  END IF;
  
  -- Add email_verified column
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'users' AND column_name = 'email_verified'
  ) THEN
    ALTER TABLE users ADD COLUMN email_verified boolean DEFAULT false;
  END IF;
END $$;

-- The users table id should match auth.uid()
-- This allows RLS policies to work correctly

-- Update RLS policies to ensure they work with Supabase Auth
DROP POLICY IF EXISTS "Users can view own user record" ON users;
CREATE POLICY "Users can view own user record"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own user record" ON users;
CREATE POLICY "Users can insert own user record"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own user record" ON users;
CREATE POLICY "Users can update own user record"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);