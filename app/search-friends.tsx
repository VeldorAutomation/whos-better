import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { X, Search, UserPlus, Check, Clock, UserX, Users } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import Avatar from '@/components/Avatar';
import { Profile } from '@/types/database';

interface User {
  id: string;
  username: string;
  profile_picture_url?: string | null;
  friendshipStatus?: 'none' | 'pending_sent' | 'pending_received' | 'accepted';
  friendshipId?: string;
}

interface FriendRequest {
  id: string;
  requester_id: string;
  users: {
    id: string;
    username: string;
  };
}

interface SentRequest {
  id: string;
  addressee_id: string;
  users: {
    id: string;
    username: string;
  };
}

export default function SearchFriends() {
  const router = useRouter();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<SentRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [showPendingRequests, setShowPendingRequests] = useState(false);

  useEffect(() => {
    if (user) {
      loadFriendRequests();
    }
  }, [user]);

  const loadFriendRequests = async () => {
    try {
      const { data: incomingFriendships, error: incomingError } = await supabase
        .from('friendships')
        .select('id, requester_id')
        .eq('addressee_id', user?.id)
        .eq('status', 'pending');

      if (incomingError) throw incomingError;

      const { data: outgoingFriendships, error: outgoingError } = await supabase
        .from('friendships')
        .select('id, addressee_id')
        .eq('requester_id', user?.id)
        .eq('status', 'pending');

      if (outgoingError) throw outgoingError;

      if (incomingFriendships && incomingFriendships.length > 0) {
        const requesterIds = incomingFriendships.map(f => f.requester_id);
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, username')
          .in('user_id', requesterIds);

        if (profilesError) throw profilesError;

        const requests = incomingFriendships.map(f => {
          const profile = profiles?.find(p => p.user_id === f.requester_id);
          return {
            id: f.id,
            requester_id: f.requester_id,
            users: {
              id: f.requester_id,
              username: profile?.username || 'Unknown User',
            },
          };
        });

        setFriendRequests(requests);
      } else {
        setFriendRequests([]);
      }

      if (outgoingFriendships && outgoingFriendships.length > 0) {
        const addresseeIds = outgoingFriendships.map(f => f.addressee_id);
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, username')
          .in('user_id', addresseeIds);

        if (profilesError) throw profilesError;

        const requests = outgoingFriendships.map(f => {
          const profile = profiles?.find(p => p.user_id === f.addressee_id);
          return {
            id: f.id,
            addressee_id: f.addressee_id,
            users: {
              id: f.addressee_id,
              username: profile?.username || 'Unknown User',
            },
          };
        });

        setSentRequests(requests);
      } else {
        setSentRequests([]);
      }
    } catch (error) {
      console.error('Error loading friend requests:', error);
    } finally {
      setRequestsLoading(false);
    }
  };

  const searchUsers = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      setLoading(true);

      const { data: profiles, error: usersError } = await supabase.rpc('search_profiles_fuzzy', {
        search_term: query,
        current_user_id: user?.id,
      });

      if (usersError) throw usersError;

      const { data: friendships, error: friendshipsError } = await supabase
        .from('friendships')
        .select('id, requester_id, addressee_id, status')
        .or(`requester_id.eq.${user?.id},addressee_id.eq.${user?.id}`);

      if (friendshipsError) throw friendshipsError;

      const usersWithStatus: User[] = (profiles || []).map((profile: any) => {
        const friendship = friendships?.find(
          (f) =>
            (f.requester_id === user?.id && f.addressee_id === profile.user_id) ||
            (f.addressee_id === user?.id && f.requester_id === profile.user_id)
        );

        let status: User['friendshipStatus'] = 'none';
        if (friendship) {
          if (friendship.status === 'accepted') {
            status = 'accepted';
          } else if (friendship.requester_id === user?.id) {
            status = 'pending_sent';
          } else {
            status = 'pending_received';
          }
        }

        return {
          id: profile.user_id,
          username: profile.username,
          profile_picture_url: profile.profile_picture_url,
          friendshipStatus: status,
          friendshipId: friendship?.id,
        };
      });

      setSearchResults(usersWithStatus);
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendFriendRequest = async (userId: string) => {
    try {
      const { error } = await supabase.from('friendships').insert({
        requester_id: user?.id,
        addressee_id: userId,
        status: 'pending',
      });

      if (error) throw error;

      loadFriendRequests();
      searchUsers(searchQuery);
    } catch (error) {
      console.error('Error sending friend request:', error);
    }
  };

  const acceptFriendRequest = async (friendshipId: string) => {
    try {
      const { data: friendship, error: fetchError } = await supabase
        .from('friendships')
        .select('requester_id, addressee_id')
        .eq('id', friendshipId)
        .single();

      if (fetchError) throw fetchError;

      const { error } = await supabase
        .from('friendships')
        .update({ status: 'accepted' })
        .eq('id', friendshipId);

      if (error) throw error;

      const { data: requesterProfile } = await supabase
        .from('profiles')
        .select('username')
        .eq('user_id', friendship.requester_id)
        .single();

      const { data: addresseeProfile } = await supabase
        .from('profiles')
        .select('username')
        .eq('user_id', friendship.addressee_id)
        .single();

      const requesterName = requesterProfile?.username || 'Friend';
      const addresseeName = addresseeProfile?.username || 'Friend';

      await supabase.from('direct_messages').insert({
        sender_id: friendship.addressee_id,
        receiver_id: friendship.requester_id,
        content: `Hey ${requesterName}! 👋 Thanks for adding me!`,
      });

      loadFriendRequests();
      if (searchQuery) {
        searchUsers(searchQuery);
      }
    } catch (error) {
      console.error('Error accepting friend request:', error);
    }
  };

  const declineFriendRequest = async (friendshipId: string) => {
    try {
      const { error } = await supabase
        .from('friendships')
        .delete()
        .eq('id', friendshipId);

      if (error) throw error;

      loadFriendRequests();
    } catch (error) {
      console.error('Error declining friend request:', error);
    }
  };

  const removeFriend = async (friendshipId: string) => {
    try {
      const { error } = await supabase
        .from('friendships')
        .delete()
        .eq('id', friendshipId);

      if (error) throw error;

      searchUsers(searchQuery);
    } catch (error) {
      console.error('Error removing friend:', error);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Add Friends</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity
            onPress={() => setShowPendingRequests(!showPendingRequests)}
            style={styles.pendingHeaderButton}
          >
            <Users size={22} color="#fff" strokeWidth={2} />
            {(friendRequests.length > 0 || sentRequests.length > 0) && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {friendRequests.length + sentRequests.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeButton}>
            <X size={24} color="#fff" strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Search size={20} color="#666" strokeWidth={2} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by username..."
          placeholderTextColor="#666"
          value={searchQuery}
          onChangeText={(text) => {
            setSearchQuery(text);
            searchUsers(text);
          }}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      <ScrollView style={styles.content}>
        {showPendingRequests && (
          <>
            {friendRequests.length === 0 && sentRequests.length === 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Pending Requests</Text>
                <Text style={styles.emptyText}>No pending requests</Text>
              </View>
            ) : (
              <>
                {friendRequests.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Incoming Requests</Text>
                    {friendRequests.map((request) => (
                      <View key={request.id} style={styles.userItem}>
                        <Avatar
                          profile={{
                            username: request.users.username,
                            profile_picture_url: null,
                          } as Profile}
                          size={40}
                          backgroundColor="#1a1a1a"
                          textColor="#fff"
                        />
                        <Text style={styles.username}>{request.users.username}</Text>
                        <View style={styles.buttonGroup}>
                          <TouchableOpacity
                            style={styles.acceptButton}
                            onPress={() => acceptFriendRequest(request.id)}
                          >
                            <Check size={20} color="#fff" strokeWidth={2} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.declineButton}
                            onPress={() => declineFriendRequest(request.id)}
                          >
                            <X size={20} color="#fff" strokeWidth={2} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {sentRequests.length > 0 && (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Sent Requests</Text>
                    {sentRequests.map((request) => (
                      <View key={request.id} style={styles.userItem}>
                        <Avatar
                          profile={{
                            username: request.users.username,
                            profile_picture_url: null,
                          } as Profile}
                          size={40}
                          backgroundColor="#1a1a1a"
                          textColor="#fff"
                        />
                        <Text style={styles.username}>{request.users.username}</Text>
                        <View style={styles.statusBadge}>
                          <Clock size={16} color="#666" strokeWidth={2} />
                          <Text style={styles.statusText}>Pending</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}
          </>
        )}

        {searchQuery && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Search Results</Text>
            {loading ? (
              <ActivityIndicator size="large" color="#fff" style={styles.loader} />
            ) : searchResults.length === 0 ? (
              <Text style={styles.emptyText}>No users found</Text>
            ) : (
              searchResults.map((searchUser) => (
                <View key={searchUser.id} style={styles.userItem}>
                  <Avatar
                    profile={{
                      username: searchUser.username,
                      profile_picture_url: searchUser.profile_picture_url || null,
                    } as Profile}
                    size={40}
                    backgroundColor="#1a1a1a"
                    textColor="#fff"
                  />
                  <Text style={styles.username}>{searchUser.username}</Text>
                  {searchUser.friendshipStatus === 'none' && (
                    <TouchableOpacity
                      style={styles.addButton}
                      onPress={() => sendFriendRequest(searchUser.id)}
                    >
                      <UserPlus size={18} color="#fff" strokeWidth={2.5} />
                    </TouchableOpacity>
                  )}
                  {searchUser.friendshipStatus === 'pending_sent' && (
                    <View style={styles.statusBadge}>
                      <Clock size={16} color="#666" strokeWidth={2} />
                      <Text style={styles.statusText}>Pending</Text>
                    </View>
                  )}
                  {searchUser.friendshipStatus === 'pending_received' && (
                    <View style={styles.buttonGroup}>
                      <TouchableOpacity
                        style={styles.acceptButton}
                        onPress={() => acceptFriendRequest(searchUser.friendshipId!)}
                      >
                        <Check size={20} color="#fff" strokeWidth={2} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.declineButton}
                        onPress={() => declineFriendRequest(searchUser.friendshipId!)}
                      >
                        <X size={20} color="#fff" strokeWidth={2} />
                      </TouchableOpacity>
                    </View>
                  )}
                  {searchUser.friendshipStatus === 'accepted' && (
                    <TouchableOpacity
                      style={styles.removeButton}
                      onPress={() => removeFriend(searchUser.friendshipId!)}
                    >
                      <UserX size={20} color="#ff4444" strokeWidth={2} />
                    </TouchableOpacity>
                  )}
                </View>
              ))
            )}
          </View>
        )}

        {!searchQuery && friendRequests.length === 0 && (
          <View style={styles.emptyState}>
            <Search size={48} color="#333" strokeWidth={2} />
            <Text style={styles.emptyText}>Search for friends</Text>
            <Text style={styles.emptySubtext}>
              Enter a username to find and add friends
            </Text>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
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
    color: '#fff',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pendingHeaderButton: {
    padding: 8,
    marginRight: 8,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    marginHorizontal: 20,
    marginBottom: 20,
    paddingHorizontal: 16,
    borderRadius: 12,
    height: 48,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#fff',
  },
  content: {
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginHorizontal: 20,
    marginBottom: 12,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 12,
  },
  username: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#10b981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  acceptButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4ade80',
    justifyContent: 'center',
    alignItems: 'center',
  },
  declineButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#666',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
  },
  statusText: {
    fontSize: 14,
    color: '#666',
  },
  loader: {
    marginVertical: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
});
