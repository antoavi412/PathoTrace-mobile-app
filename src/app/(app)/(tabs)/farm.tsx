import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { AppHeader } from '@/components/ui/app-header';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EntryModal } from '@/components/ui/entry-modal';
import { ProfileAvatarButton } from '@/components/ui/profile-avatar-button';
import { RowActions } from '@/components/ui/row-actions';
import { Screen } from '@/components/ui/screen';
import { SearchBar } from '@/components/ui/search-bar';
import { TextField } from '@/components/ui/text-field';
import { colors, radius, spacing } from '@/constants/theme';
import { useFarmData } from '@/features/farm/farm-context';
import { useLanguage } from '@/features/language/language-context';
import {
  formatRupee,
  formatShortDate,
  isValidDateKey,
  offsetDateKey,
} from '@/services/farm-data';
import type {
  AnimalSpecies,
  BreedingEntry,
  FeedEntry,
  HealthLogEntry,
  TradeEntry,
  VaccinationEntry,
  VetHospital,
} from '@/types/farm';

type LedgerKey = 'feed' | 'trade' | 'vaccines' | 'breeding' | 'health';
type PendingDelete =
  | { kind: 'feed'; entry: FeedEntry }
  | { kind: 'trade'; entry: TradeEntry }
  | { kind: 'vaccine'; entry: VaccinationEntry }
  | { kind: 'breeding'; entry: BreedingEntry }
  | { kind: 'health'; entry: HealthLogEntry };

