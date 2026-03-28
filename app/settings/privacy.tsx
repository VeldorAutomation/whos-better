import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react-native';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

export default function PrivacySettings() {
  const router = useRouter();
  const { preferences, loading, updatePreference } = usePreferences();
  const [saving, setSaving] = useState(false);
  const theme = getTheme(preferences.theme);

  const handleUpdatePreference = async (key: keyof typeof preferences, value: any) => {
    setSaving(true);
    try {
      await updatePreference(key, value);
    } catch (error) {
      console.error('Error updating preference:', error);
      Alert.alert('Error', 'Failed to update preference');
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = () => {
    Alert.alert(
      'Export Data',
      'Your data export will be sent to your email address within 24 hours.',
      [{ text: 'OK' }]
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text }]}>Privacy Settings</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Privacy Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Account Visibility</Text>
          <Text style={[styles.sectionDescription, { color: theme.textSecondary }]}>
            Control who can see your profile and activity
          </Text>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('account_visibility', 'public')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Public</Text>
              <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
                Everyone can see your profile
              </Text>
            </View>
            {preferences.account_visibility === 'public' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('account_visibility', 'friends')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Friends Only</Text>
              <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
                Only friends can see your profile
              </Text>
            </View>
            {preferences.account_visibility === 'friends' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('account_visibility', 'private')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Private</Text>
              <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
                Only you can see your profile
              </Text>
            </View>
            {preferences.account_visibility === 'private' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Friend Requests</Text>
          <Text style={[styles.sectionDescription, { color: theme.textSecondary }]}>
            Control who can send you friend requests
          </Text>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('friend_request_permissions', 'everyone')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Everyone</Text>
              <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
                Anyone can send you requests
              </Text>
            </View>
            {preferences.friend_request_permissions === 'everyone' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('friend_request_permissions', 'friends_of_friends')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Friends of Friends</Text>
              <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
                Only mutual connections
              </Text>
            </View>
            {preferences.friend_request_permissions === 'friends_of_friends' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('friend_request_permissions', 'none')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>No One</Text>
              <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
                Disable friend requests
              </Text>
            </View>
            {preferences.friend_request_permissions === 'none' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Data Management</Text>

          <TouchableOpacity
            style={[styles.exportButton, { backgroundColor: theme.backgroundSecondary, borderColor: theme.primary }]}
            onPress={handleExportData}
          >
            <Download size={20} color={theme.primary} strokeWidth={2} />
            <Text style={[styles.exportButtonText, { color: theme.primary }]}>Export My Data</Text>
            <ChevronRight size={20} color={theme.textSecondary} strokeWidth={2} />
          </TouchableOpacity>
        </View>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  section: {
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 16,
  },
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  optionLeft: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 14,
  },
  selectedIndicator: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  exportButtonText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
  },
});
