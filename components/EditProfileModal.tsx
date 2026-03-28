import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { X, Camera } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { decode } from 'base64-arraybuffer';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import { compressImage } from '@/lib/imageCompressor';

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function EditProfileModal({ visible, onClose }: EditProfileModalProps) {
  const { profile, user, refreshProfile } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const [username, setUsername] = useState(profile?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profilePicture, setProfilePicture] = useState<string | null>(profile?.profile_picture_url || null);
  const [newProfilePicture, setNewProfilePicture] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (visible) {
      setUsername(profile?.username || '');
      setEmail(user?.email || '');
      setProfilePicture(profile?.profile_picture_url || null);
      setNewProfilePicture(null);
    }
  }, [visible, profile, user]);

  const pickImage = async () => {
    try {
      setError('');
      setSuccess('');

      if (!user?.id) {
        setError('You must be logged in to upload a profile picture');
        return;
      }

      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permissionResult.granted) {
        setError('Camera roll permission is required');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const uri = result.assets[0].uri;
        setNewProfilePicture(uri);

        try {
          const publicUrl = await uploadProfilePicture(uri);

          const { error: updateError } = await supabase
            .from('profiles')
            .update({ profile_picture_url: publicUrl })
            .eq('user_id', user.id);

          if (updateError) {
            console.error('Database update error:', updateError);
            throw new Error(`Database update failed: ${updateError.message}`);
          }

          setProfilePicture(publicUrl);
          setNewProfilePicture(null);
          await refreshProfile();
          setSuccess('Profile picture updated!');
          setTimeout(() => setSuccess(''), 3000);
        } catch (err: any) {
          console.error('Upload/update error:', err);
          setError(err.message || 'Failed to upload profile picture');
          setNewProfilePicture(null);
        }
      }
    } catch (err: any) {
      console.error('Image picker error:', err);
      setError(err.message || 'Failed to pick image');
      setNewProfilePicture(null);
    }
  };

  const uploadProfilePicture = async (uri: string): Promise<string> => {
    setUploadingImage(true);
    try {
      console.log('Starting image compression...');
      const compressedUri = await compressImage(uri, {
        maxWidth: 800,
        maxHeight: 800,
        quality: 0.8,
      });
      console.log('Image compressed successfully');

      console.log('Fetching compressed image...');
      const response = await fetch(compressedUri);
      const blob = await response.blob();
      console.log(`Blob size: ${(blob.size / 1024).toFixed(2)}KB`);

      const arrayBuffer = await new Response(blob).arrayBuffer();
      const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuffer)));

      const timestamp = Date.now();
      const fileName = `${user?.id}/profile-${timestamp}.jpg`;

      console.log('Removing old profile pictures...');
      const { data: existingFiles } = await supabase.storage
        .from('profile-pictures')
        .list(user?.id || '');

      if (existingFiles && existingFiles.length > 0) {
        const filesToRemove = existingFiles.map(file => `${user?.id}/${file.name}`);
        await supabase.storage
          .from('profile-pictures')
          .remove(filesToRemove);
        console.log(`Removed ${filesToRemove.length} old files`);
      }

      console.log('Uploading new profile picture...');
      const { error: uploadError, data: uploadData } = await supabase.storage
        .from('profile-pictures')
        .upload(fileName, decode(base64), {
          contentType: 'image/jpeg',
          upsert: true,
        });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      console.log('Upload successful, getting public URL...');
      const { data } = supabase.storage
        .from('profile-pictures')
        .getPublicUrl(fileName);

      console.log('Profile picture uploaded:', data.publicUrl);
      return data.publicUrl;
    } catch (err: any) {
      console.error('Profile picture upload error:', err);
      throw err;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      let profilePictureUrl = profilePicture;

      if (newProfilePicture) {
        profilePictureUrl = await uploadProfilePicture(newProfilePicture);
      }

      const updates: any = {};
      if (username !== profile?.username) {
        updates.username = username;
      }
      if (profilePictureUrl !== profile?.profile_picture_url) {
        updates.profile_picture_url = profilePictureUrl;
      }

      if (Object.keys(updates).length > 0) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update(updates)
          .eq('user_id', user?.id);

        if (updateError) throw updateError;
      }

      if (email !== user?.email) {
        const { error: emailError } = await supabase.auth.updateUser({
          email: email,
        });

        if (emailError) throw emailError;
        setSuccess('Email update sent! Check your inbox to confirm.');
      } else {
        setSuccess('Profile updated successfully!');
      }

      await refreshProfile();

      setTimeout(() => {
        onClose();
        setSuccess('');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const displayPicture = newProfilePicture || profilePicture;

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={[styles.modal, { backgroundColor: theme.backgroundSecondary }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]}>Edit Profile</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <X size={24} color={theme.text} strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <View style={styles.avatarSection}>
              <View style={[styles.avatarContainer, { backgroundColor: theme.backgroundTertiary }]}>
                {displayPicture ? (
                  <Image source={{ uri: displayPicture }} style={styles.avatarImage} />
                ) : (
                  <Text style={[styles.avatarPlaceholder, { color: theme.text }]}>
                    {username.charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                style={[styles.changePhotoButton, { backgroundColor: theme.primary }]}
                onPress={pickImage}
                disabled={uploadingImage}
              >
                {uploadingImage ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Camera size={16} color="#fff" strokeWidth={2} />
                    <Text style={styles.changePhotoText}>
                      {displayPicture ? 'Change Photo' : 'Upload Photo'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>Username</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                value={username}
                onChangeText={setUsername}
                placeholder="Enter username"
                placeholderTextColor={theme.textSecondary}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>Email</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundTertiary, color: theme.text, borderColor: theme.border }]}
                value={email}
                onChangeText={setEmail}
                placeholder="Enter email"
                placeholderTextColor={theme.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={[styles.hint, { color: theme.textSecondary }]}>
                Changing your email will require verification
              </Text>
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}
            {success ? <Text style={styles.success}>{success}</Text> : null}

            <TouchableOpacity
              style={[styles.saveButton, loading && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveButtonText}>Save Changes</Text>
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
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'flex-end',
  },
  modal: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 8,
  },
  content: {
    padding: 20,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: 12,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 50,
  },
  avatarPlaceholder: {
    fontSize: 40,
    fontWeight: 'bold',
  },
  changePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  changePhotoText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
  },
  hint: {
    fontSize: 12,
    marginTop: 8,
  },
  error: {
    color: '#ef4444',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  success: {
    color: '#22c55e',
    fontSize: 14,
    marginBottom: 16,
    textAlign: 'center',
  },
  saveButton: {
    backgroundColor: '#2563eb',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
