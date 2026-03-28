import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Mail,
  MessageCircle,
  FileText,
  Shield,
  HelpCircle,
  Bug,
  Lightbulb,
} from 'lucide-react-native';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

const faqs: FAQItem[] = [
  {
    id: '1',
    question: 'How do I log my meals?',
    answer:
      'Navigate to the Meals tab and tap the "+" button. You can manually enter food details, take a photo for AI analysis, scan a barcode, or use a saved meal template.',
  },
  {
    id: '2',
    question: 'How does the photo analysis work?',
    answer:
      'Our AI analyzes your meal photos to estimate calories and macronutrients. Take a clear photo with good lighting for best results. You can always adjust the estimates manually.',
  },
  {
    id: '3',
    question: 'What does Premium include?',
    answer:
      'Premium members get unlimited AI meal analysis, video form analysis, advanced analytics, ad-free experience, and 2x XP boost for faster level progression.',
  },
  {
    id: '4',
    question: 'How do I change my nutrition goals?',
    answer:
      'Tap on your macro progress bars on the home screen, then select "Edit Goals" to customize your calorie and macronutrient targets.',
  },
  {
    id: '5',
    question: 'How do streaks work?',
    answer:
      'Maintain your streak by logging at least one meal or training session each day. Your streak counter shows consecutive days of activity.',
  },
  {
    id: '6',
    question: 'How do I add friends?',
    answer:
      'Go to the Friends tab, tap the search icon, and search for users by username. Send them a friend request to connect.',
  },
  {
    id: '7',
    question: 'How do I create a challenge?',
    answer:
      'Go to the Friends tab, tap the trophy icon, select "Create Challenge", choose the challenge type, duration, and invite friends to participate.',
  },
  {
    id: '8',
    question: 'Can I change my units (metric/imperial)?',
    answer:
      'Yes! Go to Settings > Preferences and toggle between metric and imperial units for weight and volume measurements.',
  },
  {
    id: '9',
    question: 'How do I cancel my subscription?',
    answer:
      'Go to Settings > Subscription and select "Cancel Subscription". Your premium features will remain active until the end of your billing period.',
  },
  {
    id: '10',
    question: 'Is my data secure?',
    answer:
      'Yes, we use industry-standard encryption and secure servers. Your data is private and never shared without your permission. See our Privacy Policy for details.',
  },
  {
    id: '11',
    question: 'How do I delete my account?',
    answer:
      'Go to Settings > Delete Account. Note that this action is permanent and will delete all your data, including meals, workouts, and progress.',
  },
  {
    id: '12',
    question: 'Why is my streak not updating?',
    answer:
      'Make sure you log at least one meal or training session each day. The streak updates based on your local timezone. If issues persist, contact support.',
  },
];

