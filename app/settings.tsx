import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  ChevronLeft,
  ChevronRight,
  User,
  Mail,
  Lock,
  Shield,
  Settings as SettingsIcon,
  Info,
  LogOut,
  CreditCard,
  Crown,
  Trash2,
  HelpCircle,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import EditProfileModal from '@/components/EditProfileModal';
import Avatar from '@/components/Avatar';
import { supabase } from '@/lib/supabase';

interface SubscriptionData {
  status: string;
  priceId: string | null;
  currentPeriodEnd: number | null;
  cancelAtPeriodEnd: boolean;
  paymentMethodBrand: string | null;
  paymentMethodLast4: string | null;
}

export default function Settings() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { profile, signOut } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [loadingSubscription, setLoadingSubscription] = useState(true);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    fetchSubscription();
  }, [profile?.user_id]);

  useEffect(() => {
    if (params.checkout === 'success') {
      setCheckoutSuccess(true);
      pollSubscriptionStatus();
      router.replace('/settings');
    }
  }, [params.checkout]);

  const pollSubscriptionStatus = async () => {
    let attempts = 0;
    const maxAttempts = 10;
    const pollInterval = 3000;

    const poll = async () => {
      attempts++;

      if (!profile?.user_id) {
        return;
      }

      try {
        const { data: { session } } = await supabase.auth.getSession();

        if (!session) {
          setCheckoutSuccess(false);
          return;
        }

        const apiUrl = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/sync-subscription`;

        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const result = await response.json();

          if (result.subscription && (result.subscription.status === 'active' || result.subscription.status === 'trialing')) {
            setSubscription({
              status: result.subscription.status,
              priceId: result.subscription.price_id,
              currentPeriodEnd: result.subscription.current_period_end,
              cancelAtPeriodEnd: result.subscription.cancel_at_period_end,
              paymentMethodBrand: result.subscription.payment_method_brand,
              paymentMethodLast4: result.subscription.payment_method_last4,
            });
            setCheckoutSuccess(false);
            Alert.alert(
              'Welcome to Premium!',
              'Your subscription is now active. Enjoy all premium features!'
            );
            return;
          }
        }

        if (attempts < maxAttempts) {
          setTimeout(poll, pollInterval);
        } else {
          setCheckoutSuccess(false);
          Alert.alert(
            'Subscription Processing',
            'Your payment was successful! It may take a few minutes for your subscription to activate. Please check back shortly or contact support if the issue persists.'
          );
        }
      } catch (error) {
        console.error('Error syncing subscription:', error);
        if (attempts < maxAttempts) {
          setTimeout(poll, pollInterval);
        } else {
          setCheckoutSuccess(false);
        }
      }
    };

    poll();
  };

  const handleManualSync = async () => {
    if (!profile?.user_id || syncing) {
      return;
    }

    setSyncing(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        Alert.alert('Error', 'You must be logged in');
        setSyncing(false);
        return;
      }

      const apiUrl = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/sync-subscription`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const result = await response.json();

        if (result.subscription) {
          setSubscription({
            status: result.subscription.status,
            priceId: result.subscription.price_id,
            currentPeriodEnd: result.subscription.current_period_end,
            cancelAtPeriodEnd: result.subscription.cancel_at_period_end,
            paymentMethodBrand: result.subscription.payment_method_brand,
            paymentMethodLast4: result.subscription.payment_method_last4,
          });
          Alert.alert('Success', 'Subscription status updated!');
        } else {
          Alert.alert('Info', 'No active subscription found');
        }
      } else {
        const error = await response.json();
        Alert.alert('Error', error.error || 'Failed to sync subscription');
      }
    } catch (error: any) {
      console.error('Error syncing subscription:', error);
      Alert.alert('Error', 'Failed to sync subscription. Please try again.');
    } finally {
      setSyncing(false);
    }
  };

  const fetchSubscription = async () => {
    if (!profile?.user_id) {
      setLoadingSubscription(false);
      return;
    }

    try {
      const { data: customer } = await supabase
        .from('stripe_customers')
        .select('customer_id')
        .eq('user_id', profile.user_id)
        .maybeSingle();

      if (!customer) {
        setLoadingSubscription(false);
        return;
      }

      const { data: subData } = await supabase
        .from('stripe_subscriptions')
        .select('*')
        .eq('customer_id', customer.customer_id)
        .maybeSingle();

      if (subData) {
        setSubscription({
          status: subData.status,
          priceId: subData.price_id,
          currentPeriodEnd: subData.current_period_end,
          cancelAtPeriodEnd: subData.cancel_at_period_end,
          paymentMethodBrand: subData.payment_method_brand,
          paymentMethodLast4: subData.payment_method_last4,
        });
      }
    } catch (error) {
      console.error('Error fetching subscription:', error);
    } finally {
      setLoadingSubscription(false);
    }
  };

  const getSubscriptionStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return 'Active';
      case 'trialing':
        return 'Trial';
      case 'past_due':
        return 'Past Due';
      case 'canceled':
        return 'Canceled';
      case 'unpaid':
        return 'Unpaid';
      default:
        return status;
    }
  };

  const getSubscriptionStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'trialing':
        return '#34c759';
      case 'past_due':
      case 'unpaid':
        return '#ff9500';
      case 'canceled':
        return '#ff3b30';
      default:
        return theme.textSecondary;
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
            router.replace('/auth/sign-in');
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        <View style={[styles.profileSection, { backgroundColor: theme.backgroundSecondary }]}>
          <Avatar
            profile={profile}
            size={80}
            backgroundColor={theme.backgroundTertiary}
            textColor={theme.text}
          />
          <Text style={[styles.username, { color: theme.text }]}>{profile?.username}</Text>
          <Text style={[styles.email, { color: theme.textSecondary }]}>{profile?.user_id}</Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Account</Text>
          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => setShowEditProfile(true)}
          >
            <User size={20} color={theme.text} strokeWidth={2} />
            <Text style={[styles.optionText, { color: theme.text }]}>Edit Profile</Text>
            <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => router.push('/settings/change-password')}
          >
            <Lock size={20} color={theme.text} strokeWidth={2} />
            <Text style={[styles.optionText, { color: theme.text }]}>Change Password</Text>
            <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Subscription</Text>
          {checkoutSuccess && (
            <View style={[styles.processingCard, { backgroundColor: '#FFD700' + '20', borderColor: '#FFD700' }]}>
              <ActivityIndicator size="small" color="#FFD700" />
              <Text style={[styles.processingText, { color: theme.text }]}>
                Processing your subscription...
              </Text>
            </View>
          )}
          {loadingSubscription ? (
            <View style={[styles.option, { backgroundColor: theme.backgroundSecondary, justifyContent: 'center' }]}>
              <ActivityIndicator size="small" color={theme.textSecondary} />
            </View>
          ) : subscription ? (
            <View>
              <View style={[styles.subscriptionCard, { backgroundColor: theme.backgroundSecondary }]}>
                <View style={styles.subscriptionHeader}>
                  <Crown size={24} color="#FFD700" strokeWidth={2} />
                  <Text style={[styles.subscriptionTitle, { color: theme.text }]}>Premium</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getSubscriptionStatusColor(subscription.status) + '20' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: getSubscriptionStatusColor(subscription.status) },
                      ]}
                    >
                      {getSubscriptionStatusText(subscription.status)}
                    </Text>
                  </View>
                </View>

                {subscription.currentPeriodEnd && (
                  <Text style={[styles.subscriptionDetail, { color: theme.textSecondary }]}>
                    {subscription.cancelAtPeriodEnd ? 'Expires' : 'Renews'} on{' '}
                    {new Date(subscription.currentPeriodEnd * 1000).toLocaleDateString()}
                  </Text>
                )}

                {subscription.paymentMethodBrand && subscription.paymentMethodLast4 && (
                  <View style={styles.paymentMethod}>
                    <CreditCard size={16} color={theme.textSecondary} strokeWidth={2} />
                    <Text style={[styles.subscriptionDetail, { color: theme.textSecondary, marginLeft: 8 }]}>
                      {subscription.paymentMethodBrand} •••• {subscription.paymentMethodLast4}
                    </Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                style={[styles.option, { backgroundColor: theme.backgroundSecondary, marginTop: 8 }]}
                onPress={() => router.push('/settings/subscription')}
              >
                <CreditCard size={20} color={theme.text} strokeWidth={2} />
                <Text style={[styles.optionText, { color: theme.text }]}>Manage Subscription</Text>
                <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.option, { backgroundColor: theme.backgroundSecondary, marginTop: 8 }]}
                onPress={handleManualSync}
                disabled={syncing}
              >
                {syncing ? (
                  <ActivityIndicator size="small" color={theme.text} />
                ) : (
                  <SettingsIcon size={20} color={theme.text} strokeWidth={2} />
                )}
                <Text style={[styles.optionText, { color: theme.text }]}>
                  {syncing ? 'Syncing...' : 'Refresh Subscription'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
              onPress={() => router.push('/settings/subscription')}
            >
              <Crown size={20} color={theme.text} strokeWidth={2} />
              <Text style={[styles.optionText, { color: theme.text }]}>Upgrade to Premium</Text>
              <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Privacy & Data</Text>
          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => router.push('/settings/privacy')}
          >
            <Shield size={20} color={theme.text} strokeWidth={2} />
            <Text style={[styles.optionText, { color: theme.text }]}>Privacy Settings</Text>
            <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => router.push('/settings/privacy-policy')}
          >
            <Info size={20} color={theme.text} strokeWidth={2} />
            <Text style={[styles.optionText, { color: theme.text }]}>Privacy Policy</Text>
            <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => router.push('/settings/terms-of-service')}
          >
            <Info size={20} color={theme.text} strokeWidth={2} />
            <Text style={[styles.optionText, { color: theme.text }]}>Terms of Service</Text>
            <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>App Preferences</Text>
          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => router.push('/settings/preferences')}
          >
            <SettingsIcon size={20} color={theme.text} strokeWidth={2} />
            <Text style={[styles.optionText, { color: theme.text }]}>Preferences</Text>
            <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Support</Text>
          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => router.push('/settings/support')}
          >
            <HelpCircle size={20} color={theme.text} strokeWidth={2} />
            <Text style={[styles.optionText, { color: theme.text }]}>Help Center</Text>
            <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => {
              const email = 'veldorautomation@gmail.com';
              const subject = 'Support Request';
              const mailto = `mailto:${email}?subject=${encodeURIComponent(subject)}`;
              if (typeof window !== 'undefined') {
                window.open(mailto, '_blank');
              }
            }}
          >
            <Mail size={20} color={theme.text} strokeWidth={2} />
            <Text style={[styles.optionText, { color: theme.text }]}>Contact Support</Text>
            <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}>
            <Info size={20} color={theme.text} strokeWidth={2} />
            <Text style={[styles.optionText, { color: theme.text }]}>About</Text>
            <Text style={[styles.badge, { backgroundColor: theme.backgroundTertiary, color: theme.textSecondary }]}>
              Coming Soon
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Danger Zone</Text>
          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => router.push('/settings/delete-account')}
          >
            <Trash2 size={20} color={theme.error} strokeWidth={2} />
            <Text style={[styles.optionText, { color: theme.error }]}>Delete Account</Text>
            <ChevronRight size={20} color={theme.error} strokeWidth={2} />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.signOutButton, { backgroundColor: theme.backgroundSecondary }]}
            onPress={handleSignOut}
          >
            <LogOut size={20} color={theme.error} strokeWidth={2} />
            <Text style={[styles.signOutText, { color: theme.error }]}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.version, { color: theme.textSecondary }]}>Version 1.0.0</Text>
      </ScrollView>

      <EditProfileModal visible={showEditProfile} onClose={() => setShowEditProfile(false)} />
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
  profileSection: {
    alignItems: 'center',
    padding: 30,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 12,
    gap: 8,
  },
  username: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
  },
  badge: {
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ff3b30',
  },
  signOutText: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  version: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 20,
    marginBottom: 40,
  },
  subscriptionCard: {
    padding: 20,
    borderRadius: 12,
    gap: 12,
  },
  subscriptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  subscriptionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  subscriptionDetail: {
    fontSize: 14,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  processingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 12,
    borderWidth: 1,
  },
  processingText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
