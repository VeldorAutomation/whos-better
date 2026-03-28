import { View, Text, Image, StyleSheet } from 'react-native';
import { Profile } from '@/types/database';

interface AvatarProps {
  profile: Profile | null;
  size?: number;
  backgroundColor?: string;
  textColor?: string;
}

export default function Avatar({
  profile,
  size = 80,
  backgroundColor = '#333',
  textColor = '#fff'
}: AvatarProps) {
  const borderRadius = size / 2;
  const fontSize = size * 0.4;

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor
        }
      ]}
    >
      {profile?.profile_picture_url ? (
        <Image
          source={{ uri: profile.profile_picture_url }}
          style={[styles.image, { width: size, height: size, borderRadius }]}
        />
      ) : (
        <Text style={[styles.initial, { fontSize, color: textColor }]}>
          {profile?.username?.charAt(0).toUpperCase() || '?'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  image: {
    resizeMode: 'cover',
  },
  initial: {
    fontWeight: 'bold',
  },
});
