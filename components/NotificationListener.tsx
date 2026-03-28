import { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNotification } from '@/contexts/NotificationContext';
import { supabase } from '@/lib/supabase';
import { useRouter, usePathname } from 'expo-router';

export default function NotificationListener() {
  const { user } = useAuth();
  const { showNotification } = useNotification();
  const pathname = usePathname();

  useEffect(() => {
    if (!user) return;

    const directMessagesChannel = supabase
      .channel('notification_direct_messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages',
          filter: `receiver_id=eq.${user.id}`,
        },
        async (payload) => {
          const message = payload.new;

          const isInChat = pathname.includes(`/chat/`) && pathname.includes(message.sender_id);
          if (isInChat) return;

          const { data: senderProfile } = await supabase
            .from('profiles')
            .select('username')
            .eq('user_id', message.sender_id)
            .maybeSingle();

          const senderName = senderProfile?.username || 'Someone';
          const messagePreview = message.content || (message.media_type === 'image' ? 'Sent an image' : 'Sent a video');

          showNotification({
            type: 'message',
            title: `New message from ${senderName}`,
            message: messagePreview.length > 50 ? messagePreview.substring(0, 50) + '...' : messagePreview,
            data: {
              chatId: message.sender_id,
              chatName: senderName,
              chatType: 'friend',
              userId: message.sender_id,
            },
          });
        }
      )
      .subscribe();

    const groupMessagesChannel = supabase
      .channel('notification_group_messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'group_messages',
        },
        async (payload) => {
          const message = payload.new;

          if (message.user_id === user.id) return;

          const { data: groupMember } = await supabase
            .from('group_members')
            .select('group_id')
            .eq('user_id', user.id)
            .eq('group_id', message.group_id)
            .maybeSingle();

          if (!groupMember) return;

          const isInChat = pathname.includes(`/chat/`) && pathname.includes(message.group_id);
          if (isInChat) return;

          const { data: senderProfile } = await supabase
            .from('profiles')
            .select('username')
            .eq('user_id', message.user_id)
            .maybeSingle();

          const { data: group } = await supabase
            .from('groups')
            .select('name')
            .eq('id', message.group_id)
            .maybeSingle();

          const senderName = senderProfile?.username || 'Someone';
          const groupName = group?.name || 'Group';
          const messagePreview = message.content || (message.media_type === 'image' ? 'Sent an image' : 'Sent a video');

          showNotification({
            type: 'message',
            title: `${senderName} in ${groupName}`,
            message: messagePreview.length > 50 ? messagePreview.substring(0, 50) + '...' : messagePreview,
            data: {
              chatId: message.group_id,
              chatName: groupName,
              chatType: 'group',
            },
          });
        }
      )
      .subscribe();

    const challengesChannel = supabase
      .channel('notification_challenges')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'challenges',
        },
        async (payload) => {
          const challenge = payload.new;

          const { data: participants } = await supabase
            .from('challenge_participants')
            .select('user_id')
            .eq('challenge_id', challenge.id);

          const isParticipant = participants?.some((p: any) => p.user_id === user.id);
          if (!isParticipant) return;

          const { data: creator } = await supabase
            .from('profiles')
            .select('username')
            .eq('user_id', challenge.created_by)
            .maybeSingle();

          const creatorName = creator?.username || 'Someone';

          showNotification({
            type: 'challenge',
            title: 'New Challenge!',
            message: `${creatorName} challenged you: ${challenge.title}`,
            data: {
              challengeId: challenge.id,
            },
          });
        }
      )
      .subscribe();

    const friendRequestsChannel = supabase
      .channel('notification_friend_requests')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'friendships',
          filter: `addressee_id=eq.${user.id}`,
        },
        async (payload) => {
          const friendship = payload.new;

          if (friendship.status !== 'pending') return;

          const { data: requester } = await supabase
            .from('profiles')
            .select('username')
            .eq('user_id', friendship.requester_id)
            .maybeSingle();

          const requesterName = requester?.username || 'Someone';

          showNotification({
            type: 'friend_request',
            title: 'New Friend Request',
            message: `${requesterName} wants to be friends!`,
            data: {
              friendshipId: friendship.id,
              requesterId: friendship.requester_id,
            },
          });
        }
      )
      .subscribe();

    const friendRequestAcceptedChannel = supabase
      .channel('notification_friend_accepted')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'friendships',
          filter: `requester_id=eq.${user.id}`,
        },
        async (payload) => {
          const friendship = payload.new;

          if (friendship.status !== 'accepted') return;

          const { data: addressee } = await supabase
            .from('profiles')
            .select('username')
            .eq('user_id', friendship.addressee_id)
            .maybeSingle();

          const addresseeName = addressee?.username || 'Someone';

          showNotification({
            type: 'friend_accepted',
            title: 'Friend Request Accepted!',
            message: `${addresseeName} accepted your friend request`,
            data: {
              friendshipId: friendship.id,
              friendId: friendship.addressee_id,
            },
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(directMessagesChannel);
      supabase.removeChannel(groupMessagesChannel);
      supabase.removeChannel(challengesChannel);
      supabase.removeChannel(friendRequestsChannel);
      supabase.removeChannel(friendRequestAcceptedChannel);
    };
  }, [user, showNotification, pathname]);

  return null;
}