export default function Support() {
  const router = useRouter();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const [expandedFAQs, setExpandedFAQs] = useState<Set<string>>(new Set());

  const toggleFAQ = (id: string) => {
    const newExpanded = new Set(expandedFAQs);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedFAQs(newExpanded);
  };

  const handleEmailSupport = () => {
    Linking.openURL('mailto:veldorautomation@gmail.com?subject=Support Request')
      .catch(() => {
        Alert.alert(
          'Email Support',
          'Please email us at: veldorautomation@gmail.com',
          [
            {
              text: 'Copy Email',
              onPress: () => {
                Alert.alert('Email Copied', 'veldorautomation@gmail.com');
              },
            },
            { text: 'OK' },
          ]
        );
      });
  };

  const handleReportBug = () => {
    Linking.openURL(
      'mailto:veldorautomation@gmail.com?subject=Bug Report&body=Please describe the bug you encountered:'
    ).catch(() => {
      Alert.alert(
        'Report a Bug',
        'Please email bug reports to: veldorautomation@gmail.com'
      );
    });
  };

  const handleFeatureRequest = () => {
    Linking.openURL(
      'mailto:veldorautomation@gmail.com?subject=Feature Request&body=Please describe the feature you would like to see:'
    ).catch(() => {
      Alert.alert(
        'Feature Request',
        'Please email feature requests to: veldorautomation@gmail.com'
      );
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Support</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Contact Us</Text>
          <TouchableOpacity
            style={[styles.contactCard, { backgroundColor: theme.backgroundSecondary }]}
            onPress={handleEmailSupport}
          >
            <View style={[styles.iconContainer, { backgroundColor: theme.primary + '20' }]}>
              <Mail size={24} color={theme.primary} strokeWidth={2} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={[styles.contactTitle, { color: theme.text }]}>Email Support</Text>
              <Text style={[styles.contactDetail, { color: theme.textSecondary }]}>
                veldorautomation@gmail.com
              </Text>
              <Text style={[styles.contactNote, { color: theme.textSecondary }]}>
                We typically respond within 24-48 hours
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Actions</Text>
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: theme.backgroundSecondary }]}
            onPress={handleReportBug}
          >
            <Bug size={20} color={theme.error} strokeWidth={2} />
            <Text style={[styles.actionText, { color: theme.text }]}>Report a Bug</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: theme.backgroundSecondary }]}
            onPress={handleFeatureRequest}
          >
            <Lightbulb size={20} color={theme.warning} strokeWidth={2} />
            <Text style={[styles.actionText, { color: theme.text }]}>Request a Feature</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            Frequently Asked Questions
          </Text>
          {faqs.map((faq) => {
            const isExpanded = expandedFAQs.has(faq.id);
            return (
              <TouchableOpacity
                key={faq.id}
                style={[styles.faqCard, { backgroundColor: theme.backgroundSecondary }]}
                onPress={() => toggleFAQ(faq.id)}
                activeOpacity={0.7}
              >
                <View style={styles.faqHeader}>
                  <HelpCircle
                    size={20}
                    color={theme.primary}
                    strokeWidth={2}
                    style={styles.faqIcon}
                  />
                  <Text style={[styles.faqQuestion, { color: theme.text }]}>{faq.question}</Text>
                  {isExpanded ? (
                    <ChevronUp size={20} color={theme.textSecondary} strokeWidth={2} />
                  ) : (
                    <ChevronDown size={20} color={theme.textSecondary} strokeWidth={2} />
                  )}
                </View>
                {isExpanded && (
                  <Text style={[styles.faqAnswer, { color: theme.textSecondary }]}>
                    {faq.answer}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Documentation</Text>
          <TouchableOpacity
            style={[styles.docCard, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => router.push('/settings/privacy-policy')}
          >
            <Shield size={20} color={theme.text} strokeWidth={2} />
            <Text style={[styles.docText, { color: theme.text }]}>Privacy Policy</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.docCard, { backgroundColor: theme.backgroundSecondary }]}
            onPress={() => router.push('/settings/terms-of-service')}
          >
            <FileText size={20} color={theme.text} strokeWidth={2} />
            <Text style={[styles.docText, { color: theme.text }]}>Terms of Service</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={[styles.infoBox, { backgroundColor: theme.backgroundSecondary }]}>
            <MessageCircle size={20} color={theme.primary} strokeWidth={2} />
            <Text style={[styles.infoText, { color: theme.textSecondary }]}>
              Having trouble? Our support team is here to help. Don't hesitate to reach out!
            </Text>
          </View>
        </View>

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
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  contactCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    gap: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactInfo: {
    flex: 1,
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  contactDetail: {
    fontSize: 14,
    marginBottom: 4,
  },
  contactNote: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 16,
    fontWeight: '500',
  },
  faqCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  faqIcon: {
    flexShrink: 0,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
  },
  faqAnswer: {
    fontSize: 14,
    lineHeight: 22,
    marginTop: 12,
    marginLeft: 32,
  },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 8,
  },
  docText: {
    fontSize: 16,
    fontWeight: '500',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  bottomPadding: {
    height: 40,
  },
});
