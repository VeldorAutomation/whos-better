/*
  # Optimize RLS Policies - Part 4 (Fixed)

  ## Changes
    Continue optimizing RLS policies to use `(select auth.uid())`

  ## Tables Updated
    - challenge_participants
    - challenge_progress_updates
    - challenges
    - stripe_customers (uses user_id)
    - stripe_subscriptions (uses customer_id -> stripe_customers.customer_id)
    - stripe_orders (uses customer_id -> stripe_customers.customer_id)
*/

-- CHALLENGE_PARTICIPANTS table
DROP POLICY IF EXISTS "Users can update their own participation" ON challenge_participants;
DROP POLICY IF EXISTS "Users can view participants of their challenges" ON challenge_participants;
DROP POLICY IF EXISTS "Users can view participants as participant" ON challenge_participants;

CREATE POLICY "Users can update their own participation"
  ON challenge_participants FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can view participants of their challenges"
  ON challenge_participants FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM challenges
      WHERE challenges.id = challenge_participants.challenge_id
      AND challenges.created_by = (select auth.uid())
    )
  );

CREATE POLICY "Users can view participants as participant"
  ON challenge_participants FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- CHALLENGE_PROGRESS_UPDATES table
DROP POLICY IF EXISTS "Users can view progress updates" ON challenge_progress_updates;
DROP POLICY IF EXISTS "Users can add their own progress" ON challenge_progress_updates;

CREATE POLICY "Users can view progress updates"
  ON challenge_progress_updates FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM challenge_participants
      WHERE challenge_participants.challenge_id = challenge_progress_updates.challenge_id
      AND challenge_participants.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Users can add their own progress"
  ON challenge_progress_updates FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- CHALLENGES table
DROP POLICY IF EXISTS "Users can view their own challenges" ON challenges;
DROP POLICY IF EXISTS "Authenticated users can create challenges" ON challenges;
DROP POLICY IF EXISTS "Challenge creators can update their challenges" ON challenges;

CREATE POLICY "Users can view their own challenges"
  ON challenges FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = created_by
    OR EXISTS (
      SELECT 1 FROM challenge_participants
      WHERE challenge_participants.challenge_id = challenges.id
      AND challenge_participants.user_id = (select auth.uid())
    )
  );

CREATE POLICY "Authenticated users can create challenges"
  ON challenges FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = created_by);

CREATE POLICY "Challenge creators can update their challenges"
  ON challenges FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = created_by)
  WITH CHECK ((select auth.uid()) = created_by);

-- STRIPE_CUSTOMERS table
DROP POLICY IF EXISTS "Users can view their own customer data" ON stripe_customers;

CREATE POLICY "Users can view their own customer data"
  ON stripe_customers FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id AND deleted_at IS NULL);

-- STRIPE_SUBSCRIPTIONS table
DROP POLICY IF EXISTS "Users can view their own subscription data" ON stripe_subscriptions;

CREATE POLICY "Users can view their own subscription data"
  ON stripe_subscriptions FOR SELECT
  TO authenticated
  USING (
    customer_id IN (
      SELECT stripe_customers.customer_id
      FROM stripe_customers
      WHERE stripe_customers.user_id = (select auth.uid())
      AND stripe_customers.deleted_at IS NULL
    )
    AND deleted_at IS NULL
  );

-- STRIPE_ORDERS table
DROP POLICY IF EXISTS "Users can view their own order data" ON stripe_orders;

CREATE POLICY "Users can view their own order data"
  ON stripe_orders FOR SELECT
  TO authenticated
  USING (
    customer_id IN (
      SELECT stripe_customers.customer_id
      FROM stripe_customers
      WHERE stripe_customers.user_id = (select auth.uid())
      AND stripe_customers.deleted_at IS NULL
    )
    AND deleted_at IS NULL
  );
