import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

interface UnreadCounts {
  unreadMessages: number;
  unreadGroupMessages: number;
  pendingFriendRequests: number;
  totalUnread: number;
}

export function useUnreadNotifications() {
  const { user } = useAuth();
  const [unreadCounts, setUnreadCounts] = useState<UnreadCounts>({
    unreadMessages: 0,
    unreadGroupMessages: 0,
    pendingFriendRequests: 0,
    totalUnread: 0,
  });
  const [loading, setLoading] = useState(true);

  const loadUnreadCounts = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const { data: directMessages, error: dmError } = await supabase
        .from('direct_messages')
        .select('id', { count: 'exact', head: true })
        .eq('receiver_id', user.id)
        .eq('is_read', false);

      if (dmError) throw dmError;

      const { data: groupMemberData } = await supabase
        .from('group_members')
        .select('group_id')
        .eq('user_id', user.id);

      const groupIds = groupMemberData?.map((gm: any) => gm.group_id) || [];

      let groupMessageCount = 0;
      if (groupIds.length > 0) {
        const { count, error: gmError } = await supabase
          .from('group_messages')
          .select('id', { count: 'exact', head: true })
          .in('group_id', groupIds)
          .neq('user_id', user.id)
          .eq('is_read', false);

        if (gmError) throw gmError;
        groupMessageCount = count || 0;
      }

      const { count: friendRequestCount, error: frError } = await supabase
        .from('friendships')
        .select('id', { count: 'exact', head: true })
        .eq('addressee_id', user.id)
        .eq('status', 'pending');

      if (frError) throw frError;

      const unreadMessages = directMessages?.length || 0;
      const unreadGroupMessages = groupMessageCount;
      const pendingFriendRequests = friendRequestCount || 0;

      setUnreadCounts({
        unreadMessages,
        unreadGroupMessages,
        pendingFriendRequests,
        totalUnread: unreadMessages + unreadGroupMessages + pendingFriendRequests,
      });
    } catch (error) {
      console.error('Error loading unread counts:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const markChatAsRead = useCallback(async (chatId: string, chatType: 'friend' | 'group') => {
    if (!user) return;

    try {
      if (chatType === 'friend') {
        await supabase
          .from('direct_messages')
          .update({ is_read: true })
          .eq('receiver_id', user.id)
          .eq('sender_id', chatId)
          .eq('is_read', false);
      } else {
        await supabase
          .from('group_messages')
          .update({ is_read: true })
          .eq('group_id', chatId)
          .neq('user_id', user.id)
          .eq('is_read', false);
      }

      await loadUnreadCounts();
    } catch (error) {
      console.error('Error marking chat as read:', error);
    }
  }, [user, loadUnreadCounts]);

  useEffect(() => {
    loadUnreadCounts();
  }, [loadUnreadCounts]);

  useEffect(() => {
    if (!user) return;

    const dmChannel = supabase
      .channel('unread_direct_messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages',
          filter: `receiver_id=eq.${user.id}`,
        },
        () => {
          loadUnreadCounts();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'direct_messages',
          filter: `receiver_id=eq.${user.id}`,
        },
        () => {
          loadUnreadCounts();
        }
      )
      .subscribe();

    const groupChannel = supabase
      .channel('unread_group_messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'group_messages',
        },
        (payload) => {
          if (payload.new.user_id !== user.id) {
            loadUnreadCounts();
          }
        }
      )
      .subscribe();

    const friendRequestChannel = supabase
      .channel('friend_requests')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'friendships',
          filter: `addressee_id=eq.${user.id}`,
        },
        () => {
          loadUnreadCounts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(dmChannel);
      supabase.removeChannel(groupChannel);
      supabase.removeChannel(friendRequestChannel);
    };
  }, [user, loadUnreadCounts]);

  return {
    unreadCounts,
    loading,
    loadUnreadCounts,
    markChatAsRead,
  };
}
