import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Crown, Check } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import { supabase } from '@/lib/supabase';
import { detectRegion, formatPrice, getRegionalPrice, getStripePriceId, RegionInfo } from '@/lib/regionDetection';

interface PricingPlan {
  id: string;
  name: string;
  price: string;
  priceId: string;
  interval: string;
  features: string[];
}

export default function SubscriptionPlans() {
  const router = useRouter();
  const { profile } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const [loading, setLoading] = useState<string | null>(null);
  const [regionInfo, setRegionInfo] = useState<RegionInfo | null>(null);
  const [detectingRegion, setDetectingRegion] = useState(true);

  useEffect(() => {
    const loadRegion = async () => {
      try {
        const info = await detectRegion();
        setRegionInfo(info);
      } catch (error) {
        console.error('Error detecting region:', error);
        setRegionInfo({
          currency: 'USD',
          currencySymbol: '$',
          locale: 'en-US',
          timezone: 'UTC',
          region: 'US',
        });
      } finally {
        setDetectingRegion(false);
      }
    };

    loadRegion();
  }, []);

  const plans: PricingPlan[] = regionInfo
    ? [
        {
          id: 'monthly',
          name: 'Premium',
          price: formatPrice(getRegionalPrice(regionInfo.currency), regionInfo.currency, regionInfo.locale),
          priceId: getStripePriceId(regionInfo.currency),
          interval: 'month',
          features: [
            'AI-powered meal analysis',
            'Automated workout uploads',
            '20% XP boost',
            'Group challenges',
          ],
        },
      ]
    : [];

  const handleSubscribe = async (plan: PricingPlan) => {
    if (!profile?.user_id) {
      Alert.alert('Error', 'You must be logged in to subscribe');
      return;
    }

    if (Platform.OS !== 'web') {
      Alert.alert('Not Available', 'Subscriptions are only available on the web version');
      return;
    }

    setLoading(plan.id);

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        Alert.alert('Error', 'You must be logged in to subscribe');
        setLoading(null);
        return;
      }

      console.log('=== SUBSCRIPTION DEBUG ===');
      console.log('User ID:', profile.user_id);
      console.log('Session token present:', !!session.access_token);
      console.log('Price ID:', plan.priceId);

      const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
      const apiUrl = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/stripe-checkout`;

      console.log('API URL:', apiUrl);
      console.log('Success URL:', `${baseUrl}/settings`);
      console.log('Cancel URL:', `${baseUrl}/settings/subscription`);

      const requestBody = {
        price_id: plan.priceId,
        mode: 'subscription',
        success_url: `${baseUrl}/settings?checkout=success`,
        cancel_url: `${baseUrl}/settings/subscription?checkout=canceled`,
      };

      console.log('Request body:', JSON.stringify(requestBody, null, 2));

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()));

      let result;
      const contentType = response.headers.get('content-type');

      if (contentType && contentType.includes('application/json')) {
        result = await response.json();
      } else {
        const text = await response.text();
        console.error('Non-JSON response:', text);
        throw new Error('Invalid response from server: ' + text.substring(0, 200));
      }

      console.log('Response data:', JSON.stringify(result, null, 2));

      if (response.ok && result.url) {
        console.log('Redirecting to Stripe checkout:', result.url);
        if (typeof window !== 'undefined') {
          window.location.href = result.url;
        }
      } else {
        console.error('Checkout error:', result);
        const errorMessage = result.error || result.message || 'Failed to create checkout session';
        Alert.alert('Subscription Error', errorMessage);
        setLoading(null);
      }
    } catch (error: any) {
      console.error('=== SUBSCRIPTION ERROR ===');
      console.error('Error type:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);

      Alert.alert(
        'Subscription Error',
        error.message || 'Failed to start subscription. Check console for details.'
      );
      setLoading(null);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Upgrade to Premium</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        <View style={styles.hero}>
          <Crown size={48} color="#FFD700" strokeWidth={2} />
          <Text style={[styles.heroTitle, { color: theme.text }]}>Unlock Your Full Potential</Text>
          <Text style={[styles.heroSubtitle, { color: theme.textSecondary }]}>
            Get access to premium features and take your fitness journey to the next level
          </Text>
        </View>

        {detectingRegion ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFD700" />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
              Detecting your region...
            </Text>
          </View>
        ) : (
          <View style={styles.plansContainer}>
            {plans.map((plan) => (
            <View
              key={plan.id}
              style={[
                styles.planCard,
                {
                  backgroundColor: theme.backgroundSecondary,
                },
              ]}
            >
              <Text style={[styles.planName, { color: theme.text }]}>{plan.name}</Text>
              <View style={styles.priceContainer}>
                <Text style={[styles.planPrice, { color: theme.text }]}>{plan.price}</Text>
                <Text style={[styles.planInterval, { color: theme.textSecondary }]}>/{plan.interval}</Text>
              </View>

              <View style={styles.featuresContainer}>
                {plan.features.map((feature, index) => (
                  <View key={index} style={styles.feature}>
                    <Check size={20} color="#34c759" strokeWidth={2} />
                    <Text style={[styles.featureText, { color: theme.text }]}>{feature}</Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                style={[
                  styles.subscribeButton,
                  { backgroundColor: '#FFD700' },
                ]}
                onPress={() => handleSubscribe(plan)}
                disabled={loading !== null}
              >
                {loading === plan.id ? (
                  <ActivityIndicator size="small" color="#000" />
                ) : (
                  <Text
                    style={[
                      styles.subscribeButtonText,
                      { color: '#000', fontWeight: 'bold' },
                    ]}
                  >
                    Subscribe Now
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          ))}
          </View>
        )}

        {regionInfo && (
          <Text style={[styles.disclaimer, { color: theme.textSecondary }]}>
            Cancel anytime. No hidden fees. Prices shown in {regionInfo.currency}.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  hero: {
    alignItems: 'center',
    marginBottom: 40,
    gap: 12,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
  },
  plansContainer: {
    gap: 20,
    marginBottom: 30,
  },
  planCard: {
    padding: 24,
    borderRadius: 16,
    gap: 16,
  },
  planName: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  planPrice: {
    fontSize: 36,
    fontWeight: 'bold',
  },
  planInterval: {
    fontSize: 18,
    marginLeft: 4,
  },
  featuresContainer: {
    gap: 12,
    marginVertical: 8,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 16,
    flex: 1,
  },
  subscribeButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  subscribeButtonText: {
    fontSize: 18,
  },
  disclaimer: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
