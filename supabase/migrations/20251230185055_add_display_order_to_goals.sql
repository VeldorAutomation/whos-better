/*
  # Add display_order to goals table

  1. Changes
    - Add display_order column to goals table for drag-and-drop reordering
    - Set default values based on created_at order
    - Add index for better query performance
    
  2. Notes
    - Existing goals will be ordered by creation date
    - New goals will default to the end of the list
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'goals' AND column_name = 'display_order'
  ) THEN
    ALTER TABLE goals ADD COLUMN display_order integer DEFAULT 0 NOT NULL;
    
    UPDATE goals
    SET display_order = sub.row_num
    FROM (
      SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at) as row_num
      FROM goals
    ) sub
    WHERE goals.id = sub.id;
    
    CREATE INDEX IF NOT EXISTS idx_goals_display_order ON goals(user_id, display_order);
  END IF;
END $$;
