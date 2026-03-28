import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

export default function PrivacyPolicy() {
  const router = useRouter();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Privacy Policy</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        <Text style={[styles.lastUpdated, { color: theme.textSecondary }]}>
          Last Updated: December 29, 2024
        </Text>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Introduction</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            This fitness tracking application ("the App") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile application.
          </Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            By using the App, you agree to the collection and use of information in accordance with this policy.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Information We Collect</Text>
          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Personal Information</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            We collect information that you provide directly to us, including:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Account information (username, email address, password)
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Profile information (profile picture, display name, bio)
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Fitness goals and preferences
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Daily check-in data and activity logs
          </Text>

          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Health and Fitness Data</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            To provide our fitness tracking services, we collect:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Meal photos and nutritional information
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Workout videos and training session data
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Nutrition goals and macro tracking data
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Daily streak information and XP progress
          </Text>

          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Social Features Data</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            When you interact with social features, we collect:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Friend connections and relationships
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Group memberships and activities
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Challenge participation and competition data
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Direct messages and communications
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>How We Use Your Information</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            We use the information we collect to:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Provide, maintain, and improve our services
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Process your transactions and manage your subscription
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Track your fitness progress and provide personalized insights
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Enable social features like friend connections and challenges
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Send you notifications about your activity and achievements
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Respond to your requests and provide customer support
          </Text>
        </View>

        <View style={[styles.highlightSection, { backgroundColor: theme.backgroundSecondary, borderColor: theme.primary }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>AI Usage and Data Processing</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            The App uses artificial intelligence (AI) services to analyze your fitness data and provide personalized insights:
          </Text>

          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Meal Analysis</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            When you upload photos of your meals, we use AI technology to analyze the image and estimate nutritional information. This process:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Sends your meal photos to third-party AI services for analysis
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Generates estimates of calories, macronutrients, and food items
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Provides personalized feedback on your nutrition goals
          </Text>

          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Important AI Disclaimers</Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • AI-generated nutritional estimates are approximations and may not be 100% accurate
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Your meal photos may be processed by third-party AI services
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • We do not use your data to train AI models or for purposes beyond providing our services
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Always consult healthcare professionals for medical advice
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Payment Processing</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            We use Stripe as our third-party payment processor for premium subscriptions. When you make a payment:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Your payment information is processed directly by Stripe
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • We do not store your full credit card information on our servers
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • We receive limited payment information (last 4 digits, card brand) for display purposes
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Stripe's privacy policy applies to payment data: stripe.com/privacy
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Data Storage and Security</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            We use Supabase as our database and storage provider. Your data:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Is stored securely on Supabase's infrastructure
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Is encrypted in transit and at rest
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Is protected by industry-standard security measures
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Is subject to Supabase's security practices and privacy policy
          </Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            While we implement reasonable security measures, no method of transmission over the internet is 100% secure. We cannot guarantee absolute security of your data.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Data Sharing and Disclosure</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            We do not sell your personal information. We may share your information in the following circumstances:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • With other users based on your privacy settings (public profile, friend connections)
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • With service providers who help us operate the App (Supabase, Stripe, AI services)
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • When required by law or to protect rights and safety
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • In connection with a business transfer or acquisition
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Your Rights and Choices</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            You have the following rights regarding your data:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Access: Request a copy of your personal data
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Correction: Update or correct your information
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Deletion: Request deletion of your account and data
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Export: Download your data in a portable format
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Privacy Controls: Manage visibility and sharing settings
          </Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            You can exercise these rights through the Privacy Settings page or by contacting us directly.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Data Retention</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            We retain your information for as long as your account is active or as needed to provide services. When you delete your account:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Your personal data will be deleted within 30 days
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Some information may be retained for legal or security purposes
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Backups may take up to 90 days to be fully removed
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Children's Privacy</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            The App is not intended for children under 13 years of age. We do not knowingly collect personal information from children under 13. If we become aware that we have collected personal information from a child under 13, we will take steps to delete such information.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>International Data Transfers</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            Your information may be transferred to and maintained on servers located outside of your jurisdiction where data protection laws may differ. By using the App, you consent to the transfer of your information to these locations.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Changes to This Privacy Policy</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            We may update this Privacy Policy from time to time. We will notify you of any changes by:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Posting the new Privacy Policy in the App
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Updating the "Last Updated" date
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Sending a notification for material changes
          </Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            Your continued use of the App after changes become effective constitutes acceptance of the updated policy.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Third-Party Services</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            This App uses the following third-party services:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Supabase (database and authentication)
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Stripe (payment processing)
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • AI service providers (meal and workout analysis)
          </Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            These services have their own privacy policies governing how they handle your data. We encourage you to review their privacy policies.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Contact Us</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            If you have questions or concerns about this Privacy Policy or our data practices, please contact us:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Email: veldorautomation@gmail.com
          </Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            You can also reach us through the app's support features in Settings.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Consent</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            By using the App, you consent to this Privacy Policy and agree to its terms. If you do not agree with this policy, please do not use the App.
          </Text>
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
  lastUpdated: {
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 20,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  highlightSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginHorizontal: 20,
    marginBottom: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  subsectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 8,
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
  bottomPadding: {
    height: 40,
  },
});
