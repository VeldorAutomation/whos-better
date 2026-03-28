import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

export default function TermsOfService() {
  const router = useRouter();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Terms of Service</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        <Text style={[styles.lastUpdated, { color: theme.textSecondary }]}>
          Last Updated: December 31, 2024
        </Text>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Acceptance of Terms</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            By downloading, installing, or using this fitness tracking application ("the App"), you agree to be bound by these Terms of Service ("Terms"). If you do not agree to these Terms, do not use the App.
          </Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            These Terms constitute a legally binding agreement between you and the App operator. We reserve the right to modify these Terms at any time, and your continued use of the App constitutes acceptance of any changes.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Eligibility</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            You must be at least 13 years of age to use this App. By using the App, you represent and warrant that:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • You are at least 13 years old
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • You have the legal capacity to enter into these Terms
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • You will provide accurate and complete information
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • You will comply with all applicable laws and regulations
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>User Accounts</Text>
          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Account Creation</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            To access certain features of the App, you must create an account. You agree to:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Provide accurate, current, and complete information
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Maintain and update your information to keep it accurate
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Keep your password secure and confidential
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Accept responsibility for all activities under your account
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Notify us immediately of any unauthorized access
          </Text>

          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Account Termination</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            We reserve the right to suspend or terminate your account at any time for violation of these Terms, fraudulent activity, or any other reason at our sole discretion. You may also delete your account at any time through the App settings.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Subscription and Payments</Text>
          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Premium Subscription</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            The App offers a premium subscription service with enhanced features. By subscribing, you agree to:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Pay all applicable subscription fees
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Automatic renewal unless canceled before the renewal date
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • No refunds for partial subscription periods
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Price changes with 30 days notice
          </Text>

          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Payment Processing</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            All payments are processed through Stripe, a third-party payment processor. You agree to comply with Stripe's terms of service and authorize us to charge your payment method for all fees incurred.
          </Text>

          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Cancellation and Refunds</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            You may cancel your subscription at any time through the App settings. Cancellation will take effect at the end of your current billing period. We do not provide refunds for partial subscription periods except as required by law.
          </Text>
        </View>

        <View style={[styles.highlightSection, { backgroundColor: theme.backgroundSecondary, borderColor: theme.primary }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Health and Medical Disclaimers</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            IMPORTANT: This App is designed for informational and fitness tracking purposes only and is not a substitute for professional medical advice, diagnosis, or treatment.
          </Text>
          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Not Medical Advice</Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • The App does not provide medical advice, diagnosis, or treatment
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Always consult a qualified healthcare professional before starting any fitness or nutrition program
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Do not disregard professional medical advice or delay seeking it because of information from the App
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • If you have or suspect a medical condition, consult your healthcare provider
          </Text>

          <Text style={[styles.subsectionTitle, { color: theme.text }]}>AI-Generated Content Limitations</Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Nutritional estimates and workout analysis are AI-generated approximations
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Accuracy may vary and should not be relied upon for medical purposes
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • The App cannot detect allergies, dietary restrictions, or health conditions
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Use professional nutritionists and trainers for personalized guidance
          </Text>

          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Assumption of Risk</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            Physical exercise and dietary changes carry inherent risks. By using the App, you acknowledge and assume all risks associated with fitness activities and nutritional tracking. You are solely responsible for determining whether any exercise or diet is appropriate for your fitness level and health status.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>User Content and Conduct</Text>
          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Your Content</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            You retain ownership of content you submit to the App (photos, messages, profile information). By submitting content, you grant us a non-exclusive, worldwide, royalty-free license to use, display, and process your content to provide and improve the App.
          </Text>

          <Text style={[styles.subsectionTitle, { color: theme.text }]}>Prohibited Conduct</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            You agree not to:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Post illegal, offensive, or harmful content
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Harass, threaten, or abuse other users
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Impersonate others or misrepresent your identity
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Attempt to gain unauthorized access to the App or other accounts
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Use automated tools or bots without authorization
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Reverse engineer, decompile, or attempt to extract source code
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Interfere with or disrupt the App's functionality
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Intellectual Property</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            The App and its original content, features, and functionality are owned by us and protected by copyright, trademark, and other intellectual property laws. You may not:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Copy, modify, or create derivative works of the App
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Sell, distribute, or sublicense the App or its content
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Remove or alter proprietary notices or labels
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Limitation of Liability</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            TO THE MAXIMUM EXTENT PERMITTED BY LAW, WE SHALL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING BUT NOT LIMITED TO:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Loss of profits, data, or use
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Personal injury or property damage
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Errors or inaccuracies in content
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Unauthorized access to your account or data
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Interruption or cessation of the App
          </Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            Our total liability shall not exceed the amount you paid us in the past 12 months, or $100, whichever is greater.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Disclaimer of Warranties</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            THE APP IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Warranties of merchantability or fitness for a particular purpose
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Warranties of accuracy, reliability, or completeness
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Warranties that the App will be uninterrupted or error-free
          </Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            We do not warrant that the App will meet your requirements or that defects will be corrected.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Indemnification</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            You agree to indemnify, defend, and hold us harmless from any claims, damages, losses, liabilities, and expenses (including legal fees) arising from:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Your use of the App
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Your violation of these Terms
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Your violation of any third-party rights
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Content you submit to the App
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Data and Privacy</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            Your use of the App is also governed by our Privacy Policy, which describes how we collect, use, and protect your personal information. By using the App, you consent to our data practices as described in the Privacy Policy.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Third-Party Services</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            The App integrates with third-party services (Stripe for payments, AI services for analysis, etc.). These services have their own terms and policies that govern your use. We are not responsible for the actions, content, or policies of third-party services.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Governing Law and Disputes</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            These Terms shall be governed by and construed in accordance with applicable laws, without regard to conflict of law principles. Any disputes arising from these Terms or your use of the App shall be resolved through binding arbitration or in courts of competent jurisdiction.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Modifications to Service</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            We reserve the right to modify, suspend, or discontinue the App or any features at any time without notice or liability. We may also impose limits on certain features or restrict access to parts or all of the App without notice.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Severability</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            If any provision of these Terms is found to be unenforceable or invalid, that provision shall be limited or eliminated to the minimum extent necessary, and the remaining provisions shall remain in full force and effect.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Entire Agreement</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            These Terms, together with the Privacy Policy, constitute the entire agreement between you and us regarding the App and supersede all prior agreements and understandings.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Changes to Terms</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            We may update these Terms from time to time. We will notify you of material changes by:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Posting the updated Terms in the App
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Updating the "Last Updated" date
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Sending a notification for significant changes
          </Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            Your continued use of the App after changes become effective constitutes acceptance of the updated Terms.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Contact Information</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            If you have questions or concerns about these Terms of Service, please contact us:
          </Text>
          <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
            • Email: veldorautomation@gmail.com
          </Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            You can also reach us through the app's support features in Settings.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Acceptance</Text>
          <Text style={[styles.paragraph, { color: theme.textSecondary }]}>
            BY USING THE APP, YOU ACKNOWLEDGE THAT YOU HAVE READ, UNDERSTOOD, AND AGREE TO BE BOUND BY THESE TERMS OF SERVICE.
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
