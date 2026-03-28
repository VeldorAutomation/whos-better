/*
  # Create User Account Deletion Function
  
  1. Purpose
    - Provides a safe and comprehensive way to delete a user account and all associated data
    - Ensures data integrity by deleting in the correct order to avoid foreign key violations
    - Handles all user-related data across all tables
  
  2. Data Deletion Order
    - User achievements and notifications (dependent data)
    - Social features: messages, friendships, group memberships, challenge participations
    - Fitness data: meals, meal photos, training sessions, training videos
    - Goals and preferences
    - Subscription data
    - Storage buckets (profile pictures, meal photos, training videos)
    - Finally, the user profile record
  
  3. Security
    - Function is SECURITY DEFINER to bypass RLS for complete deletion
    - Only the authenticated user can delete their own account
    - Verifies the requesting user matches the user to be deleted
  
  4. Usage
    - Called from the app: SELECT delete_user_account('user-id');
    - Returns true on success, raises exception on error
*/

CREATE OR REPLACE FUNCTION delete_user_account(user_id_to_delete TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requesting_user_id TEXT;
BEGIN
  requesting_user_id := auth.uid()::TEXT;
  
  IF requesting_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  IF requesting_user_id != user_id_to_delete THEN
    RAISE EXCEPTION 'Cannot delete another user account';
  END IF;
  
  DELETE FROM user_achievements WHERE user_id = user_id_to_delete;
  
  DELETE FROM notifications WHERE user_id = user_id_to_delete OR sender_id = user_id_to_delete;
  
  DELETE FROM direct_messages WHERE sender_id = user_id_to_delete OR receiver_id = user_id_to_delete;
  
  DELETE FROM friendships 
  WHERE user_id = user_id_to_delete OR friend_id = user_id_to_delete;
  
  DELETE FROM challenge_participants WHERE user_id = user_id_to_delete;
  
  DELETE FROM challenges WHERE created_by = user_id_to_delete;
  
  DELETE FROM group_members WHERE user_id = user_id_to_delete;
  
  DELETE FROM groups WHERE created_by = user_id_to_delete;
  
  DELETE FROM meals WHERE user_id = user_id_to_delete;
  
  DELETE FROM training_sessions WHERE user_id = user_id_to_delete;
  
  DELETE FROM nutrition_goals WHERE user_id = user_id_to_delete;
  
  DELETE FROM user_preferences WHERE user_id = user_id_to_delete;
  
  DELETE FROM stripe_subscriptions 
  WHERE customer_id IN (
    SELECT customer_id FROM stripe_customers WHERE user_id = user_id_to_delete
  );
  
  DELETE FROM stripe_customers WHERE user_id = user_id_to_delete;
  
  DELETE FROM storage.objects 
  WHERE bucket_id = 'profile-pictures' 
  AND name LIKE user_id_to_delete || '/%';
  
  DELETE FROM storage.objects 
  WHERE bucket_id = 'meal-photos' 
  AND name LIKE user_id_to_delete || '/%';
  
  DELETE FROM storage.objects 
  WHERE bucket_id = 'training-videos' 
  AND name LIKE user_id_to_delete || '/%';
  
  DELETE FROM storage.objects 
  WHERE bucket_id = 'chat-media' 
  AND name LIKE user_id_to_delete || '/%';
  
  DELETE FROM users WHERE user_id = user_id_to_delete;
  
  RETURN TRUE;
  
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to delete user account: %', SQLERRM;
END;
$$;

COMMENT ON FUNCTION delete_user_account IS 'Safely deletes a user account and all associated data. Can only be called by the user themselves.';
