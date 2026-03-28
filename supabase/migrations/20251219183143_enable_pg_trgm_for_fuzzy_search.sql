/*
  # Enable pg_trgm extension for fuzzy search
  
  1. Changes
    - Enables pg_trgm extension for trigram-based similarity search
    - Creates GIN index on profiles.username for faster fuzzy search
    - Adds similarity operator support for better search suggestions
  
  2. Purpose
    - Enable fuzzy search to handle typos and spelling variations
    - Improve friend search with similarity-based suggestions
*/

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS profiles_username_trgm_idx ON profiles USING gin (username gin_trgm_ops);