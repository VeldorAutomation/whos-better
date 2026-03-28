import { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { X, Flag } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { getTheme } from '@/lib/theme';
import { usePreferences } from '@/contexts/PreferencesContext';

interface ReportMessageModalProps {
  visible: boolean;
  onClose: () => void;
  messageId: string;
  messageType: 'direct' | 'group';
  reportedUserId: string;
  messagePreview?: string;
}

const REPORT_REASONS = [
  { id: 'spam', label: 'Spam or misleading' },
  { id: 'harassment', label: 'Harassment or bullying' },
  { id: 'hate', label: 'Hate speech' },
  { id: 'violence', label: 'Violence or threats' },
  { id: 'sexual', label: 'Sexual content' },
  { id: 'inappropriate', label: 'Inappropriate content' },
  { id: 'other', label: 'Other' },
];

export function ReportMessageModal({
  visible,
  onClose,
  messageId,
  messageType,
  reportedUserId,
  messagePreview,
}: ReportMessageModalProps) {
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReport = async () => {
    if (!selectedReason) {
      Alert.alert('Select a Reason', 'Please select a reason for reporting this message.');
      return;
    }

    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const reasonLabel = REPORT_REASONS.find((r) => r.id === selectedReason)?.label || selectedReason;
      const fullReason = additionalInfo.trim()
        ? `${reasonLabel}: ${additionalInfo.trim()}`
        : reasonLabel;

      const { error } = await supabase.from('message_reports').insert({
        reporter_id: user.id,
        message_id: messageId,
        message_type: messageType,
        reason: fullReason,
        reported_user_id: reportedUserId,
        status: 'pending',
      });

      if (error) throw error;

      onClose();
      setSelectedReason(null);
      setAdditionalInfo('');

      Alert.alert(
        'Report Submitted',
        'Thank you for reporting. Our team will review this message and take appropriate action.'
      );
    } catch (error: any) {
      console.error('Error reporting message:', error);
      Alert.alert('Error', error.message || 'Failed to submit report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.modal, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View style={styles.titleContainer}>
              <Flag size={24} color={theme.error} />
              <Text style={[styles.title, { color: theme.text }]}>Report Message</Text>
            </View>
            <TouchableOpacity onPress={onClose} disabled={loading}>
              <X size={24} color={theme.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {messagePreview && (
              <View style={[styles.messagePreview, { backgroundColor: theme.background }]}>
                <Text style={[styles.previewLabel, { color: theme.textSecondary }]}>Message:</Text>
                <Text style={[styles.previewText, { color: theme.text }]} numberOfLines={3}>
                  {messagePreview}
                </Text>
              </View>
            )}

            <Text style={[styles.sectionTitle, { color: theme.text }]}>Why are you reporting this message?</Text>

            <View style={styles.reasonsContainer}>
              {REPORT_REASONS.map((reason) => (
                <TouchableOpacity
                  key={reason.id}
                  style={[
                    styles.reasonButton,
                    { backgroundColor: theme.background },
                    selectedReason === reason.id && {
                      borderColor: theme.primary,
                      backgroundColor: `${theme.primary}15`,
                    },
                  ]}
                  onPress={() => setSelectedReason(reason.id)}
                  disabled={loading}
                >
                  <View
                    style={[
                      styles.radioOuter,
                      { borderColor: theme.border },
                      selectedReason === reason.id && { borderColor: theme.primary },
                    ]}
                  >
                    {selectedReason === reason.id && (
                      <View style={[styles.radioInner, { backgroundColor: theme.primary }]} />
                    )}
                  </View>
                  <Text
                    style={[
                      styles.reasonText,
                      { color: theme.text },
                      selectedReason === reason.id && { color: theme.primary, fontWeight: '600' },
                    ]}
                  >
                    {reason.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: theme.text }]}>Additional information (optional)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.background, color: theme.text }]}
              value={additionalInfo}
              onChangeText={setAdditionalInfo}
              placeholder="Provide more details about why you're reporting this message"
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={4}
              maxLength={500}
              editable={!loading}
            />

            <Text style={[styles.disclaimer, { color: theme.textSecondary }]}>
              False reports may result in action being taken on your account. Reports are reviewed by
              our moderation team.
            </Text>
          </ScrollView>

          <View style={[styles.actions, { borderTopColor: theme.border }]}>
            <TouchableOpacity
              style={[
                styles.button,
                { backgroundColor: theme.backgroundSecondary, borderColor: theme.border },
              ]}
              onPress={onClose}
              disabled={loading}
            >
              <Text style={[styles.cancelButtonText, { color: theme.text }]}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.button,
                { backgroundColor: theme.error },
                !selectedReason && styles.buttonDisabled,
              ]}
              onPress={handleReport}
              disabled={loading || !selectedReason}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.reportButtonText}>Submit Report</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    borderRadius: 16,
    width: '100%',
    maxWidth: 500,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  content: {
    padding: 20,
  },
  messagePreview: {
    padding: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  previewText: {
    fontSize: 14,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  reasonsContainer: {
    marginBottom: 20,
  },
  reasonButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  reasonText: {
    fontSize: 15,
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  disclaimer: {
    fontSize: 12,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  reportButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
