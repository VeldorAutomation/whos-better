/*
  # Advanced Meal Features

  ## New Tables
  
  1. **water_intake** - Track daily water consumption
    - `id` (uuid, primary key)
    - `user_id` (uuid, references users)
    - `amount_ml` (integer, water amount in milliliters)
    - `goal_ml` (integer, daily goal in milliliters)
    - `logged_date` (date)
    - `created_at` (timestamptz)

  2. **favorite_meals** - Save frequently eaten meals
    - `id` (uuid, primary key)
    - `user_id` (uuid, references users)
    - `name` (text)
    - `photo_url` (text, nullable)
    - `macros` (jsonb, nutritional information)
    - `created_at` (timestamptz)

  3. **meal_templates** - Pre-made common meals
    - `id` (uuid, primary key)
    - `name` (text)
    - `category` (text)
    - `description` (text, nullable)
    - `photo_url` (text, nullable)
    - `macros` (jsonb, nutritional information)
    - `is_public` (boolean, default true)
    - `created_at` (timestamptz)

  4. **recipes** - User-created recipes
    - `id` (uuid, primary key)
    - `user_id` (uuid, references users)
    - `name` (text)
    - `description` (text, nullable)
    - `servings` (integer)
    - `photo_url` (text, nullable)
    - `instructions` (text, nullable)
    - `total_macros` (jsonb)
    - `is_public` (boolean, default false)
    - `created_at` (timestamptz)

  5. **recipe_ingredients** - Ingredients for recipes
    - `id` (uuid, primary key)
    - `recipe_id` (uuid, references recipes)
    - `name` (text)
    - `amount` (text)
    - `macros` (jsonb, nullable)
    - `order_index` (integer)

  6. **restaurant_items** - Restaurant meal database
    - `id` (uuid, primary key)
    - `restaurant_name` (text)
    - `item_name` (text)
    - `category` (text, nullable)
    - `description` (text, nullable)
    - `macros` (jsonb)
    - `created_at` (timestamptz)

  7. **meal_plans** - Future meal planning
    - `id` (uuid, primary key)
    - `user_id` (uuid, references users)
    - `planned_date` (date)
    - `meal_type` (text)
    - `name` (text)
    - `macros` (jsonb)
    - `photo_url` (text, nullable)
    - `notes` (text, nullable)
    - `is_completed` (boolean, default false)
    - `created_at` (timestamptz)

  ## Modifications
  
  1. **meals** - Add notes column
    - `notes` (text, nullable)

  ## Security
  
  - Enable RLS on all new tables
  - Add policies for authenticated users to manage their own data
  - Allow public read access to meal_templates and restaurant_items
*/

-- Add notes column to existing meals table
ALTER TABLE meals ADD COLUMN IF NOT EXISTS notes text;

-- Create water_intake table
CREATE TABLE IF NOT EXISTS water_intake (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  amount_ml integer NOT NULL DEFAULT 0,
  goal_ml integer NOT NULL DEFAULT 2000,
  logged_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, logged_date)
);

ALTER TABLE water_intake ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own water intake"
  ON water_intake FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own water intake"
  ON water_intake FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own water intake"
  ON water_intake FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own water intake"
  ON water_intake FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create favorite_meals table
CREATE TABLE IF NOT EXISTS favorite_meals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  photo_url text,
  macros jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE favorite_meals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own favorites"
  ON favorite_meals FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own favorites"
  ON favorite_meals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own favorites"
  ON favorite_meals FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own favorites"
  ON favorite_meals FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create meal_templates table
CREATE TABLE IF NOT EXISTS meal_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL,
  description text,
  photo_url text,
  macros jsonb NOT NULL,
  is_public boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE meal_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view public templates"
  ON meal_templates FOR SELECT
  TO authenticated
  USING (is_public = true);

-- Create recipes table
CREATE TABLE IF NOT EXISTS recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  servings integer NOT NULL DEFAULT 1,
  photo_url text,
  instructions text,
  total_macros jsonb NOT NULL,
  is_public boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE recipes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own recipes"
  ON recipes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR is_public = true);

CREATE POLICY "Users can insert own recipes"
  ON recipes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own recipes"
  ON recipes FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own recipes"
  ON recipes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create recipe_ingredients table
CREATE TABLE IF NOT EXISTS recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid REFERENCES recipes(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  amount text NOT NULL,
  macros jsonb,
  order_index integer NOT NULL DEFAULT 0
);

ALTER TABLE recipe_ingredients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view ingredients of accessible recipes"
  ON recipe_ingredients FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM recipes
      WHERE recipes.id = recipe_ingredients.recipe_id
      AND (recipes.user_id = auth.uid() OR recipes.is_public = true)
    )
  );

CREATE POLICY "Users can insert ingredients for own recipes"
  ON recipe_ingredients FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM recipes
      WHERE recipes.id = recipe_ingredients.recipe_id
      AND recipes.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update ingredients of own recipes"
  ON recipe_ingredients FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM recipes
      WHERE recipes.id = recipe_ingredients.recipe_id
      AND recipes.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM recipes
      WHERE recipes.id = recipe_ingredients.recipe_id
      AND recipes.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete ingredients from own recipes"
  ON recipe_ingredients FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM recipes
      WHERE recipes.id = recipe_ingredients.recipe_id
      AND recipes.user_id = auth.uid()
    )
  );

-- Create restaurant_items table
CREATE TABLE IF NOT EXISTS restaurant_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_name text NOT NULL,
  item_name text NOT NULL,
  category text,
  description text,
  macros jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE restaurant_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view restaurant items"
  ON restaurant_items FOR SELECT
  TO authenticated
  USING (true);

-- Create meal_plans table
CREATE TABLE IF NOT EXISTS meal_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  planned_date date NOT NULL,
  meal_type text NOT NULL,
  name text NOT NULL,
  macros jsonb NOT NULL,
  photo_url text,
  notes text,
  is_completed boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE meal_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own meal plans"
  ON meal_plans FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own meal plans"
  ON meal_plans FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own meal plans"
  ON meal_plans FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own meal plans"
  ON meal_plans FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_water_intake_user_date ON water_intake(user_id, logged_date);
CREATE INDEX IF NOT EXISTS idx_favorite_meals_user ON favorite_meals(user_id);
CREATE INDEX IF NOT EXISTS idx_recipes_user ON recipes(user_id);
CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe ON recipe_ingredients(recipe_id);
CREATE INDEX IF NOT EXISTS idx_restaurant_items_search ON restaurant_items(restaurant_name, item_name);
CREATE INDEX IF NOT EXISTS idx_meal_plans_user_date ON meal_plans(user_id, planned_date);
