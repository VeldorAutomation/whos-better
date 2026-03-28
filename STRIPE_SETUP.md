# Stripe Integration Setup

## What's Been Updated

### 1. Subscription Features with Regional Pricing
- **Automatic region detection**: The app detects your location and shows prices in your local currency
- **Regional pricing**:
  - USD: $7.90/month
  - EUR: €7.50/month
  - GBP: £6.50/month
  - AUD: A$11.90/month
  - CAD: C$10.50/month
  - SGD: S$10.50/month
  - INR: ₹650/month
  - JPY: ¥1150/month
- Price ID: `price_1QjIzN4PzqTz8y7ORflJPWZ2` (currently same for all regions, configure separate price IDs in Stripe for regional pricing)
- Features:
  - AI-powered meal analysis
  - Automated workout uploads
  - 20% XP boost
  - Group challenges (only premium users can create them)

### 2. Premium Feature Restrictions
- Only users with active subscriptions can create group challenges
- All users can participate in challenges, regardless of subscription status
- Friend challenges remain free for everyone

### 3. Automatic Timezone Detection
- User timezones are automatically detected during onboarding
- Timezones are used for streak tracking and daily goal resets
- No manual timezone configuration needed

## Configuration Required

### Step 1: Set Stripe Secret Key

The edge function `stripe-checkout` requires the `STRIPE_SECRET_KEY` environment variable to be set.

To configure this in Supabase:

1. Go to your Supabase project dashboard
2. Navigate to **Edge Functions** → **Settings**
3. Add the following environment variable:
   - Key: `STRIPE_SECRET_KEY`
   - Value: Your Stripe secret key (starts with `sk_live_` or `sk_test_`)

### Step 2: Verify Webhook Configuration

Make sure your Stripe webhook is configured to send events to:
```
https://sykvjtyqezjqejnpiusm.supabase.co/functions/v1/stripe-webhook
```

Required webhook events:
- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

### Step 3: Configure Regional Pricing in Stripe (Optional)

For true regional pricing, create separate price IDs for each currency in Stripe Dashboard:

1. Go to Stripe Dashboard → Products
2. Create prices for each currency (EUR, GBP, AUD, etc.)
3. Update `STRIPE_PRICE_IDS` mapping in `/lib/regionDetection.ts` with the actual price IDs

Example:
```typescript
const STRIPE_PRICE_IDS: Record<string, string> = {
  USD: 'price_1QjIzN4PzqTz8y7ORflJPWZ2',
  EUR: 'price_1234567890EUR',
  GBP: 'price_1234567890GBP',
  // ... etc
};
```

### Step 4: Test the Flow

1. Click "Subscribe Now" on the subscription page
2. The app will detect your region and show the price in your local currency
3. Check browser console (F12) for detailed debug logs:
   - "=== SUBSCRIPTION DEBUG ==="
   - User ID, session status
   - Price ID being used
   - API URL and request details
   - Response status and data
4. If there's an error, the logs will show exactly what went wrong

## Troubleshooting

### "Nothing happens" when clicking Subscribe Now

The subscription button now has extensive debug logging. Open browser console (F12) to see:

**Common issues:**

1. **STRIPE_SECRET_KEY not set**:
   - Error: "Missing credentials" or similar
   - Solution: Set the environment variable in Supabase Edge Functions settings

2. **Invalid price ID**:
   - Error: "No such price: price_xxx"
   - Solution: Verify the price ID in Stripe Dashboard matches `regionDetection.ts`

3. **CORS issues**:
   - Error: "Failed to fetch"
   - Solution: Check edge function logs in Supabase

4. **Network errors**:
   - Check if the Supabase URL is correct in `.env`
   - Verify the edge function is deployed and active

5. **Platform issues**:
   - Subscriptions only work on web platform
   - If on mobile/native, you'll see "Not Available" message

### Testing Locally

To test the subscription flow:

1. Use Stripe test mode credentials
2. Use test card: `4242 4242 4242 4242`
3. Any future expiration date
4. Any 3-digit CVC

## Database Structure

The integration uses these tables:
- `stripe_customers`: Maps users to Stripe customer IDs
- `stripe_subscriptions`: Stores subscription status and details

## Current Status

- Database tables: ✅ Created
- Edge functions: ✅ Deployed
- Frontend integration: ✅ Complete
- Premium features: ✅ Implemented
- Configuration needed: ⚠️ STRIPE_SECRET_KEY must be set
