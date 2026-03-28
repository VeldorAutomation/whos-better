/*
  # Move pg_trgm Extension to Extensions Schema

  ## Changes
    - Create extensions schema if it doesn't exist
    - Move pg_trgm extension from public schema to extensions schema
    - Grant usage on extensions schema to authenticated and anon roles
    - Update search_profiles_fuzzy function to use extension from new location

  ## Security Improvements
    - Keeps extensions separate from application tables
    - Follows PostgreSQL best practices
    - Maintains clean schema organization
*/

-- Create extensions schema if it doesn't exist
CREATE SCHEMA IF NOT EXISTS extensions;

-- Move pg_trgm extension to extensions schema
ALTER EXTENSION pg_trgm SET SCHEMA extensions;

-- Grant usage on extensions schema to authenticated and anon roles
GRANT USAGE ON SCHEMA extensions TO authenticated, anon;

-- Update search_profiles_fuzzy function to include extensions schema in search path
CREATE OR REPLACE FUNCTION search_profiles_fuzzy(search_term text)
RETURNS TABLE (
  user_id uuid,
  username text,
  avatar_url text,
  similarity real
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
  SELECT
    p.user_id,
    p.username,
    p.avatar_url,
    similarity(p.username, search_term) as sim
  FROM profiles p
  WHERE p.username % search_term
  ORDER BY sim DESC
  LIMIT 20;
$$;
