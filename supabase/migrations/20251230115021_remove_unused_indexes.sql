/*
  # Remove Unused Indexes

  ## Changes
    Remove indexes that have not been used to improve write performance and reduce maintenance overhead

  ## Indexes Removed
    - profiles_username_trgm_idx (trigram index on username)
    - idx_profiles_push_token
    - idx_proofs_user_id (covered by primary user queries)
    - idx_group_messages_group_id (covered by other indexes)
    - idx_group_members_group_id (covered by other indexes)
    - idx_direct_messages_sender
    - idx_direct_messages_receiver
    - idx_training_goals_user_id
    - idx_training_goals_workout_type
    - idx_training_sessions_workout_type
    - idx_training_sessions_category
    - idx_challenges_status

  ## Note
    Foreign key indexes added in previous migrations are kept as they prevent performance issues
    even if they haven't been used yet.
*/

-- Remove trigram index (search function uses different approach)
DROP INDEX IF EXISTS profiles_username_trgm_idx;

-- Remove unused profile indexes
DROP INDEX IF EXISTS idx_profiles_push_token;

-- Remove unused proofs index (user_id queries are covered by other indexes)
DROP INDEX IF EXISTS idx_proofs_user_id;

-- Remove unused group message indexes
DROP INDEX IF EXISTS idx_group_messages_group_id;

-- Remove unused group member indexes
DROP INDEX IF EXISTS idx_group_members_group_id;

-- Remove unused direct message indexes
DROP INDEX IF EXISTS idx_direct_messages_sender;
DROP INDEX IF EXISTS idx_direct_messages_receiver;

-- Remove unused training indexes
DROP INDEX IF EXISTS idx_training_goals_user_id;
DROP INDEX IF EXISTS idx_training_goals_workout_type;
DROP INDEX IF EXISTS idx_training_sessions_workout_type;
DROP INDEX IF EXISTS idx_training_sessions_category;

-- Remove unused challenge indexes
DROP INDEX IF EXISTS idx_challenges_status;
