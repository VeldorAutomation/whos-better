/*
  # Create Nutrition Goals Table

  1. New Tables
    - `nutrition_goals`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to users, unique)
      - `goal_type` (text) - bulk, cut, maintain, custom
      - `daily_calories` (integer) - target daily calorie intake
      - `daily_protein` (integer) - target daily protein in grams
      - `daily_carbs` (integer) - target daily carbohydrates in grams
      - `daily_fat` (integer) - target daily fat in grams
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `nutrition_goals` table
    - Add policies for authenticated users to:
      - Read their own nutrition goals
      - Insert their own nutrition goals
      - Update their own nutrition goals
      - Delete their own nutrition goals

  3. Notes
    - Each user can have only one active nutrition goal (enforced by unique constraint)
    - Goals can be updated at any time
    - Default values ensure all fields are positive integers
*/

-- Create nutrition_goals table
CREATE TABLE IF NOT EXISTS nutrition_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  goal_type text NOT NULL CHECK (goal_type IN ('bulk', 'cut', 'maintain', 'custom')),
  daily_calories integer NOT NULL CHECK (daily_calories > 0),
  daily_protein integer NOT NULL CHECK (daily_protein > 0),
  daily_carbs integer NOT NULL CHECK (daily_carbs > 0),
  daily_fat integer NOT NULL CHECK (daily_fat > 0),
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE nutrition_goals ENABLE ROW LEVEL SECURITY;

-- Policy: Users can read their own nutrition goals
CREATE POLICY "Users can read own nutrition goals"
  ON nutrition_goals
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own nutrition goals
CREATE POLICY "Users can insert own nutrition goals"
  ON nutrition_goals
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own nutrition goals
CREATE POLICY "Users can update own nutrition goals"
  ON nutrition_goals
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can delete their own nutrition goals
CREATE POLICY "Users can delete own nutrition goals"
  ON nutrition_goals
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create index on user_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_nutrition_goals_user_id ON nutrition_goals(user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_nutrition_goals_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS set_nutrition_goals_updated_at ON nutrition_goals;
CREATE TRIGGER set_nutrition_goals_updated_at
  BEFORE UPDATE ON nutrition_goals
  FOR EACH ROW
  EXECUTE FUNCTION update_nutrition_goals_updated_at();
