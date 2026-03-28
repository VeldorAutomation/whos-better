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
} from 'react-native';
import { X, AlertTriangle } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { getTheme } from '@/lib/theme';
import { usePreferences } from '@/contexts/PreferencesContext';

interface BlockUserModalProps {
  visible: boolean;
  onClose: () => void;
  userId: string;
  username: string;
  onBlockSuccess?: () => void;
}

export function BlockUserModal({
  visible,
  onClose,
  userId,
  username,
  onBlockSuccess,
}: BlockUserModalProps) {
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleBlock = async () => {
    if (!userId) return;

    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase.from('user_blocks').insert({
        blocker_id: user.id,
        blocked_id: userId,
        reason: reason.trim() || null,
      });

      if (error) throw error;

      onBlockSuccess?.();
      onClose();
      setReason('');

      Alert.alert(
        'User Blocked',
        `${username} has been blocked. You will no longer see their content or receive messages from them.`
      );
    } catch (error: any) {
      console.error('Error blocking user:', error);
      Alert.alert('Error', error.message || 'Failed to block user');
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
              <AlertTriangle size={24} color={theme.error} />
              <Text style={[styles.title, { color: theme.text }]}>Block User</Text>
            </View>
            <TouchableOpacity onPress={onClose} disabled={loading}>
              <X size={24} color={theme.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <Text style={[styles.warningText, { color: theme.text }]}>
              Are you sure you want to block{' '}
              <Text style={[styles.username, { color: theme.primary }]}>{username}</Text>?
            </Text>

            <View style={[styles.infoBox, { backgroundColor: theme.background }]}>
              <Text style={[styles.infoText, { color: theme.text }]}>When you block someone:</Text>
              <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
                • They won't be able to send you messages
              </Text>
              <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
                • You won't see their posts or activities
              </Text>
              <Text style={[styles.bulletPoint, { color: theme.textSecondary }]}>
                • They won't be notified
              </Text>
            </View>

            <Text style={[styles.label, { color: theme.text }]}>Reason (optional)</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.background, color: theme.text }]}
              value={reason}
              onChangeText={setReason}
              placeholder="Why are you blocking this user?"
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={3}
              maxLength={500}
              editable={!loading}
            />
          </View>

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
              style={[styles.button, { backgroundColor: theme.error }]}
              onPress={handleBlock}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.blockButtonText}>Block User</Text>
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
    maxHeight: '80%',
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
  warningText: {
    fontSize: 16,
    marginBottom: 20,
    lineHeight: 24,
  },
  username: {
    fontWeight: '700',
  },
  infoBox: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  infoText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  bulletPoint: {
    fontSize: 14,
    marginLeft: 8,
    marginTop: 4,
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
    minHeight: 80,
    textAlignVertical: 'top',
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
  blockButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
