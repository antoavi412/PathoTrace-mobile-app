import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EntryModal } from '@/components/ui/entry-modal';
import { ProfileAvatarButton } from '@/components/ui/profile-avatar-button';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/constants/theme';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import { formatRupee, formatShortDate, offsetDateKey } from '@/services/farm-data';
import type { AnimalSpecies, VetHospital } from '@/types/farm';

type LedgerModal = null | 'feed' | 'trade' | 'vaccines' | 'breeding' | 'health';

export default function FarmScreen() {
  const { state, addFeed, addTrade } = useFarmData();
  const { language, t } = useLanguage();

  const [ledger, setLedger] = useState<LedgerModal>(null);

  // Feed form
  const [feedType, setFeedType] = useState('');
  const [feedQty, setFeedQty] = useState('50');
  const [feedCost, setFeedCost] = useState('');

  // Trade form
  const [tradeKind, setTradeKind] = useState<'buy' | 'sell'>('buy');
  const [tradeTag, setTradeTag] = useState('');
  const [tradeBreed, setTradeBreed] = useState('HF Cross');
  const [tradePrice, setTradePrice] = useState('');
  const [tradeParty, setTradeParty] = useState('');
  const [tradeSpecies] = useState<AnimalSpecies>('cow');

  const totalFeedCost = state.feeds.reduce((s, f) => s + f.cost, 0);
  const totalVetCost = state.healthLogs.reduce((s, h) => s + h.vetFee, 0);
  const dueVaccines = state.vaccinations.length;
  const pregnantCount = state.breeding.filter((b) => b.pregnancyCheck === 'positive').length;

  function callHospital(h: VetHospital) {
    Linking.openURL(`tel:${h.phone}`).catch(() => undefined);
  }

  function openDirections(h: VetHospital) {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${h.latitude},${h.longitude}`;
    Linking.openURL(url).catch(() => undefined);
  }

  function saveFeed() {
    const cost = parseFloat(feedCost);
    if (!feedType.trim() || !Number.isFinite(cost) || cost <= 0) return;
    addFeed({
      date: offsetDateKey(0),
      type: feedType.trim(),
      quantity: parseFloat(feedQty) || 1,
      unit: 'kg',
      cost,
    });
    setFeedType('');
    setFeedCost('');
  }

  function saveTrade() {
    const price = parseFloat(tradePrice);
    if (!tradeTag.trim() || !Number.isFinite(price) || price <= 0) return;
    addTrade({
      date: offsetDateKey(0),
      kind: tradeKind,
      earTag: tradeTag.trim().toUpperCase(),
      species: tradeSpecies,
      breed: tradeBreed.trim() || 'HF Cross',
      price,
      partyName: tradeParty.trim() || 'Local market',
    });
    setTradeTag('');
    setTradePrice('');
    setTradeParty('');
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader
        title={t('farmHub')}
        subtitle="Vet hospitals, govt alerts & ledgers"
        right={<ProfileAvatarButton size={38} />}
      />

      {/* Nearest Vet Hospitals (Govt data + Google Maps) */}
      <View style={styles.section}>
        <AppText variant="smallStrong" color={colors.textSecondary}>
          {t('nearestVet')}
        </AppText>
        <Card padded={false} style={styles.groupCard}>
          {state.vetHospitals.map((h, idx) => (
            <View key={h.id} style={[styles.hospitalRow, idx > 0 && styles.divider]}>
              <View style={styles.hospitalTop}>
                <View style={styles.flex1}>
                  <View style={styles.hospitalTitleLine}>
                    <AppText variant="smallStrong" numberOfLines={1} style={styles.flex1}>
                      {language === 'ta' ? h.nameTa : h.name}
                    </AppText>
                    <View
                      style={[
                        styles.kindBadge,
                        { backgroundColor: h.kind === 'Govt' ? colors.accentSoft : colors.surfaceMuted },
                      ]}>
                      <AppText
                        variant="tiny"
                        color={h.kind === 'Govt' ? colors.primary : colors.textSecondary}>
                        {h.kind}
                      </AppText>
                    </View>
                  </View>
                  <AppText variant="caption" color={colors.textMuted}>
                    {h.distanceKm.toFixed(1)} km · {h.openHours}
                  </AppText>
                </View>
              </View>
              <View style={styles.hospitalActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => callHospital(h)}
                  style={({ pressed }) => [styles.actionPill, pressed && styles.pressed]}>
                  <Ionicons name="call-outline" size={14} color={colors.primary} />
                  <AppText variant="caption" color={colors.primary} style={styles.actionText}>
                    {t('call')}
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => openDirections(h)}
                  style={({ pressed }) => [
                    styles.actionPill,
                    styles.actionPrimary,
                    pressed && styles.pressed,
                  ]}>
                  <Ionicons name="navigate-outline" size={14} color={colors.textInverse} />
                  <AppText variant="caption" color={colors.textInverse} style={styles.actionText}>
                    {t('directions')}
                  </AppText>
                </Pressable>
              </View>
            </View>
          ))}
        </Card>
      </View>

      {/* Disease outbreaks & govt schemes */}
      <View style={styles.section}>
        <AppText variant="smallStrong" color={colors.textSecondary}>
          {t('govtNews')}
        </AppText>
        <Card padded={false} style={styles.groupCard}>
          {state.govtAlerts.map((item, idx) => {
            const tone =
              item.category === 'outbreak'
                ? { bg: colors.highSoft, fg: colors.high, label: 'ALERT' }
                : item.category === 'camp'
                  ? { bg: colors.accentSoft, fg: colors.primary, label: 'CAMP' }
                  : { bg: colors.infoSoft, fg: colors.info, label: 'SCHEME' };
            return (
              <View key={item.id} style={[styles.newsRow, idx > 0 && styles.divider]}>
                <View style={[styles.newsTag, { backgroundColor: tone.bg }]}>
                  <AppText variant="tiny" style={{ color: tone.fg }}>
                    {tone.label}
                  </AppText>
                </View>
                <AppText variant="smallStrong">
                  {language === 'ta' ? item.titleTa : item.title}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  {language === 'ta' ? item.summaryTa : item.summary}
                </AppText>
                <AppText variant="tiny" color={colors.textMuted}>
                  {item.area} · {formatShortDate(item.date)} · {item.source}
                </AppText>
              </View>
            );
          })}
        </Card>
      </View>

      {/* Minimal grouped farm ledgers */}
      <View style={styles.section}>
        <AppText variant="smallStrong" color={colors.textSecondary}>
          {t('farmLedgers')}
        </AppText>
        <Card padded={false} style={styles.groupCard}>
          {[
            {
              key: 'feed' as const,
              icon: 'nutrition-outline' as const,
              title: t('feedExpenses'),
              meta: `${formatRupee(totalFeedCost)} total`,
            },
            {
              key: 'trade' as const,
              icon: 'swap-horizontal-outline' as const,
              title: t('buyingSelling'),
              meta: `${state.trades.length} entries`,
            },
            {
              key: 'vaccines' as const,
              icon: 'shield-outline' as const,
              title: t('vaccinations'),
              meta: `${dueVaccines} recorded`,
            },
            {
              key: 'breeding' as const,
              icon: 'heart-outline' as const,
              title: t('breedingLog'),
              meta: `${pregnantCount} pregnant`,
            },
            {
              key: 'health' as const,
              icon: 'medkit-outline' as const,
              title: t('healthVetFees'),
              meta: `${formatRupee(totalVetCost)} spent`,
            },
          ].map((row, idx) => (
            <Pressable
              key={row.key}
              accessibilityRole="button"
              onPress={() => setLedger(row.key)}
              style={({ pressed }) => [
                styles.ledgerRow,
                idx > 0 && styles.divider,
                pressed && styles.pressed,
              ]}>
              <View style={styles.ledgerIcon}>
                <Ionicons name={row.icon} size={18} color={colors.primary} />
              </View>
              <AppText variant="bodyStrong" style={styles.flex1}>
                {row.title}
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {row.meta}
              </AppText>
              <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
            </Pressable>
          ))}
        </Card>
      </View>

      {/* Feed Ledger Modal */}
      <EntryModal
        visible={ledger === 'feed'}
        title={t('feedExpenses')}
        subtitle={`Total ${formatRupee(totalFeedCost)}`}
        onClose={() => setLedger(null)}>
        {state.feeds.map((f) => (
          <View key={f.id} style={styles.modalRow}>
            <View style={styles.flex1}>
              <AppText variant="smallStrong">{f.type}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {formatShortDate(f.date)} · {f.quantity} {f.unit}
              </AppText>
            </View>
            <AppText variant="smallStrong" color={colors.warning}>
              {formatRupee(f.cost)}
            </AppText>
          </View>
        ))}
        <View style={styles.modalFormSep} />
        <TextField label="Feed type" value={feedType} onChangeText={setFeedType} placeholder="Green fodder / pellet" />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField label="Qty (kg)" value={feedQty} onChangeText={setFeedQty} keyboardType="decimal-pad" />
          </View>
          <View style={styles.col}>
            <TextField label="Cost (₹)" value={feedCost} onChangeText={setFeedCost} keyboardType="decimal-pad" placeholder="1200" />
          </View>
        </View>
        <Button label="Add feed entry" onPress={saveFeed} fullWidth />
      </EntryModal>

      {/* Buy / Sell Ledger Modal */}
      <EntryModal
        visible={ledger === 'trade'}
        title={t('buyingSelling')}
        onClose={() => setLedger(null)}>
        {state.trades.map((tr) => (
          <View key={tr.id} style={styles.modalRow}>
            <View style={styles.flex1}>
              <AppText variant="smallStrong">
                {tr.kind.toUpperCase()} · {tr.earTag} ({tr.breed})
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {formatShortDate(tr.date)} · {tr.partyName}
              </AppText>
            </View>
            <AppText
              variant="smallStrong"
              color={tr.kind === 'sell' ? colors.success : colors.primary}>
              {formatRupee(tr.price)}
            </AppText>
          </View>
        ))}
        <View style={styles.modalFormSep} />
        <View style={styles.twoCol}>
          <Pressable
            onPress={() => setTradeKind('buy')}
            style={[styles.toggleBtn, tradeKind === 'buy' && styles.toggleActive]}>
            <AppText variant="smallStrong" color={tradeKind === 'buy' ? colors.textInverse : colors.text}>
              Buy
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => setTradeKind('sell')}
            style={[styles.toggleBtn, tradeKind === 'sell' && styles.toggleActive]}>
            <AppText variant="smallStrong" color={tradeKind === 'sell' ? colors.textInverse : colors.text}>
              Sell
            </AppText>
          </Pressable>
        </View>
        <TextField label="Ear tag" value={tradeTag} onChangeText={setTradeTag} placeholder="TN-ER-0601" autoCapitalize="characters" />
        <TextField label="Breed" value={tradeBreed} onChangeText={setTradeBreed} />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField label="Price (₹)" value={tradePrice} onChangeText={setTradePrice} keyboardType="decimal-pad" placeholder="45000" />
          </View>
          <View style={styles.col}>
            <TextField label="Buyer / Seller" value={tradeParty} onChangeText={setTradeParty} placeholder="Name" />
          </View>
        </View>
        <Button label="Save transaction" onPress={saveTrade} fullWidth />
      </EntryModal>

      {/* Vaccines Summary Modal */}
      <EntryModal visible={ledger === 'vaccines'} title={t('vaccinations')} onClose={() => setLedger(null)}>
        {state.vaccinations.map((v) => {
          const an = state.animals.find((a) => a.id === v.animalId);
          return (
            <View key={v.id} style={styles.modalRow}>
              <View style={styles.flex1}>
                <AppText variant="smallStrong">{v.vaccine}</AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {an?.earTag ?? 'Animal'} · {t('lastGiven')} {formatShortDate(v.date)}
                </AppText>
              </View>
              <AppText variant="caption" color={colors.warning}>
                Due {formatShortDate(v.nextDueDate)}
              </AppText>
            </View>
          );
        })}
      </EntryModal>

      {/* Breeding Summary Modal */}
      <EntryModal visible={ledger === 'breeding'} title={t('breedingLog')} onClose={() => setLedger(null)}>
        {state.breeding.map((b) => {
          const an = state.animals.find((a) => a.id === b.animalId);
          return (
            <View key={b.id} style={styles.modalRow}>
              <View style={styles.flex1}>
                <AppText variant="smallStrong">
                  {an?.earTag ?? 'Animal'} · {b.bullOrSemenId ?? 'Natural'}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  Heat {formatShortDate(b.heatDate)}
                  {b.expectedCalvingDate ? ` · Calving ${formatShortDate(b.expectedCalvingDate)}` : ''}
                </AppText>
              </View>
              <AppText
                variant="tiny"
                color={b.pregnancyCheck === 'positive' ? colors.success : colors.warning}>
                {(b.pregnancyCheck ?? 'pending').toUpperCase()}
              </AppText>
            </View>
          );
        })}
      </EntryModal>

      {/* Health & Vet Fees Modal */}
      <EntryModal visible={ledger === 'health'} title={t('healthVetFees')} onClose={() => setLedger(null)}>
        {state.healthLogs.map((h) => {
          const an = state.animals.find((a) => a.id === h.animalId);
          return (
            <View key={h.id} style={styles.modalRow}>
              <View style={styles.flex1}>
                <AppText variant="smallStrong">
                  {an?.earTag ?? 'Animal'} · {h.illness}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {formatShortDate(h.date)} · {h.medicine}
                </AppText>
              </View>
              <AppText variant="smallStrong">{formatRupee(h.vetFee)}</AppText>
            </View>
          );
        })}
      </EntryModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
  groupCard: {
    paddingHorizontal: spacing.md,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  hospitalRow: {
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  hospitalTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hospitalTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  kindBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  hospitalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  actionPrimary: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  actionText: {
    fontWeight: '700',
  },
  newsRow: {
    paddingVertical: spacing.md,
    gap: 4,
  },
  newsTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  ledgerIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalFormSep: {
    height: spacing.sm,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  col: {
    flex: 1,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
  },
  toggleActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  flex1: {
    flex: 1,
  },
  pressed: {
    opacity: 0.78,
  },
});
