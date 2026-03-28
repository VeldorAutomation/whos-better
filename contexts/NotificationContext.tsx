import { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  TouchableOpacity,
  Platform,
  Dimensions,
} from 'react-native';
import { MessageCircle, Trophy, UserPlus, Check, X } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { usePreferences } from './PreferencesContext';

interface Notification {
  id: string;
  type: 'message' | 'challenge' | 'friend_request' | 'friend_accepted';
  title: string;
  message: string;
  data?: any;
}

interface NotificationContextType {
  showNotification: (notification: Omit<Notification, 'id'>) => void;
  clearNotification: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { preferences } = usePreferences();
  const [notification, setNotification] = useState<Notification | null>(null);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(-100));

  const showNotification = useCallback((notif: Omit<Notification, 'id'>) => {
    const id = Date.now().toString();
    setNotification({ ...notif, id });

    if (Platform.OS !== 'web' && preferences.haptics) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      clearNotification();
    }, 4000);
  }, [fadeAnim, slideAnim, preferences.haptics]);

  const clearNotification = useCallback(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setNotification(null);
    });
  }, [fadeAnim, slideAnim]);

  const handleNotificationPress = useCallback(() => {
    if (!notification) return;

    clearNotification();

    switch (notification.type) {
      case 'message':
        if (notification.data?.chatId) {
          router.push({
            pathname: '/chat/[id]',
            params: {
              id: notification.data.chatId,
              name: notification.data.chatName || 'Chat',
              type: notification.data.chatType || 'friend',
              userId: notification.data.userId || '',
            },
          });
        } else {
          router.push('/(tabs)/friends');
        }
        break;
      case 'challenge':
        router.push('/(tabs)/friends');
        break;
      case 'friend_request':
      case 'friend_accepted':
        router.push('/search-friends');
        break;
    }
  }, [notification, router, clearNotification]);

  const getIcon = () => {
    if (!notification) return null;

    const iconColor = '#fff';
    const iconSize = 20;

    switch (notification.type) {
      case 'message':
        return <MessageCircle size={iconSize} color={iconColor} strokeWidth={2} />;
      case 'challenge':
        return <Trophy size={iconSize} color={iconColor} strokeWidth={2} />;
      case 'friend_request':
        return <UserPlus size={iconSize} color={iconColor} strokeWidth={2} />;
      case 'friend_accepted':
        return <Check size={iconSize} color={iconColor} strokeWidth={2} />;
      default:
        return null;
    }
  };

  return (
    <NotificationContext.Provider value={{ showNotification, clearNotification }}>
      {children}
      {notification && (
        <Animated.View
          style={[
            styles.notificationContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <TouchableOpacity
            style={styles.notification}
            onPress={handleNotificationPress}
            activeOpacity={0.9}
          >
            <View style={styles.iconContainer}>{getIcon()}</View>
            <View style={styles.textContainer}>
              <Text style={styles.title} numberOfLines={1}>
                {notification.title}
              </Text>
              <Text style={styles.message} numberOfLines={2}>
                {notification.message}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeButton} onPress={clearNotification}>
              <X size={18} color="#fff" strokeWidth={2} />
            </TouchableOpacity>
          </TouchableOpacity>
        </Animated.View>
      )}
    </NotificationContext.Provider>
  );
}

export function useNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within NotificationProvider');
  }
  return context;
}

const styles = StyleSheet.create({
  notificationContainer: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    zIndex: 9999,
  },
  notification: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  message: {
    color: '#aaa',
    fontSize: 13,
  },
  closeButton: {
    padding: 4,
  },
});
