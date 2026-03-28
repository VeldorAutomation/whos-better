import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { UserPlus, MessageCircle, Users } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { usePreferences } from '@/contexts/PreferencesContext';
import { getTheme } from '@/lib/theme';

interface Chat {
  id: string;
  name: string;
  type: 'friend' | 'group';
  lastMessage?: string;
  lastMessageTime?: string;
  userId?: string;
}

export default function Friends() {
  const router = useRouter();
  const { user } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const { preferences } = usePreferences();
  const theme = getTheme(preferences.theme);

  useEffect(() => {
    if (user) {
      loadChats();
    }
  }, [user]);

  const loadChats = async () => {
    try {
      setLoading(true);

      const { data: friendships, error: friendshipsError } = await supabase
        .from('friendships')
        .select('id, requester_id, addressee_id')
        .eq('status', 'accepted')
        .or(`requester_id.eq.${user?.id},addressee_id.eq.${user?.id}`);

      if (friendshipsError) throw friendshipsError;

      const { data: groups, error: groupsError } = await supabase
        .from('group_members')
        .select(`
          group_id,
          groups(id, name)
        `)
        .eq('user_id', user?.id);

      if (groupsError) throw groupsError;

      const friendChatsPromises = (friendships || []).map(async (friendship: any) => {
        const friendUserId = friendship.requester_id === user?.id
          ? friendship.addressee_id
          : friendship.requester_id;

        const { data: profile } = await supabase
          .from('profiles')
          .select('username')
          .eq('user_id', friendUserId)
          .maybeSingle();

        const { data: messages } = await supabase
          .from('direct_messages')
          .select('content, created_at')
          .or(`and(sender_id.eq.${user?.id},receiver_id.eq.${friendUserId}),and(sender_id.eq.${friendUserId},receiver_id.eq.${user?.id})`)
          .order('created_at', { ascending: false })
          .limit(1);

        const lastMessage = messages && messages.length > 0 ? messages[0] : null;

        return {
          id: friendship.id,
          name: profile?.username || 'Unknown',
          type: 'friend' as const,
          userId: friendUserId,
          lastMessage: lastMessage?.content,
          lastMessageTime: lastMessage?.created_at
            ? new Date(lastMessage.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
            : undefined,
        };
      });

      const friendChats: Chat[] = await Promise.all(friendChatsPromises);

      const groupChats: Chat[] = (groups || []).map((group: any) => ({
        id: group.groups.id,
        name: group.groups.name,
        type: 'group' as const,
      }));

      setChats([...groupChats, ...friendChats]);
    } catch (error) {
      console.error('Error loading chats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.text }]}>Friends</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push('/search-friends')}
          >
            <UserPlus size={24} color={theme.text} strokeWidth={2} />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.text} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Friends</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/search-friends')}
        >
          <UserPlus size={24} color={theme.text} strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {chats.length === 0 ? (
          <View style={styles.emptyState}>
            <Users size={48} color={theme.backgroundTertiary} strokeWidth={2} />
            <Text style={[styles.emptyText, { color: theme.text }]}>No chats yet</Text>
            <Text style={[styles.emptySubtext, { color: theme.textSecondary }]}>
              Add friends to start chatting
            </Text>
          </View>
        ) : (
          chats.map((chat) => (
            <TouchableOpacity
              key={chat.id}
              style={[styles.chatItem, { borderBottomColor: theme.backgroundSecondary }]}
              onPress={() => {
                router.push({
                  pathname: '/chat/[id]',
                  params: {
                    id: chat.id,
                    name: chat.name,
                    type: chat.type,
                    userId: chat.userId || '',
                  },
                });
              }}
            >
              <View style={[styles.chatIcon, { backgroundColor: theme.backgroundSecondary }]}>
                {chat.type === 'group' ? (
                  <Users size={24} color={theme.text} strokeWidth={2} />
                ) : (
                  <MessageCircle size={24} color={theme.text} strokeWidth={2} />
                )}
              </View>
              <View style={styles.chatInfo}>
                <Text style={[styles.chatName, { color: theme.text }]}>{chat.name}</Text>
                {chat.lastMessage && (
                  <Text style={[styles.lastMessage, { color: theme.textSecondary }]} numberOfLines={1}>
                    {chat.lastMessage}
                  </Text>
                )}
              </View>
              {chat.lastMessageTime && (
                <Text style={[styles.timestamp, { color: theme.textSecondary }]}>{chat.lastMessageTime}</Text>
              )}
            </TouchableOpacity>
          ))
        )}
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
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  addButton: {
    padding: 8,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 20,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
  },
  chatIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  chatInfo: {
    flex: 1,
  },
  chatName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  lastMessage: {
    fontSize: 14,
  },
  timestamp: {
    fontSize: 12,
  },
});
