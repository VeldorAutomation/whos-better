import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Image,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Send, ArrowLeft, Plus, Trophy, ArrowDown, ImageIcon, Video, Play } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';
import CreateChallengeModal from '@/components/CreateChallengeModal';
import ChallengeCard from '@/components/ChallengeCard';
import Avatar from '@/components/Avatar';
import { ReportMessageModal } from '@/components/ReportMessageModal';
import * as ImagePicker from 'expo-image-picker';
import { decode } from 'base64-arraybuffer';
import { compressImage } from '@/lib/imageCompressor';
import { compressVideo } from '@/lib/videoCompressor';
import VideoPlayer from '@/components/VideoPlayer';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';

interface Message {
  id: string;
  content: string;
  sender_id: string;
  sender_username?: string;
  sender_profile_picture?: string;
  created_at: string;
  isOwn: boolean;
  type: 'message';
  image_url?: string;
  video_url?: string;
  media_type?: 'image' | 'video';
}

interface Challenge {
  id: string;
  title: string;
  exercise_name: string;
  target_amount: number;
  target_unit: string;
  end_time: string;
  status: string;
  created_at: string;
  created_by: string;
  type: 'challenge';
}

type ChatItem = Message | Challenge;

export default function ChatDetail() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);
  const scrollViewRef = useRef<ScrollView>(null);
  const { markChatAsRead } = useUnreadNotifications();

  const chatId = params.id as string;
  const chatName = params.name as string;
  const chatType = params.type as 'friend' | 'group';
  const friendUserId = params.userId as string;

  const [messages, setMessages] = useState<Message[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [showCreateChallenge, setShowCreateChallenge] = useState(false);
  const [showScrollToChallenge, setShowScrollToChallenge] = useState(false);
  const [myProfilePicture, setMyProfilePicture] = useState<string | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [selectedVideoUrl, setSelectedVideoUrl] = useState<string | null>(null);
  const [videoPlayerVisible, setVideoPlayerVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [messageToReport, setMessageToReport] = useState<Message | null>(null);
  const scrollViewLayoutRef = useRef({ height: 0, contentHeight: 0 });
  const latestChallengeRef = useRef<View>(null);

  const chatItems: ChatItem[] = [
    ...messages.map(m => ({ ...m, type: 'message' as const })),
    ...challenges.map(c => ({ ...c, type: 'challenge' as const }))
  ].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    scrollViewLayoutRef.current = { height: layoutMeasurement.height, contentHeight: contentSize.height };

    const isNearBottom = contentSize.height - contentOffset.y - layoutMeasurement.height < 300;
    setShowScrollToChallenge(!isNearBottom && challenges.length > 0);
  };

  const scrollToChallenge = () => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  };

  useEffect(() => {
    loadMessages();
    loadChallenges();

    if (chatType === 'friend') {
      const channel = supabase
        .channel(`chat:${chatId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'direct_messages',
            filter: `receiver_id=eq.${user?.id}`,
          },
          (payload) => {
            if (payload.new.sender_id === friendUserId || payload.new.receiver_id === friendUserId) {
              handleNewMessage(payload.new);
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'direct_messages',
            filter: `sender_id=eq.${user?.id}`,
          },
          (payload) => {
            if (payload.new.sender_id === friendUserId || payload.new.receiver_id === friendUserId) {
              handleNewMessage(payload.new);
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table: 'direct_messages',
          },
          (payload) => {
            setMessages((prev) => prev.filter((msg) => msg.id !== payload.old.id));
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'challenges',
            filter: `chat_id=eq.${chatId}`,
          },
          () => {
            loadChallenges();
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table: 'challenges',
            filter: `chat_id=eq.${chatId}`,
          },
          (payload) => {
            setChallenges((prev) => prev.filter((c) => c.id !== payload.old.id));
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      const channel = supabase
        .channel(`chat:${chatId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'group_messages',
            filter: `group_id=eq.${chatId}`,
          },
          (payload) => {
            handleNewMessage(payload.new);
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table: 'group_messages',
          },
          (payload) => {
            setMessages((prev) => prev.filter((msg) => msg.id !== payload.old.id));
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'challenges',
            filter: `chat_id=eq.${chatId}`,
          },
          () => {
            loadChallenges();
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'DELETE',
            schema: 'public',
            table: 'challenges',
            filter: `chat_id=eq.${chatId}`,
          },
          (payload) => {
            setChallenges((prev) => prev.filter((c) => c.id !== payload.old.id));
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [chatId, chatType, user?.id, friendUserId]);

  const loadChallenges = async () => {
    try {
      const { data, error } = await supabase
        .from('challenges')
        .select('id, title, exercise_name, target_amount, target_unit, end_time, status, created_at, created_by')
        .eq('chat_id', chatId)
        .eq('chat_type', chatType)
        .order('created_at', { ascending: true });

      if (error) throw error;
      console.log(`Loaded ${(data || []).length} challenges for chat ${chatId}`);
      setChallenges(data || []);
    } catch (error) {
      console.error('Error loading challenges:', error);
    }
  };

  const loadMessages = async () => {
    try {
      setLoading(true);

      if (chatType === 'friend') {
        const { data, error } = await supabase
          .from('direct_messages')
          .select('id, content, sender_id, created_at, image_url, video_url, media_type')
          .or(`and(sender_id.eq.${user?.id},receiver_id.eq.${friendUserId}),and(sender_id.eq.${friendUserId},receiver_id.eq.${user?.id})`)
          .order('created_at', { ascending: true });

        if (error) throw error;

        const { data: senderProfile } = await supabase
          .from('profiles')
          .select('username, profile_picture_url')
          .eq('user_id', friendUserId)
          .maybeSingle();

        const { data: myProfile } = await supabase
          .from('profiles')
          .select('profile_picture_url')
          .eq('user_id', user?.id)
          .maybeSingle();

        setMyProfilePicture(myProfile?.profile_picture_url);

        const formattedMessages: Message[] = (data || []).map((msg: any) => ({
          id: msg.id,
          content: msg.content,
          sender_id: msg.sender_id,
          sender_username: msg.sender_id === user?.id ? 'You' : senderProfile?.username || 'Unknown',
          sender_profile_picture: msg.sender_id === user?.id ? myProfile?.profile_picture_url : senderProfile?.profile_picture_url,
          created_at: msg.created_at,
          isOwn: msg.sender_id === user?.id,
          type: 'message',
          image_url: msg.image_url,
          video_url: msg.video_url,
          media_type: msg.media_type,
        }));

        setMessages(formattedMessages);

        markChatAsRead(friendUserId, 'friend');
      } else {
        const { data, error } = await supabase
          .from('group_messages')
          .select(`
            id,
            content,
            user_id,
            created_at,
            image_url,
            video_url,
            media_type,
            profiles:user_id (username, profile_picture_url)
          `)
          .eq('group_id', chatId)
          .order('created_at', { ascending: true });

        if (error) throw error;

        const { data: myProfile } = await supabase
          .from('profiles')
          .select('profile_picture_url')
          .eq('user_id', user?.id)
          .maybeSingle();

        setMyProfilePicture(myProfile?.profile_picture_url);

        const formattedMessages: Message[] = (data || []).map((msg: any) => ({
          id: msg.id,
          content: msg.content,
          sender_id: msg.user_id,
          sender_username: msg.user_id === user?.id ? 'You' : msg.profiles?.username || 'Unknown',
          sender_profile_picture: msg.user_id === user?.id ? myProfile?.profile_picture_url : msg.profiles?.profile_picture_url,
          created_at: msg.created_at,
          isOwn: msg.user_id === user?.id,
          type: 'message',
          image_url: msg.image_url,
          video_url: msg.video_url,
          media_type: msg.media_type,
        }));

        setMessages(formattedMessages);

        markChatAsRead(chatId, 'group');
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewMessage = async (newMessage: any) => {
    if (messages.some((msg) => msg.id === newMessage.id)) {
      return;
    }

    let senderUsername = 'Unknown';
    let senderProfilePicture;

    if (newMessage.sender_id === user?.id || newMessage.user_id === user?.id) {
      senderUsername = 'You';
      const { data: myProfile } = await supabase
        .from('profiles')
        .select('profile_picture_url')
        .eq('user_id', user?.id)
        .maybeSingle();
      senderProfilePicture = myProfile?.profile_picture_url;
    } else {
      const senderId = newMessage.sender_id || newMessage.user_id;
      const { data: profile } = await supabase
        .from('profiles')
        .select('username, profile_picture_url')
        .eq('user_id', senderId)
        .maybeSingle();

      senderUsername = profile?.username || 'Unknown';
      senderProfilePicture = profile?.profile_picture_url;
    }

    const formattedMessage: Message = {
      id: newMessage.id,
      content: newMessage.content || '',
      sender_id: newMessage.sender_id || newMessage.user_id,
      sender_username: senderUsername,
      sender_profile_picture: senderProfilePicture,
      created_at: newMessage.created_at,
      isOwn: (newMessage.sender_id || newMessage.user_id) === user?.id,
      type: 'message',
      image_url: newMessage.image_url,
      video_url: newMessage.video_url,
      media_type: newMessage.media_type,
    };

    setMessages((prev) => {
      if (prev.some((msg) => msg.id === formattedMessage.id)) {
        return prev;
      }
      return [...prev, formattedMessage];
    });

    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const sendMessage = async () => {
    if (!messageText.trim() || sending) return;

    const tempMessage: Message = {
      id: `temp-${Date.now()}`,
      content: messageText.trim(),
      sender_id: user?.id || '',
      sender_username: 'You',
      sender_profile_picture: myProfilePicture,
      created_at: new Date().toISOString(),
      isOwn: true,
      type: 'message',
    };

    setMessages((prev) => [...prev, tempMessage]);
    const currentMessage = messageText.trim();
    setMessageText('');
    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      setSending(true);

      if (chatType === 'friend') {
        const { data, error } = await supabase
          .from('direct_messages')
          .insert({
            sender_id: user?.id,
            receiver_id: friendUserId,
            content: currentMessage,
          })
          .select()
          .single();

        if (error) throw error;

        setMessages((prev) =>
          prev.map((msg) => (msg.id === tempMessage.id ? { ...tempMessage, id: data.id } : msg))
        );
      } else {
        const { data, error } = await supabase
          .from('group_messages')
          .insert({
            group_id: chatId,
            user_id: user?.id,
            content: currentMessage,
            type: 'text',
          })
          .select()
          .single();

        if (error) throw error;

        setMessages((prev) =>
          prev.map((msg) => (msg.id === tempMessage.id ? { ...tempMessage, id: data.id } : msg))
        );
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages((prev) => prev.filter((msg) => msg.id !== tempMessage.id));
      setMessageText(currentMessage);
    } finally {
      setSending(false);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert('Sorry, we need camera roll permissions to upload images!');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images' as any,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled && result.assets[0]) {
      sendMediaMessage(result.assets[0].uri, 'image');
    }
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
      sendMediaMessage(result.assets[0].uri, 'video');
    }
  };

  const deleteMessage = async (messageId: string) => {
    try {
      if (chatType === 'friend') {
        const { error } = await supabase
          .from('direct_messages')
          .delete()
          .eq('id', messageId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('group_messages')
          .delete()
          .eq('id', messageId);

        if (error) throw error;
      }

      setMessages((prev) => prev.filter((msg) => msg.id !== messageId));
    } catch (error) {
      console.error('Error deleting message:', error);
      Alert.alert('Error', 'Failed to delete message. Please try again.');
    }
  };

  const deleteChallenge = async (challengeId: string) => {
    try {
      const { error } = await supabase
        .from('challenges')
        .delete()
        .eq('id', challengeId);

      if (error) throw error;

      setChallenges((prev) => prev.filter((c) => c.id !== challengeId));
    } catch (error) {
      console.error('Error deleting challenge:', error);
      Alert.alert('Error', 'Failed to delete challenge. Please try again.');
    }
  };

  const handleMessageLongPress = (message: Message) => {
    const actions: any[] = [];

    if (message.isOwn) {
      actions.push({
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteMessage(message.id),
      });
    } else {
      actions.push({
        text: 'Report',
        style: 'destructive',
        onPress: () => {
          setMessageToReport(message);
          setReportModalVisible(true);
        },
      });
    }

    actions.push({
      text: 'Cancel',
      style: 'cancel',
    });

    Alert.alert(
      'Message Options',
      message.isOwn ? 'Delete this message?' : 'Report this message?',
      actions
    );
  };

  const handleDeleteChallenge = (challenge: Challenge) => {
    if (challenge.created_by !== user?.id) {
      Alert.alert('Error', 'You can only delete challenges you created');
      return;
    }

    Alert.alert(
      'Delete Challenge',
      'Are you sure you want to delete this challenge? This cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteChallenge(challenge.id),
        },
      ]
    );
  };

  const sendMediaMessage = async (uri: string, mediaType: 'image' | 'video') => {
    if (!user || uploading) return;

    try {
      setUploading(true);
      setShowPlusMenu(false);

      let compressedUri = uri;
      if (mediaType === 'image') {
        compressedUri = await compressImage(uri);
      } else {
        compressedUri = await compressVideo(uri);
      }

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

      const fileExt = mediaType === 'image' ? 'jpg' : 'mp4';
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      const contentType = mediaType === 'image' ? 'image/jpeg' : 'video/mp4';

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('chat-media')
        .upload(fileName, decode(base64), {
          contentType,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from('chat-media').getPublicUrl(uploadData.path);
      const mediaUrl = urlData.publicUrl;

      const tempMessage: Message = {
        id: `temp-${Date.now()}`,
        content: '',
        sender_id: user.id,
        sender_username: 'You',
        sender_profile_picture: myProfilePicture,
        created_at: new Date().toISOString(),
        isOwn: true,
        type: 'message',
        image_url: mediaType === 'image' ? mediaUrl : undefined,
        video_url: mediaType === 'video' ? mediaUrl : undefined,
        media_type: mediaType,
      };

      setMessages((prev) => [...prev, tempMessage]);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);

      if (chatType === 'friend') {
        const { data, error } = await supabase
          .from('direct_messages')
          .insert({
            sender_id: user.id,
            receiver_id: friendUserId,
            content: '',
            image_url: mediaType === 'image' ? mediaUrl : null,
            video_url: mediaType === 'video' ? mediaUrl : null,
            media_type: mediaType,
          })
          .select()
          .single();

        if (error) throw error;

        setMessages((prev) =>
          prev.map((msg) => (msg.id === tempMessage.id ? { ...tempMessage, id: data.id } : msg))
        );
      } else {
        const { data, error } = await supabase
          .from('group_messages')
          .insert({
            group_id: chatId,
            user_id: user.id,
            content: '',
            type: 'media',
            image_url: mediaType === 'image' ? mediaUrl : null,
            video_url: mediaType === 'video' ? mediaUrl : null,
            media_type: mediaType,
          })
          .select()
          .single();

        if (error) throw error;

        setMessages((prev) =>
          prev.map((msg) => (msg.id === tempMessage.id ? { ...tempMessage, id: data.id } : msg))
        );
      }
    } catch (error) {
      console.error('Error sending media:', error);
      alert('Failed to send media. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { borderBottomColor: theme.backgroundSecondary }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>{chatName}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.text} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { borderBottomColor: theme.backgroundSecondary }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color={theme.text} strokeWidth={2} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>{chatName}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        contentContainerStyle={styles.messagesContent}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {chatItems.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              No messages yet. Start the conversation!
            </Text>
          </View>
        ) : (
          <>
            {chatItems.map((item, index) => {
              const isLastChallenge = item.type === 'challenge' &&
                index === chatItems.findLastIndex(i => i.type === 'challenge');

              if (item.type === 'message') {
                return (
                  <View
                    key={item.id}
                    style={[
                      styles.messageRow,
                      item.isOwn ? styles.ownMessageRow : styles.otherMessageRow,
                    ]}
                  >
                    {!item.isOwn && (
                      <TouchableOpacity
                        onPress={() =>
                          router.push(`/user/${item.sender_id}?username=${item.sender_username || 'Unknown'}`)
                        }
                      >
                        <Avatar
                          profile={{
                            username: item.sender_username,
                            profile_picture_url: item.sender_profile_picture,
                          } as any}
                          size={32}
                          backgroundColor={theme.backgroundTertiary}
                          textColor={theme.text}
                        />
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onLongPress={() => handleMessageLongPress(item)}
                      delayLongPress={500}
                      style={[
                        styles.messageBubble,
                        item.isOwn ? styles.ownMessage : styles.otherMessage,
                        {
                          backgroundColor: item.isOwn ? theme.primary : theme.backgroundSecondary,
                        },
                      ]}
                    >
                      {!item.isOwn && chatType === 'group' && (
                        <TouchableOpacity
                          onPress={() =>
                            router.push(`/user/${item.sender_id}?username=${item.sender_username || 'Unknown'}`)
                          }
                        >
                          <Text style={[styles.senderName, { color: theme.textSecondary }]}>
                            {item.sender_username}
                          </Text>
                        </TouchableOpacity>
                      )}
                      {item.image_url && (
                        <Image
                          source={{ uri: item.image_url }}
                          style={styles.messageImage}
                          resizeMode="cover"
                        />
                      )}
                      {item.video_url && (
                        <TouchableOpacity
                          style={styles.videoContainer}
                          onPress={() => {
                            setSelectedVideoUrl(item.video_url!);
                            setVideoPlayerVisible(true);
                          }}
                        >
                          <View style={[styles.videoOverlay, { backgroundColor: theme.background + '80' }]}>
                            <Play size={48} color="#fff" strokeWidth={2} fill="#fff" />
                          </View>
                        </TouchableOpacity>
                      )}
                      {item.content && (
                        <Text style={[styles.messageText, { color: item.isOwn ? '#fff' : theme.text }]}>
                          {item.content}
                        </Text>
                      )}
                      <Text
                        style={[
                          styles.messageTime,
                          { color: item.isOwn ? 'rgba(255,255,255,0.7)' : theme.textSecondary },
                        ]}
                      >
                        {new Date(item.created_at).toLocaleTimeString('en-US', {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </Text>
                    </TouchableOpacity>
                    {item.isOwn && (
                      <Avatar
                        profile={{
                          username: 'You',
                          profile_picture_url: item.sender_profile_picture,
                        } as any}
                        size={32}
                        backgroundColor={theme.backgroundTertiary}
                        textColor={theme.text}
                      />
                    )}
                  </View>
                );
              } else {
                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.8}
                    onLongPress={() => handleDeleteChallenge(item)}
                    delayLongPress={500}
                  >
                    <View
                      ref={isLastChallenge ? latestChallengeRef : null}
                      style={{ marginVertical: 16 }}
                    >
                      <ChallengeCard challenge={item} />
                    </View>
                  </TouchableOpacity>
                );
              }
            })}
          </>
        )}
      </ScrollView>

      {showScrollToChallenge && (
        <TouchableOpacity
          style={[styles.scrollToChallengeFab, { backgroundColor: theme.primary }]}
          onPress={scrollToChallenge}
        >
          <Trophy size={20} color="#fff" strokeWidth={2} />
          <ArrowDown size={16} color="#fff" strokeWidth={2} style={styles.arrowIcon} />
        </TouchableOpacity>
      )}

      <View style={[styles.inputContainer, { backgroundColor: theme.backgroundSecondary }]}>
        <TouchableOpacity
          style={[styles.plusButton, { backgroundColor: theme.backgroundTertiary }]}
          onPress={() => setShowPlusMenu(true)}
        >
          <Plus size={20} color={theme.text} strokeWidth={2} />
        </TouchableOpacity>
        <TextInput
          style={[styles.input, { color: theme.text }]}
          placeholder="Type a message..."
          placeholderTextColor={theme.textSecondary}
          value={messageText}
          onChangeText={setMessageText}
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          onPress={sendMessage}
          disabled={!messageText.trim() || sending}
          style={[
            styles.sendButton,
            {
              backgroundColor: messageText.trim() && !sending ? theme.primary : theme.backgroundTertiary,
            },
          ]}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Send size={20} color="#fff" strokeWidth={2} />
          )}
        </TouchableOpacity>
      </View>

      <Modal visible={showPlusMenu} transparent animationType="fade" onRequestClose={() => setShowPlusMenu(false)}>
        <TouchableOpacity
          style={styles.menuOverlay}
          activeOpacity={1}
          onPress={() => setShowPlusMenu(false)}
        >
          <View style={[styles.menu, { backgroundColor: theme.background }]}>
            <TouchableOpacity
              style={[styles.menuItem, { borderBottomColor: theme.backgroundSecondary }]}
              onPress={() => {
                setShowPlusMenu(false);
                setShowCreateChallenge(true);
              }}
            >
              <Trophy size={20} color={theme.primary} strokeWidth={2} />
              <Text style={[styles.menuItemText, { color: theme.text }]}>Create Challenge</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.menuItem, { borderBottomColor: theme.backgroundSecondary }]}
              onPress={() => {
                setShowPlusMenu(false);
                pickImage();
              }}
              disabled={uploading}
            >
              <ImageIcon size={20} color={theme.primary} strokeWidth={2} />
              <Text style={[styles.menuItemText, { color: theme.text }]}>Send Image</Text>
              {uploading && <ActivityIndicator size="small" color={theme.primary} />}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.menuItem, { borderBottomWidth: 0 }]}
              onPress={() => {
                setShowPlusMenu(false);
                pickVideo();
              }}
              disabled={uploading}
            >
              <Video size={20} color={theme.primary} strokeWidth={2} />
              <Text style={[styles.menuItemText, { color: theme.text }]}>Send Video</Text>
              {uploading && <ActivityIndicator size="small" color={theme.primary} />}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <CreateChallengeModal
        visible={showCreateChallenge}
        onClose={() => {
          setShowCreateChallenge(false);
          loadChallenges();
        }}
        chatId={chatId}
        chatType={chatType}
        friendUserId={friendUserId}
      />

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

      {messageToReport && (
        <ReportMessageModal
          visible={reportModalVisible}
          onClose={() => {
            setReportModalVisible(false);
            setMessageToReport(null);
          }}
          messageId={messageToReport.id}
          messageType={chatType === 'friend' ? 'direct' : 'group'}
          reportedUserId={messageToReport.sender_id}
          messagePreview={messageToReport.content || (messageToReport.media_type ? `[${messageToReport.media_type}]` : '')}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 8,
    gap: 8,
  },
  ownMessageRow: {
    alignSelf: 'flex-end',
  },
  otherMessageRow: {
    alignSelf: 'flex-start',
  },
  messageBubble: {
    maxWidth: '70%',
    padding: 12,
    borderRadius: 16,
  },
  ownMessage: {
    borderBottomRightRadius: 4,
  },
  otherMessage: {
    borderBottomLeftRadius: 4,
  },
  senderName: {
    fontSize: 12,
    marginBottom: 4,
    fontWeight: '600',
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  messageTime: {
    fontSize: 11,
    marginTop: 4,
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginBottom: 8,
  },
  videoContainer: {
    width: 200,
    height: 200,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 12,
    paddingBottom: 32,
    gap: 8,
  },
  plusButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    maxHeight: 100,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    paddingBottom: 120,
    paddingHorizontal: 16,
  },
  menu: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderBottomWidth: 1,
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: '600',
  },
  scrollToChallengeFab: {
    position: 'absolute',
    right: 16,
    bottom: 100,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 4,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  arrowIcon: {
    position: 'absolute',
    bottom: 6,
    right: 6,
  },
});
