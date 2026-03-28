import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  ScrollView,
  Image,
} from 'react-native';
import { Trophy, Upload, X, Play, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { sendChallengeNotification } from '@/lib/notifications';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import * as ImagePicker from 'expo-image-picker';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { compressVideo } from '@/lib/videoCompressor';
import { decode } from 'base64-arraybuffer';
import Avatar from '@/components/Avatar';
import VideoPlayer from '@/components/VideoPlayer';
import { useRouter } from 'expo-router';

interface ChallengeCardProps {
  challenge: {
    id: string;
    title: string;
    exercise_name: string;
    target_amount: number;
    target_unit: string;
    end_time: string;
    status: string;
  };
}

interface Participant {
  user_id: string;
  current_progress: number;
  completed: boolean;
  username?: string;
  profile_picture_url?: string;
}

interface ProgressUpdate {
  id: string;
  user_id: string;
  amount: number;
  video_url: string | null;
  notes: string | null;
  created_at: string;
  username?: string;
  profile_picture_url?: string;
}

export default function ChallengeCard({ challenge }: ChallengeCardProps) {
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const router = useRouter();

  const [participants, setParticipants] = useState<Participant[]>([]);
  const [progressUpdates, setProgressUpdates] = useState<ProgressUpdate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [updateAmount, setUpdateAmount] = useState('');
  const [updateNotes, setUpdateNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [showProgressUpdates, setShowProgressUpdates] = useState(false);
  const [videoPlayerVisible, setVideoPlayerVisible] = useState(false);
  const [selectedVideoUrl, setSelectedVideoUrl] = useState<string | null>(null);
  const [videoThumbnails, setVideoThumbnails] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    loadParticipants();
    loadProgressUpdates();

    const participantsChannel = supabase
      .channel(`challenge:${challenge.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'challenge_participants',
          filter: `challenge_id=eq.${challenge.id}`,
        },
        () => {
          loadParticipants();
        }
      )
      .subscribe();

    const progressChannel = supabase
      .channel(`challenge-progress:${challenge.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'challenge_progress_updates',
          filter: `challenge_id=eq.${challenge.id}`,
        },
        () => {
          loadProgressUpdates();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(participantsChannel);
      supabase.removeChannel(progressChannel);
    };
  }, [challenge.id]);

  const loadParticipants = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('challenge_participants')
        .select(`
          user_id,
          current_progress,
          completed,
          profiles:user_id (username, profile_picture_url)
        `)
        .eq('challenge_id', challenge.id);

      if (error) throw error;

      const formattedParticipants: Participant[] = (data || []).map((p: any) => ({
        user_id: p.user_id,
        current_progress: p.current_progress,
        completed: p.completed,
        username: p.profiles?.username || 'Unknown',
        profile_picture_url: p.profiles?.profile_picture_url,
      }));

      setParticipants(formattedParticipants);
    } catch (error) {
      console.error('Error loading participants:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProgressUpdates = async () => {
    try {
      const { data, error } = await supabase
        .from('challenge_progress_updates')
        .select(`
          id,
          user_id,
          amount,
          video_url,
          notes,
          created_at,
          profiles:user_id (username, profile_picture_url)
        `)
        .eq('challenge_id', challenge.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedUpdates: ProgressUpdate[] = (data || []).map((u: any) => ({
        id: u.id,
        user_id: u.user_id,
        amount: u.amount,
        video_url: u.video_url,
        notes: u.notes,
        created_at: u.created_at,
        username: u.profiles?.username || 'Unknown',
        profile_picture_url: u.profiles?.profile_picture_url,
      }));

      setProgressUpdates(formattedUpdates);

      formattedUpdates.forEach((update) => {
        if (update.video_url) {
          generateThumbnail(update.id, update.video_url);
        }
      });
    } catch (error) {
      console.error('Error loading progress updates:', error);
    }
  };

  const generateThumbnail = async (updateId: string, videoUrl: string) => {
    try {
      const { uri } = await VideoThumbnails.getThumbnailAsync(videoUrl, {
        time: 1000,
      });
      setVideoThumbnails((prev) => ({ ...prev, [updateId]: uri }));
    } catch (error) {
      console.error('Error generating thumbnail:', error);
    }
  };

  const handleViewProfile = (userId: string, username: string) => {
    router.push(`/user/${userId}?username=${username}`);
  };

  const handlePlayVideo = (videoUrl: string) => {
    setSelectedVideoUrl(videoUrl);
    setVideoPlayerVisible(true);
  };

  const pickVideo = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert('Sorry, we need camera roll permissions to upload videos!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'videos' as any,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled && result.assets[0]) {
      setSelectedVideo(result.assets[0].uri);
    }
  };

  const handleUpdateProgress = async () => {
    if (!user || !updateAmount) return;

    try {
      setUploading(true);

      let videoUrl = null;

      if (selectedVideo) {
        const compressedUri = await compressVideo(selectedVideo);
        const response = await fetch(compressedUri);
        const blob = await response.blob();

        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            const base64Data = result.split(',')[1];
            resolve(base64Data);
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        const fileName = `challenge_${challenge.id}_${user.id}_${Date.now()}.mp4`;
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('training-videos')
          .upload(fileName, decode(base64), {
            contentType: 'video/mp4',
          });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from('training-videos').getPublicUrl(uploadData.path);
        videoUrl = urlData.publicUrl;
      }

      const { error: updateError } = await supabase.from('challenge_progress_updates').insert({
        challenge_id: challenge.id,
        user_id: user.id,
        amount: parseFloat(updateAmount),
        video_url: videoUrl,
        notes: updateNotes,
      });

      if (updateError) throw updateError;

      const currentParticipant = participants.find((p) => p.user_id === user.id);
      const newProgress = (currentParticipant?.current_progress || 0) + parseFloat(updateAmount);
      const isCompleted = newProgress >= challenge.target_amount;

      const { error: participantError } = await supabase
        .from('challenge_participants')
        .update({
          current_progress: newProgress,
          completed: isCompleted,
        })
        .eq('challenge_id', challenge.id)
        .eq('user_id', user.id);

      if (participantError) throw participantError;

      sendChallengeNotification(challenge.id, user.id);

      setUpdateAmount('');
      setUpdateNotes('');
      setSelectedVideo(null);
      setShowUpdateModal(false);
      loadParticipants();
    } catch (error) {
      console.error('Error updating progress:', error);
    } finally {
      setUploading(false);
    }
  };

  const getTimeRemaining = () => {
    const now = new Date();
    const end = new Date(challenge.end_time);
    const diff = end.getTime() - now.getTime();

    if (diff <= 0) return 'Ended';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h left`;
    }

    return `${hours}h ${minutes}m left`;
  };

  const isExpired = () => {
    const now = new Date();
    const end = new Date(challenge.end_time);
    return end.getTime() - now.getTime() <= 0;
  };

  const myParticipant = participants.find((p) => p.user_id === user?.id);
  const progressPercentage = myParticipant
    ? Math.min((myParticipant.current_progress / challenge.target_amount) * 100, 100)
    : 0;

  const expired = isExpired();
  const allCompleted = participants.length > 0 && participants.every(p => p.completed);

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundSecondary }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Trophy size={20} color={expired || allCompleted ? theme.textSecondary : theme.primary} strokeWidth={2} />
          <Text style={[styles.title, { color: theme.text }]}>{challenge.title}</Text>
          {(expired || allCompleted) && (
            <View style={[styles.statusBadge, { backgroundColor: allCompleted ? theme.success + '30' : theme.backgroundTertiary }]}>
              <Text style={[styles.statusText, { color: allCompleted ? theme.success : theme.textSecondary }]}>
                {allCompleted ? 'Completed' : 'Ended'}
              </Text>
            </View>
          )}
        </View>
        <Text style={[styles.timeRemaining, { color: theme.textSecondary }]}>
          {getTimeRemaining()}
        </Text>
      </View>

      {loading ? (
        <ActivityIndicator size="small" color={theme.text} style={styles.loading} />
      ) : (
        <>
          <View style={styles.participantsContainer}>
            {participants.map((participant) => {
              const percentage = Math.min((participant.current_progress / challenge.target_amount) * 100, 100);
              return (
                <View key={participant.user_id} style={styles.participantRow}>
                  <TouchableOpacity
                    onPress={() =>
                      participant.user_id !== user?.id &&
                      handleViewProfile(participant.user_id, participant.username || 'Unknown')
                    }
                    disabled={participant.user_id === user?.id}
                  >
                    <Avatar
                      profile={{
                        username: participant.username,
                        profile_picture_url: participant.profile_picture_url,
                      } as any}
                      size={36}
                      backgroundColor={theme.backgroundTertiary}
                      textColor={theme.text}
                    />
                  </TouchableOpacity>
                  <View style={styles.participantInfo}>
                    <TouchableOpacity
                      onPress={() =>
                        participant.user_id !== user?.id &&
                        handleViewProfile(participant.user_id, participant.username || 'Unknown')
                      }
                      disabled={participant.user_id === user?.id}
                    >
                      <Text style={[styles.participantName, { color: theme.text }]}>
                        {participant.user_id === user?.id ? 'You' : participant.username}
                      </Text>
                    </TouchableOpacity>
                    <View style={styles.progressContainer}>
                      <View style={[styles.progressBar, { backgroundColor: theme.backgroundTertiary }]}>
                        <View
                          style={[
                            styles.progressFill,
                            { backgroundColor: theme.primary, width: `${percentage}%` },
                          ]}
                        />
                      </View>
                      <Text style={[styles.progressText, { color: theme.textSecondary }]}>
                        {participant.current_progress}/{challenge.target_amount} {challenge.target_unit}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>

          {progressUpdates.length > 0 && (
            <>
              <TouchableOpacity
                style={styles.progressUpdatesToggle}
                onPress={() => setShowProgressUpdates(!showProgressUpdates)}
              >
                <Text style={[styles.progressUpdatesText, { color: theme.text }]}>
                  Recent Updates ({progressUpdates.length})
                </Text>
                {showProgressUpdates ? (
                  <ChevronUp size={20} color={theme.text} strokeWidth={2} />
                ) : (
                  <ChevronDown size={20} color={theme.text} strokeWidth={2} />
                )}
              </TouchableOpacity>

              {showProgressUpdates && (
                <View style={[styles.progressUpdatesList, { backgroundColor: theme.backgroundTertiary }]}>
                  {progressUpdates.map((update) => (
                    <View key={update.id} style={styles.progressUpdateItem}>
                      <View style={styles.updateHeader}>
                        <TouchableOpacity
                          onPress={() =>
                            update.user_id !== user?.id &&
                            handleViewProfile(update.user_id, update.username || 'Unknown')
                          }
                          disabled={update.user_id === user?.id}
                          style={styles.updateUserInfo}
                        >
                          <Avatar
                            profile={{
                              username: update.username,
                              profile_picture_url: update.profile_picture_url,
                            } as any}
                            size={32}
                            backgroundColor={theme.backgroundSecondary}
                            textColor={theme.text}
                          />
                          <View style={styles.updateTextInfo}>
                            <Text style={[styles.updateUsername, { color: theme.text }]}>
                              {update.user_id === user?.id ? 'You' : update.username}
                            </Text>
                            <Text style={[styles.updateAmount, { color: theme.primary }]}>
                              +{update.amount} {challenge.target_unit}
                            </Text>
                          </View>
                        </TouchableOpacity>
                        <Text style={[styles.updateTime, { color: theme.textSecondary }]}>
                          {new Date(update.created_at).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Text>
                      </View>
                      {update.notes && (
                        <Text style={[styles.updateNotes, { color: theme.textSecondary }]}>
                          {update.notes}
                        </Text>
                      )}
                      {update.video_url && (
                        <TouchableOpacity
                          style={styles.videoThumbnailContainer}
                          onPress={() => handlePlayVideo(update.video_url!)}
                        >
                          {videoThumbnails[update.id] ? (
                            <>
                              <Image
                                source={{ uri: videoThumbnails[update.id] }}
                                style={styles.videoThumbnail}
                              />
                              <View style={styles.playIconOverlay}>
                                <Play size={32} color="#fff" strokeWidth={2} fill="#fff" />
                              </View>
                            </>
                          ) : (
                            <View style={[styles.videoThumbnail, { backgroundColor: theme.backgroundSecondary }]}>
                              <ActivityIndicator size="small" color={theme.primary} />
                            </View>
                          )}
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </>
          )}

          {myParticipant?.completed && (
            <View style={[styles.completedBadge, { backgroundColor: theme.success + '20' }]}>
              <Text style={[styles.completedText, { color: theme.success }]}>Challenge Completed!</Text>
              <Text style={[styles.completedSubtext, { color: theme.textSecondary }]}>
                {myParticipant.current_progress > challenge.target_amount
                  ? `You did ${myParticipant.current_progress - challenge.target_amount} ${challenge.target_unit} extra!`
                  : 'Keep going to do even more!'}
              </Text>
            </View>
          )}

          {myParticipant && !expired && (
            <TouchableOpacity
              style={[styles.updateButton, { backgroundColor: myParticipant.completed ? theme.success : theme.primary }]}
              onPress={() => setShowUpdateModal(true)}
            >
              <Text style={styles.updateButtonText}>
                {myParticipant.completed ? 'Do More' : 'Update Progress'}
              </Text>
            </TouchableOpacity>
          )}
        </>
      )}

      <Modal visible={showUpdateModal} animationType="slide" transparent onRequestClose={() => setShowUpdateModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: theme.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.backgroundSecondary }]}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {myParticipant?.completed ? 'Do More' : 'Update Progress'}
              </Text>
              <TouchableOpacity onPress={() => setShowUpdateModal(false)}>
                <X size={24} color={theme.text} strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              <View style={styles.modalSection}>
                <Text style={[styles.modalLabel, { color: theme.text }]}>Amount Completed</Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.backgroundTertiary }]}
                  placeholder={`e.g., 50 ${challenge.target_unit}`}
                  placeholderTextColor={theme.textSecondary}
                  value={updateAmount}
                  onChangeText={setUpdateAmount}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.modalSection}>
                <Text style={[styles.modalLabel, { color: theme.text }]}>Notes (Optional)</Text>
                <TextInput
                  style={[styles.modalInput, styles.modalTextArea, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.backgroundTertiary }]}
                  placeholder="How did it go?"
                  placeholderTextColor={theme.textSecondary}
                  value={updateNotes}
                  onChangeText={setUpdateNotes}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.modalSection}>
                <Text style={[styles.modalLabel, { color: theme.text }]}>Video Evidence (Optional)</Text>
                <TouchableOpacity
                  style={[styles.uploadButton, { backgroundColor: theme.backgroundSecondary, borderColor: theme.backgroundTertiary }]}
                  onPress={pickVideo}
                >
                  <Upload size={20} color={theme.text} strokeWidth={2} />
                  <Text style={[styles.uploadButtonText, { color: theme.text }]}>
                    {selectedVideo ? 'Video Selected' : 'Upload Video'}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={[
                  styles.submitButton,
                  { backgroundColor: theme.primary },
                  (!updateAmount || uploading) && styles.submitButtonDisabled,
                ]}
                onPress={handleUpdateProgress}
                disabled={!updateAmount || uploading}
              >
                {uploading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitButtonText}>Submit Update</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {selectedVideoUrl && (
        <VideoPlayer
          visible={videoPlayerVisible}
          videoUri={selectedVideoUrl}
          onClose={() => {
            setVideoPlayerVisible(false);
            setSelectedVideoUrl(null);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 16,
    marginVertical: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    flexShrink: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  timeRemaining: {
    fontSize: 12,
  },
  loading: {
    paddingVertical: 20,
  },
  participantsContainer: {
    gap: 12,
  },
  participantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  participantInfo: {
    flex: 1,
    gap: 4,
  },
  participantName: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressContainer: {
    gap: 4,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
  },
  updateButton: {
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  updateButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  completedBadge: {
    marginTop: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    gap: 4,
  },
  completedText: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  completedSubtext: {
    fontSize: 13,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    height: '70%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  modalSection: {
    marginBottom: 20,
  },
  modalLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  modalInput: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    fontSize: 16,
    borderWidth: 1,
  },
  modalTextArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  submitButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  progressUpdatesToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 8,
  },
  progressUpdatesText: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressUpdatesList: {
    marginTop: 8,
    borderRadius: 12,
    padding: 12,
    gap: 16,
  },
  progressUpdateItem: {
    gap: 8,
  },
  updateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  updateUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  updateTextInfo: {
    flex: 1,
  },
  updateUsername: {
    fontSize: 14,
    fontWeight: '600',
  },
  updateAmount: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  updateTime: {
    fontSize: 11,
  },
  updateNotes: {
    fontSize: 13,
    lineHeight: 18,
  },
  videoThumbnailContainer: {
    marginTop: 8,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  videoThumbnail: {
    width: '100%',
    height: 180,
    borderRadius: 12,
  },
  playIconOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
});
