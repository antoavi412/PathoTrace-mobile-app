import { Image, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { useLanguage } from '@/features/language/language-context';

const logoSource = require('../../../assets/images/icon.png');

export function AppLogo({ size = 72 }: { size?: number }) {
  const { t } = useLanguage();
  const borderRadius = Math.round(size * 0.24);
  return (
    <View style={[styles.container, { width: size, height: size, borderRadius }]}>
      <Image
        source={logoSource}
        style={[styles.image, { width: size, height: size, borderRadius }]}
        resizeMode="contain"
        accessibilityLabel={t('appLogoLabel')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    flexShrink: 0,
  },
});
