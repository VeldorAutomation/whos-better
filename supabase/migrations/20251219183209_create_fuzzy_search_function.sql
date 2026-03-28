/*
  # Create fuzzy search function for profiles
  
  1. Function
    - search_profiles_fuzzy: Searches profiles with fuzzy matching
    - Uses pg_trgm similarity for typo tolerance
    - Returns profiles sorted by relevance
  
  2. Search Strategy
    - Exact matches (highest priority)
    - Starts with query (high priority)
    - Contains query anywhere (medium priority)
    - Similar usernames based on trigram similarity (lower priority)
    - All results sorted by similarity score
  
  3. Security
    - Excludes the current user from results
    - Returns top 20 matches
*/

CREATE OR REPLACE FUNCTION search_profiles_fuzzy(
  search_term text,
  current_user_id uuid
)
RETURNS TABLE (
  user_id uuid,
  username text,
  similarity_score real
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.user_id,
    p.username,
    CASE 
      WHEN LOWER(p.username) = LOWER(search_term) THEN 1.0
      WHEN LOWER(p.username) LIKE LOWER(search_term) || '%' THEN 0.9
      WHEN LOWER(p.username) LIKE '%' || LOWER(search_term) || '%' THEN 0.8
      ELSE similarity(p.username, search_term)
    END::real AS similarity_score
  FROM profiles p
  WHERE p.user_id != current_user_id
    AND (
      LOWER(p.username) LIKE '%' || LOWER(search_term) || '%'
      OR similarity(p.username, search_term) > 0.3
    )
  ORDER BY similarity_score DESC, p.username ASC
  LIMIT 20;
END;
$$ LANGUAGE plpgsql;