export default function FarmScreen() {
  const router = useRouter();
  const {
    state,
    addFeed,
    updateFeed,
    deleteFeed,
    addTrade,
    updateTrade,
    deleteTrade,
    deleteVaccination,
    deleteBreeding,
    deleteHealthLog,
  } = useFarmData();
  const { language, t } = useLanguage();

  const [ledger, setLedger] = useState<LedgerKey | null>(null);
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  // Feed form
  const [editingFeed, setEditingFeed] = useState<FeedEntry | null>(null);
  const [feedType, setFeedType] = useState('');
  const [feedQty, setFeedQty] = useState('50');
  const [feedCost, setFeedCost] = useState('');

  // Trade form
  const [editingTrade, setEditingTrade] = useState<TradeEntry | null>(null);
  const [tradeKind, setTradeKind] = useState<'buy' | 'sell'>('buy');
  const [tradeTag, setTradeTag] = useState('');
  const [tradeBreed, setTradeBreed] = useState('HF Cross');
  const [tradePrice, setTradePrice] = useState('');
  const [tradeParty, setTradeParty] = useState('');
  const [tradeSpecies, setTradeSpecies] = useState<AnimalSpecies>('cow');

  const animalMap = useMemo(
    () => new Map(state.animals.map((animal) => [animal.id, animal])),
    [state.animals]
  );

  const totalFeedCost = state.feeds.reduce((s, f) => s + f.cost, 0);
  const totalVetCost = state.healthLogs.reduce((s, h) => s + h.vetFee, 0);
  const dueVaccines = state.vaccinations.length;
  const pregnantCount = state.breeding.filter((b) => b.pregnancyCheck === 'positive').length;

  const q = ledgerSearch.trim().toLowerCase();

  const visibleFeeds = useMemo(
    () =>
      state.feeds
        .filter((f) => !q || `${f.type} ${f.date} ${f.quantity} ${f.unit}`.toLowerCase().includes(q))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.feeds, q]
  );
  const visibleTrades = useMemo(
    () =>
      state.trades
        .filter(
          (tr) =>
            !q ||
            `${tr.earTag} ${tr.breed} ${tr.partyName} ${tr.kind} ${tr.date}`
              .toLowerCase()
              .includes(q)
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.trades, q]
  );
  const visibleVaccinations = useMemo(
    () =>
      state.vaccinations.filter((v) => {
        if (!q) return true;
        const an = animalMap.get(v.animalId);
        return `${v.vaccine} ${an?.earTag ?? ''} ${v.date} ${v.nextDueDate}`
          .toLowerCase()
          .includes(q);
      }),
    [state.vaccinations, animalMap, q]
  );
  const visibleBreeding = useMemo(
    () =>
      state.breeding.filter((b) => {
        if (!q) return true;
        const an = animalMap.get(b.animalId);
        return `${an?.earTag ?? ''} ${b.bullOrSemenId ?? ''} ${b.heatDate} ${
          b.expectedCalvingDate ?? ''
        } ${b.pregnancyCheck ?? ''}`
          .toLowerCase()
          .includes(q);
      }),
    [state.breeding, animalMap, q]
  );
  const visibleHealth = useMemo(
    () =>
      state.healthLogs.filter((h) => {
        if (!q) return true;
        const an = animalMap.get(h.animalId);
        return `${an?.earTag ?? ''} ${h.illness} ${h.symptoms} ${h.medicine} ${h.date}`
          .toLowerCase()
          .includes(q);
      }),
    [state.healthLogs, animalMap, q]
  );

  function openLedger(key: LedgerKey) {
    setLedgerSearch('');
    setLedger(key);
    if (key === 'feed') resetFeedForm();
    if (key === 'trade') resetTradeForm();
  }

  function resetFeedForm() {
    setEditingFeed(null);
    setFeedType('');
    setFeedQty('50');
    setFeedCost('');
  }

  function resetTradeForm() {
    setEditingTrade(null);
    setTradeKind('buy');
    setTradeTag('');
    setTradeBreed('HF Cross');
    setTradePrice('');
    setTradeParty('');
    setTradeSpecies('cow');
  }

  function startEditFeed(feed: FeedEntry) {
    setEditingFeed(feed);
    setFeedType(feed.type);
    setFeedQty(String(feed.quantity));
    setFeedCost(String(feed.cost));
  }

  function startEditTrade(trade: TradeEntry) {
    setEditingTrade(trade);
    setTradeKind(trade.kind);
    setTradeTag(trade.earTag);
    setTradeBreed(trade.breed);
    setTradePrice(String(trade.price));
    setTradeParty(trade.partyName);
    setTradeSpecies(trade.species);
  }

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
    const payload = {
      date: editingFeed?.date ?? offsetDateKey(0),
      type: feedType.trim(),
      quantity: parseFloat(feedQty) || 1,
      unit: editingFeed?.unit ?? 'kg',
      cost,
    };
    if (editingFeed) {
      updateFeed(editingFeed.id, payload);
    } else {
      addFeed(payload);
    }
    resetFeedForm();
  }

  function saveTrade() {
    const price = parseFloat(tradePrice);
    if (!tradeTag.trim() || !Number.isFinite(price) || price <= 0) return;
    const payload = {
      date: editingTrade?.date ?? offsetDateKey(0),
      kind: tradeKind,
      earTag: tradeTag.trim().toUpperCase(),
      species: tradeSpecies,
      breed: tradeBreed.trim() || (tradeSpecies === 'cow' ? 'HF Cross' : 'Murrah'),
      price,
      partyName: tradeParty.trim() || t('localMarket'),
    };
    if (editingTrade) {
      updateTrade(editingTrade.id, payload);
    } else {
      addTrade(payload);
    }
    resetTradeForm();
  }

  function handleConfirmDelete() {
    if (!pendingDelete) return;
    switch (pendingDelete.kind) {
      case 'feed':
        deleteFeed(pendingDelete.entry.id);
        if (editingFeed?.id === pendingDelete.entry.id) resetFeedForm();
        break;
      case 'trade':
        deleteTrade(pendingDelete.entry.id);
        if (editingTrade?.id === pendingDelete.entry.id) resetTradeForm();
        break;
      case 'vaccine':
        deleteVaccination(pendingDelete.entry.id);
        break;
      case 'breeding':
        deleteBreeding(pendingDelete.entry.id);
        break;
      case 'health':
        deleteHealthLog(pendingDelete.entry.id);
        break;
    }
    setPendingDelete(null);
  }

  return (
    <Screen scroll contentContainerStyle={styles.content}>
      <AppHeader
        title={t('farmHub')}
        subtitle={t('farmSubtitle')}
        right={
          <View style={styles.headerRight}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('settings')}
              onPress={() => router.push('/settings')}
              hitSlop={4}
              style={({ pressed }) => [styles.settingsBtn, pressed && styles.pressed]}>
              <Ionicons name="settings-outline" size={19} color={colors.text} />
            </Pressable>
            <ProfileAvatarButton size={38} />
          </View>
        }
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
                ? { bg: colors.highSoft, fg: colors.high, label: t('tagAlert') }
                : item.category === 'camp'
                  ? { bg: colors.accentSoft, fg: colors.primary, label: t('tagCamp') }
                  : { bg: colors.infoSoft, fg: colors.info, label: t('tagScheme') };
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
              meta: `${formatRupee(totalFeedCost)} ${t('total')}`,
            },
            {
              key: 'trade' as const,
              icon: 'swap-horizontal-outline' as const,
              title: t('buyingSelling'),
              meta: `${state.trades.length} ${t('entries')}`,
            },
            {
              key: 'vaccines' as const,
              icon: 'shield-outline' as const,
              title: t('vaccinations'),
              meta: `${dueVaccines} ${t('recorded')}`,
            },
            {
              key: 'breeding' as const,
              icon: 'heart-outline' as const,
              title: t('breedingLog'),
              meta: `${pregnantCount} ${t('pregnant')}`,
            },
            {
              key: 'health' as const,
              icon: 'medkit-outline' as const,
              title: t('healthVetFees'),
              meta: `${formatRupee(totalVetCost)} ${t('spent')}`,
            },
          ].map((row, idx) => (
            <Pressable
              key={row.key}
              accessibilityRole="button"
              onPress={() => openLedger(row.key)}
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

      {/* Reports, backup and data */}
      <View style={styles.section}>
        <AppText variant="smallStrong" color={colors.textSecondary}>
          {t('farmTools')}
        </AppText>
        <Card padded={false} style={styles.groupCard}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/report')}
            style={({ pressed }) => [styles.ledgerRow, pressed && styles.pressed]}>
            <View style={styles.ledgerIcon}>
              <Ionicons name="bar-chart-outline" size={18} color={colors.primary} />
            </View>
            <View style={styles.flex1}>
              <AppText variant="bodyStrong">{t('monthlyReport')}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {t('monthlyReportSubtitle')}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/backup')}
            style={({ pressed }) => [
              styles.ledgerRow,
              styles.divider,
              pressed && styles.pressed,
            ]}>
            <View style={styles.ledgerIcon}>
              <Ionicons name="cloud-upload-outline" size={18} color={colors.primary} />
            </View>
            <View style={styles.flex1}>
              <AppText variant="bodyStrong">{t('backupRestore')}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {t('backupRestoreSubtitle')}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
          </Pressable>
        </Card>
      </View>

      {/* Feed Ledger Modal */}
      <EntryModal
        visible={ledger === 'feed'}
        title={t('feedExpenses')}
        subtitle={`${t('total')} ${formatRupee(totalFeedCost)}`}
        onClose={() => setLedger(null)}>
        {state.feeds.length > 0 ? (
          <SearchBar
            value={ledgerSearch}
            onChangeText={setLedgerSearch}
            placeholder={t('searchFeeds')}
            accessibilityLabel={t('searchFeeds')}
          />
        ) : null}
        {state.feeds.length === 0 ? (
          <AppText variant="small" color={colors.textSecondary}>
            {t('feedLedgerEmpty')}
          </AppText>
        ) : visibleFeeds.length === 0 ? (
          <AppText variant="small" color={colors.textSecondary}>
            {t('noMatchingEntries')}
          </AppText>
        ) : (
          visibleFeeds.map((f) => (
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
              <RowActions
                editLabel={t('editFeedEntry')}
                deleteLabel={t('delete')}
                onEdit={() => startEditFeed(f)}
                onDelete={() => setPendingDelete({ kind: 'feed', entry: f })}
              />
            </View>
          ))
        )}
        <View style={styles.modalFormSep} />
        <AppText variant="smallStrong">
          {editingFeed ? t('editFeedEntry') : t('addFeedEntry')}
        </AppText>
        <TextField label={t('feedType')} value={feedType} onChangeText={setFeedType} placeholder={t('feedPlaceholder')} />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField label={t('feedQty')} value={feedQty} onChangeText={setFeedQty} keyboardType="decimal-pad" />
          </View>
          <View style={styles.col}>
            <TextField label={t('feedCostLabel')} value={feedCost} onChangeText={setFeedCost} keyboardType="decimal-pad" placeholder="1200" />
          </View>
        </View>
        <View style={styles.formActions}>
          {editingFeed ? (
            <Button label={t('cancel')} variant="secondary" onPress={resetFeedForm} style={styles.flex1} />
          ) : null}
          <Button
            label={editingFeed ? t('saveChanges') : t('addFeedEntry')}
            onPress={saveFeed}
            style={styles.flex1}
          />
        </View>
      </EntryModal>

      {/* Buy / Sell Ledger Modal */}
      <EntryModal
        visible={ledger === 'trade'}
        title={t('buyingSelling')}
        onClose={() => setLedger(null)}>
        {state.trades.length > 0 ? (
          <SearchBar
            value={ledgerSearch}
            onChangeText={setLedgerSearch}
            placeholder={t('searchTrades')}
            accessibilityLabel={t('searchTrades')}
          />
        ) : null}
        {state.trades.length === 0 ? (
          <AppText variant="small" color={colors.textSecondary}>
            {t('tradeLedgerEmpty')}
          </AppText>
        ) : visibleTrades.length === 0 ? (
          <AppText variant="small" color={colors.textSecondary}>
            {t('noMatchingEntries')}
          </AppText>
        ) : (
          visibleTrades.map((tr) => (
            <View key={tr.id} style={styles.modalRow}>
              <View style={styles.flex1}>
                <AppText variant="smallStrong">
                  {tr.kind === 'buy' ? t('buy') : t('sell')} · {tr.earTag} ({tr.breed})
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
              <RowActions
                editLabel={t('editTrade')}
                deleteLabel={t('delete')}
                onEdit={() => startEditTrade(tr)}
                onDelete={() => setPendingDelete({ kind: 'trade', entry: tr })}
              />
            </View>
          ))
        )}
        <View style={styles.modalFormSep} />
        <AppText variant="smallStrong">
          {editingTrade ? t('editTrade') : t('buyingSelling')}
        </AppText>
        <View style={styles.twoCol}>
          <Pressable
            onPress={() => setTradeKind('buy')}
            style={[styles.toggleBtn, tradeKind === 'buy' && styles.toggleActive]}>
            <AppText variant="smallStrong" color={tradeKind === 'buy' ? colors.textInverse : colors.text}>
              {t('buy')}
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => setTradeKind('sell')}
            style={[styles.toggleBtn, tradeKind === 'sell' && styles.toggleActive]}>
            <AppText variant="smallStrong" color={tradeKind === 'sell' ? colors.textInverse : colors.text}>
              {t('sell')}
            </AppText>
          </Pressable>
        </View>
        <View style={styles.twoCol}>
          <Pressable
            onPress={() => {
              setTradeSpecies('cow');
              if (!tradeBreed.trim() || tradeBreed === 'HF Cross' || tradeBreed === 'Murrah') {
                setTradeBreed('HF Cross');
              }
            }}
            style={[styles.toggleBtn, tradeSpecies === 'cow' && styles.toggleActive]}>
            <AppText variant="caption" color={tradeSpecies === 'cow' ? colors.textInverse : colors.text}>
              {t('cow')}
            </AppText>
          </Pressable>
          <Pressable
            onPress={() => {
              setTradeSpecies('buffalo');
              if (!tradeBreed.trim() || tradeBreed === 'HF Cross' || tradeBreed === 'Murrah') {
                setTradeBreed('Murrah');
              }
            }}
            style={[styles.toggleBtn, tradeSpecies === 'buffalo' && styles.toggleActive]}>
            <AppText variant="caption" color={tradeSpecies === 'buffalo' ? colors.textInverse : colors.text}>
              {t('buffalo')}
            </AppText>
          </Pressable>
        </View>
        <TextField label={t('earTag')} value={tradeTag} onChangeText={setTradeTag} placeholder="TN-ER-0601" autoCapitalize="characters" />
        <TextField label={t('breed')} value={tradeBreed} onChangeText={setTradeBreed} />
        <View style={styles.twoCol}>
          <View style={styles.col}>
            <TextField label={t('price')} value={tradePrice} onChangeText={setTradePrice} keyboardType="decimal-pad" placeholder="45000" />
          </View>
          <View style={styles.col}>
            <TextField label={t('party')} value={tradeParty} onChangeText={setTradeParty} placeholder={t('partyPlaceholder')} />
          </View>
        </View>
        <View style={styles.formActions}>
          {editingTrade ? (
            <Button label={t('cancel')} variant="secondary" onPress={resetTradeForm} style={styles.flex1} />
          ) : null}
          <Button
            label={editingTrade ? t('saveChanges') : t('saveTransaction')}
            onPress={saveTrade}
            style={styles.flex1}
          />
        </View>
      </EntryModal>

      {/* Vaccines Summary Modal */}
      <EntryModal visible={ledger === 'vaccines'} title={t('vaccinations')} onClose={() => setLedger(null)}>
        {state.vaccinations.length > 0 ? (
          <SearchBar
            value={ledgerSearch}
            onChangeText={setLedgerSearch}
            placeholder={t('searchVaccines')}
            accessibilityLabel={t('searchVaccines')}
          />
        ) : null}
        {state.vaccinations.length === 0 ? (
          <AppText variant="small" color={colors.textSecondary}>
            {t('vaccineLedgerEmpty')}
          </AppText>
        ) : visibleVaccinations.length === 0 ? (
          <AppText variant="small" color={colors.textSecondary}>
            {t('noMatchingEntries')}
          </AppText>
        ) : (
          visibleVaccinations.map((v) => {
            const an = animalMap.get(v.animalId);
            return (
              <View key={v.id} style={styles.modalRow}>
                <View style={styles.flex1}>
                  <AppText variant="smallStrong">{v.vaccine}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {an?.earTag ?? t('animal')} · {t('lastGiven')} {formatShortDate(v.date)}
                  </AppText>
                </View>
                <AppText variant="caption" color={colors.warning}>
                  {t('due')} {formatShortDate(v.nextDueDate)}
                </AppText>
                <RowActions
                  deleteLabel={t('delete')}
                  onDelete={() => setPendingDelete({ kind: 'vaccine', entry: v })}
                />
              </View>
            );
          })
        )}
      </EntryModal>

      {/* Breeding Summary Modal */}
      <EntryModal visible={ledger === 'breeding'} title={t('breedingLog')} onClose={() => setLedger(null)}>
        {state.breeding.length > 0 ? (
          <SearchBar
            value={ledgerSearch}
            onChangeText={setLedgerSearch}
            placeholder={t('searchBreeding')}
            accessibilityLabel={t('searchBreeding')}
          />
        ) : null}
        {state.breeding.length === 0 ? (
          <AppText variant="small" color={colors.textSecondary}>
            {t('breedingLedgerEmpty')}
          </AppText>
        ) : visibleBreeding.length === 0 ? (
          <AppText variant="small" color={colors.textSecondary}>
            {t('noMatchingEntries')}
          </AppText>
        ) : (
          visibleBreeding.map((b) => {
            const an = animalMap.get(b.animalId);
            return (
              <View key={b.id} style={styles.modalRow}>
                <View style={styles.flex1}>
                  <AppText variant="smallStrong">
                    {an?.earTag ?? t('animal')} · {b.bullOrSemenId ?? t('naturalService')}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {t('heat')} {formatShortDate(b.heatDate)}
                    {b.expectedCalvingDate
                      ? ` · ${t('calving')} ${formatShortDate(b.expectedCalvingDate)}`
                      : ''}
                  </AppText>
                </View>
                <AppText
                  variant="tiny"
                  color={b.pregnancyCheck === 'positive' ? colors.success : colors.warning}>
                  {(b.pregnancyCheck ?? 'pending').toUpperCase()}
                </AppText>
                <RowActions
                  deleteLabel={t('delete')}
                  onDelete={() => setPendingDelete({ kind: 'breeding', entry: b })}
                />
              </View>
            );
          })
        )}
      </EntryModal>

      {/* Health & Vet Fees Modal */}
      <EntryModal visible={ledger === 'health'} title={t('healthVetFees')} onClose={() => setLedger(null)}>
        {state.healthLogs.length > 0 ? (
          <SearchBar
            value={ledgerSearch}
            onChangeText={setLedgerSearch}
            placeholder={t('searchHealth')}
            accessibilityLabel={t('searchHealth')}
          />
        ) : null}
        {state.healthLogs.length === 0 ? (
          <AppText variant="small" color={colors.textSecondary}>
            {t('healthLedgerEmpty')}
          </AppText>
        ) : visibleHealth.length === 0 ? (
          <AppText variant="small" color={colors.textSecondary}>
            {t('noMatchingEntries')}
          </AppText>
        ) : (
          visibleHealth.map((h) => {
            const an = animalMap.get(h.animalId);
            return (
              <View key={h.id} style={styles.modalRow}>
                <View style={styles.flex1}>
                  <AppText variant="smallStrong">
                    {an?.earTag ?? t('animal')} · {h.illness}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {formatShortDate(h.date)} · {h.medicine}
                  </AppText>
                </View>
                <AppText variant="smallStrong">{formatRupee(h.vetFee)}</AppText>
                <RowActions
                  deleteLabel={t('delete')}
                  onDelete={() => setPendingDelete({ kind: 'health', entry: h })}
                />
              </View>
            );
          })
        )}
      </EntryModal>

      <ConfirmDialog
        visible={pendingDelete !== null}
        title={t('deleteRecordTitle')}
        message={t('deleteRecordMessage')}
        confirmLabel={t('delete')}
        cancelLabel={t('cancel')}
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  settingsBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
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
    minHeight: 40,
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
    minHeight: 56,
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
    gap: spacing.sm,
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
    minHeight: 44,
    justifyContent: 'center',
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
  formActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex1: {
    flex: 1,
  },
  pressed: {
    opacity: 0.78,
  },
});
