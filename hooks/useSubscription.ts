import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

interface SubscriptionStatus {
  isPremium: boolean;
  status: string | null;
  loading: boolean;
}

export function useSubscription(): SubscriptionStatus {
  const { profile } = useAuth();
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus>({
    isPremium: false,
    status: null,
    loading: true,
  });

  useEffect(() => {
    checkSubscription();
  }, [profile?.user_id]);

  const checkSubscription = async () => {
    if (!profile?.user_id) {
      setSubscriptionStatus({ isPremium: false, status: null, loading: false });
      return;
    }

    try {
      const { data: customer } = await supabase
        .from('stripe_customers')
        .select('customer_id')
        .eq('user_id', profile.user_id)
        .maybeSingle();

      if (!customer) {
        setSubscriptionStatus({ isPremium: false, status: null, loading: false });
        return;
      }

      const { data: subscription } = await supabase
        .from('stripe_subscriptions')
        .select('status')
        .eq('customer_id', customer.customer_id)
        .maybeSingle();

      const isPremium = subscription?.status === 'active' || subscription?.status === 'trialing';

      setSubscriptionStatus({
        isPremium,
        status: subscription?.status || null,
        loading: false,
      });
    } catch (error) {
      console.error('Error checking subscription:', error);
      setSubscriptionStatus({ isPremium: false, status: null, loading: false });
    }
  };

  return subscriptionStatus;
}
