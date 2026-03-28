/*
  # Add Missing Foreign Key Indexes

  ## Changes
    - Add index on `challenge_participants.user_id`
    - Add index on `challenge_progress_updates.user_id`
    - Add index on `challenges.created_by`
    - Add index on `group_messages.proof_id`
    - Add index on `group_messages.user_id`
    - Add index on `groups.owner_id`
    - Add index on `proofs.daily_goal_instance_id`
    - Add index on `proofs.goal_id`
    - Add index on `user_achievements.achievement_id`

  ## Benefits
    - Improves query performance for joins
    - Optimizes foreign key lookups
    - Reduces database load
*/

-- Challenge-related indexes
CREATE INDEX IF NOT EXISTS idx_challenge_participants_user_id 
  ON challenge_participants(user_id);

CREATE INDEX IF NOT EXISTS idx_challenge_progress_updates_user_id 
  ON challenge_progress_updates(user_id);

CREATE INDEX IF NOT EXISTS idx_challenges_created_by 
  ON challenges(created_by);

-- Group-related indexes
CREATE INDEX IF NOT EXISTS idx_group_messages_proof_id 
  ON group_messages(proof_id);

CREATE INDEX IF NOT EXISTS idx_group_messages_user_id 
  ON group_messages(user_id);

CREATE INDEX IF NOT EXISTS idx_groups_owner_id 
  ON groups(owner_id);

-- Proof-related indexes
CREATE INDEX IF NOT EXISTS idx_proofs_daily_goal_instance_id 
  ON proofs(daily_goal_instance_id);

CREATE INDEX IF NOT EXISTS idx_proofs_goal_id 
  ON proofs(goal_id);

-- Achievement-related indexes
CREATE INDEX IF NOT EXISTS idx_user_achievements_achievement_id 
  ON user_achievements(achievement_id);
