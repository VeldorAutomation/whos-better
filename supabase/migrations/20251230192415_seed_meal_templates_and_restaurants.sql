/*
  # Seed Meal Templates and Restaurant Items

  ## Changes
  
  1. Add common meal templates for quick logging
  2. Add popular restaurant items from major chains
*/

-- Seed meal templates
INSERT INTO meal_templates (name, category, description, macros) VALUES
  ('Protein Shake', 'supplements', 'Standard whey protein shake with water', '{"kcal": 120, "protein": 25, "carbs": 3, "fat": 2}'),
  ('Chicken & Rice', 'meals', '6oz chicken breast with 1 cup white rice', '{"kcal": 450, "protein": 45, "carbs": 55, "fat": 5}'),
  ('Oatmeal with Berries', 'breakfast', '1 cup oatmeal with mixed berries', '{"kcal": 300, "protein": 10, "carbs": 54, "fat": 6}'),
  ('Greek Yogurt Bowl', 'snacks', 'Greek yogurt with honey and granola', '{"kcal": 250, "protein": 20, "carbs": 30, "fat": 7}'),
  ('Eggs and Toast', 'breakfast', '3 eggs with 2 slices whole wheat toast', '{"kcal": 400, "protein": 30, "carbs": 35, "fat": 18}'),
  ('Tuna Salad', 'meals', 'Tuna with mixed greens and olive oil', '{"kcal": 350, "protein": 35, "carbs": 10, "fat": 20}'),
  ('Salmon with Veggies', 'meals', '6oz salmon with roasted vegetables', '{"kcal": 500, "protein": 40, "carbs": 25, "fat": 28}'),
  ('Protein Bar', 'snacks', 'Standard protein bar', '{"kcal": 200, "protein": 20, "carbs": 22, "fat": 7}'),
  ('Banana & Peanut Butter', 'snacks', 'Medium banana with 2 tbsp peanut butter', '{"kcal": 290, "protein": 8, "carbs": 35, "fat": 16}'),
  ('Turkey Sandwich', 'meals', 'Turkey sandwich with whole wheat bread', '{"kcal": 380, "protein": 30, "carbs": 42, "fat": 10}')
ON CONFLICT DO NOTHING;

-- Seed restaurant items
INSERT INTO restaurant_items (restaurant_name, item_name, category, macros) VALUES
  ('Chipotle', 'Chicken Bowl (no rice, double chicken)', 'mexican', '{"kcal": 450, "protein": 60, "carbs": 15, "fat": 18}'),
  ('Chipotle', 'Chicken Burrito with Rice', 'mexican', '{"kcal": 800, "protein": 45, "carbs": 90, "fat": 25}'),
  ('Subway', '6" Turkey Breast Sub', 'sandwiches', '{"kcal": 280, "protein": 18, "carbs": 46, "fat": 3}'),
  ('Subway', 'Chicken & Bacon Ranch Sub (Footlong)', 'sandwiches', '{"kcal": 1140, "protein": 60, "carbs": 92, "fat": 54}'),
  ('McDonald''s', 'Egg McMuffin', 'breakfast', '{"kcal": 310, "protein": 17, "carbs": 30, "fat": 13}'),
  ('McDonald''s', 'Big Mac', 'burgers', '{"kcal": 550, "protein": 25, "carbs": 45, "fat": 30}'),
  ('Chick-fil-A', 'Grilled Chicken Sandwich', 'chicken', '{"kcal": 390, "protein": 29, "carbs": 44, "fat": 12}'),
  ('Chick-fil-A', 'Grilled Nuggets (12 count)', 'chicken', '{"kcal": 200, "protein": 38, "carbs": 3, "fat": 4}'),
  ('Starbucks', 'Egg White Bites', 'breakfast', '{"kcal": 170, "protein": 13, "carbs": 13, "fat": 7}'),
  ('Starbucks', 'Protein Box', 'meals', '{"kcal": 370, "protein": 20, "carbs": 37, "fat": 16}'),
  ('Panera Bread', 'Greek Salad with Chicken', 'salads', '{"kcal": 510, "protein": 37, "carbs": 22, "fat": 31}'),
  ('Panera Bread', 'Mediterranean Egg White Sandwich', 'breakfast', '{"kcal": 410, "protein": 23, "carbs": 42, "fat": 16}'),
  ('Five Guys', 'Little Hamburger', 'burgers', '{"kcal": 480, "protein": 26, "carbs": 39, "fat": 26}'),
  ('Five Guys', 'Regular Fries', 'sides', '{"kcal": 953, "protein": 13, "carbs": 131, "fat": 41}'),
  ('Taco Bell', 'Chicken Power Bowl', 'mexican', '{"kcal": 470, "protein": 26, "carbs": 51, "fat": 18}'),
  ('Shake Shack', 'ShackBurger', 'burgers', '{"kcal": 550, "protein": 30, "carbs": 38, "fat": 30}'),
  ('Sweetgreen', 'Harvest Bowl', 'salads', '{"kcal": 560, "protein": 12, "carbs": 65, "fat": 28}'),
  ('Sweetgreen', 'Chicken Pesto Parm Bowl', 'salads', '{"kcal": 660, "protein": 32, "carbs": 45, "fat": 38}')
ON CONFLICT DO NOTHING;
