import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

export default function AppPreferences() {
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

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: theme.text }]}>App Preferences</Text>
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
        <Text style={[styles.title, { color: theme.text }]}>App Preferences</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Appearance</Text>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('theme', 'dark')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Dark Mode</Text>
            </View>
            {preferences.theme === 'dark' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('theme', 'light')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Light Mode</Text>
            </View>
            {preferences.theme === 'light' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Units</Text>
          <Text style={[styles.sectionDescription, { color: theme.textSecondary }]}>
            Choose your preferred measurement system
          </Text>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('units', 'imperial')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Imperial</Text>
              <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
                Pounds, feet, miles
              </Text>
            </View>
            {preferences.units === 'imperial' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('units', 'metric')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Metric</Text>
              <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
                Kilograms, meters, kilometers
              </Text>
            </View>
            {preferences.units === 'metric' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Language</Text>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('language', 'en')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>English</Text>
            </View>
            {preferences.language === 'en' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('language', 'es')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Spanish</Text>
            </View>
            {preferences.language === 'es' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.option, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => handleUpdatePreference('language', 'fr')}
            disabled={saving}
          >
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>French</Text>
            </View>
            {preferences.language === 'fr' && (
              <View style={[styles.selectedIndicator, { backgroundColor: theme.primary }]} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Notifications</Text>

          <View style={[styles.toggleOption, { backgroundColor: theme.backgroundSecondary, marginBottom: 8 }]}>
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Push Notifications</Text>
              <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
                Receive notifications about activity
              </Text>
            </View>
            <Switch
              value={preferences.notifications_enabled}
              onValueChange={(value) => handleUpdatePreference('notifications_enabled', value)}
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor="#fff"
            />
          </View>

          <View style={[styles.toggleOption, { backgroundColor: theme.backgroundSecondary }]}>
            <View style={styles.optionLeft}>
              <Text style={[styles.optionTitle, { color: theme.text }]}>Haptic Feedback</Text>
              <Text style={[styles.optionDescription, { color: theme.textSecondary }]}>
                Vibrate when completing goals
              </Text>
            </View>
            <Switch
              value={preferences.haptic_enabled}
              onValueChange={(value) => handleUpdatePreference('haptic_enabled', value)}
              trackColor={{ false: theme.border, true: theme.primary }}
              thumbColor="#fff"
            />
          </View>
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
  toggleOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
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
});
