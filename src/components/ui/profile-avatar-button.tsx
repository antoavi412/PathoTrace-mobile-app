import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import { Avatar } from './avatar';

export function ProfileAvatarButton({ size = 38 }: { size?: number }) {
  const router = useRouter();
  const { user } = useAuth();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open profile and settings"
      onPress={() => router.push('/profile')}
      hitSlop={6}
      style={({ pressed }) => pressed && styles.pressed}>
      <Avatar name={user?.name ?? 'Farmer'} size={size} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.78,
  },
});
