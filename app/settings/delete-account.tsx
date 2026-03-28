import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, AlertTriangle, Trash2 } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import { supabase } from '@/lib/supabase';

export default function DeleteAccount() {
  const router = useRouter();
  const { profile, signOut } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const [confirmText, setConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [hasAgreed, setHasAgreed] = useState(false);

  const handleDeleteAccount = async () => {
    if (confirmText.toUpperCase() !== 'DELETE') {
      Alert.alert('Error', 'Please type DELETE to confirm account deletion');
      return;
    }

    if (!hasAgreed) {
      Alert.alert('Error', 'Please confirm that you understand this action cannot be undone');
      return;
    }

    Alert.alert(
      'Final Confirmation',
      'This is your last chance. Are you absolutely sure you want to permanently delete your account and all associated data?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete Forever',
          style: 'destructive',
          onPress: performDeletion,
        },
      ]
    );
  };

  const performDeletion = async () => {
    if (!profile?.user_id) {
      Alert.alert('Error', 'No user profile found');
      return;
    }

    setIsDeleting(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        Alert.alert('Error', 'You must be logged in to delete your account');
        setIsDeleting(false);
        return;
      }

      const { error } = await supabase.rpc('delete_user_account', {
        user_id_to_delete: profile.user_id,
      });

      if (error) {
        console.error('Error deleting account:', error);
        Alert.alert(
          'Error',
          'Failed to delete account. Please try again or contact support if the issue persists.'
        );
        setIsDeleting(false);
        return;
      }

      Alert.alert(
        'Account Deleted',
        'Your account has been permanently deleted. We\'re sorry to see you go.',
        [
          {
            text: 'OK',
            onPress: async () => {
              await signOut();
              router.replace('/auth/sign-in');
            },
          },
        ]
      );
    } catch (error) {
      console.error('Unexpected error during account deletion:', error);
      Alert.alert('Error', 'An unexpected error occurred. Please contact support.');
      setIsDeleting(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Delete Account</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        <View style={[styles.warningBanner, { backgroundColor: '#ff3b30' + '20', borderColor: '#ff3b30' }]}>
          <AlertTriangle size={32} color="#ff3b30" strokeWidth={2} />
          <Text style={[styles.warningTitle, { color: '#ff3b30' }]}>
            This Action Cannot Be Undone
          </Text>
          <Text style={[styles.warningText, { color: theme.text }]}>
            Deleting your account is permanent and irreversible. All your data will be permanently removed from our servers.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>What Will Be Deleted</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            The following data will be permanently deleted:
          </Text>
          <View style={[styles.dataItem, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.dataText, { color: theme.text }]}>Profile Information</Text>
            <Text style={[styles.dataDetail, { color: theme.textSecondary }]}>
              Username, bio, profile picture, and settings
            </Text>
          </View>
          <View style={[styles.dataItem, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.dataText, { color: theme.text }]}>Fitness Data</Text>
            <Text style={[styles.dataDetail, { color: theme.textSecondary }]}>
              All meals, photos, training sessions, and videos
            </Text>
          </View>
          <View style={[styles.dataItem, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.dataText, { color: theme.text }]}>Progress & Goals</Text>
            <Text style={[styles.dataDetail, { color: theme.textSecondary }]}>
              Nutrition goals, streaks, XP, and achievements
            </Text>
          </View>
          <View style={[styles.dataItem, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.dataText, { color: theme.text }]}>Social Connections</Text>
            <Text style={[styles.dataDetail, { color: theme.textSecondary }]}>
              Friends, groups, messages, and challenges
            </Text>
          </View>
          <View style={[styles.dataItem, { backgroundColor: theme.backgroundSecondary }]}>
            <Text style={[styles.dataText, { color: theme.text }]}>Subscription Data</Text>
            <Text style={[styles.dataDetail, { color: theme.textSecondary }]}>
              Active subscriptions will be canceled immediately
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Before You Delete</Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Make sure you've exported any data you want to keep
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Your premium subscription will be canceled, but you will not receive a refund for the current period
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Your username may become available for others to use
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • You will be immediately signed out and cannot undo this action
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Data Retention</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            Most of your data will be deleted immediately. However:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Some data may be retained for legal compliance (up to 90 days)
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Backup systems may take up to 30 days to fully remove your data
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Anonymous analytics data may be retained
          </Text>
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={styles.checkboxContainer}
            onPress={() => setHasAgreed(!hasAgreed)}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.checkbox,
                { borderColor: theme.textSecondary },
                hasAgreed && { backgroundColor: theme.error, borderColor: theme.error },
              ]}
            >
              {hasAgreed && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={[styles.checkboxLabel, { color: theme.text }]}>
              I understand that this action is permanent and cannot be undone
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.confirmLabel, { color: theme.text }]}>
            Type DELETE to confirm:
          </Text>
          <TextInput
            style={[
              styles.confirmInput,
              {
                backgroundColor: theme.backgroundSecondary,
                color: theme.text,
                borderColor: theme.border,
              },
            ]}
            value={confirmText}
            onChangeText={setConfirmText}
            placeholder="Type DELETE here"
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect={false}
          />
        </View>

        <TouchableOpacity
          style={[
            styles.deleteButton,
            { backgroundColor: theme.error },
            isDeleting && { opacity: 0.5 },
          ]}
          onPress={handleDeleteAccount}
          disabled={isDeleting}
        >
          {isDeleting ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Trash2 size={20} color="#fff" strokeWidth={2} />
              <Text style={styles.deleteButtonText}>Delete My Account Forever</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.cancelButton, { backgroundColor: theme.backgroundSecondary }]}
          onPress={() => router.back()}
          disabled={isDeleting}
        >
          <Text style={[styles.cancelButtonText, { color: theme.text }]}>Cancel</Text>
        </TouchableOpacity>

        <View style={styles.bottomPadding} />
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
  warningBanner: {
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 20,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
  },
  warningTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  warningText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 12,
  },
  bulletPoint: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 8,
    paddingLeft: 8,
  },
  dataItem: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  dataText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  dataDetail: {
    fontSize: 14,
    lineHeight: 20,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkmark: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  confirmLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  confirmInput: {
    fontSize: 16,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 20,
    marginTop: 12,
    padding: 16,
    borderRadius: 12,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  bottomPadding: {
    height: 40,
  },
});
