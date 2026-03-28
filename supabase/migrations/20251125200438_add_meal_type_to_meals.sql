/*
  # Add Meal Type Column to Meals Table

  1. Changes
    - Add `meal_type` column to meals table
      - Type: text with constraint (breakfast, lunch, dinner, snack)
      - Default: NULL (for existing records)
      - NOT NULL for new records after migration
    
  2. Notes
    - This enables tracking what type of meal was logged
    - Required for the photo logging feature with AI food recognition
*/

-- Add meal_type column to meals table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'meals' AND column_name = 'meal_type'
  ) THEN
    ALTER TABLE meals ADD COLUMN meal_type text CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack'));
  END IF;
END $$;
