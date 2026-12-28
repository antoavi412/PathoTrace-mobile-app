import { useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import { useLanguage } from '@/features/language/language-context';
import { Avatar } from './avatar';

export function ProfileAvatarButton({ size = 38 }: { size?: number }) {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLanguage();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('openProfileLabel')}
      onPress={() => router.push('/profile')}
      hitSlop={6}
      style={({ pressed }) => pressed && styles.pressed}>
      <Avatar name={user?.name ?? t('profileFallbackName')} size={size} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.78,
  },
});
