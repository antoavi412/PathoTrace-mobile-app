import type { AppLanguage } from '@/constants/i18n';
import {
  formatMonthLabel,
  formatRupee,
  formatShortDate,
  monthKeyOf,
} from '@/services/farm-data';
import type { FarmState, FeedEntry, PaymentEntry } from '@/types/farm';

const REPORT_TEXT_EN = {
  reportTitle: 'PathoTrace monthly farm report',
  month: 'Month',
  farmer: 'Farmer',
  generated: 'Generated',
  summary: 'Summary',
  milk: 'Milk (L)',
  morningMilk: 'Morning milk (L)',
  eveningMilk: 'Evening milk (L)',
  avgFat: 'Avg fat (%)',
  avgSnf: 'Avg SNF (%)',
  milkPayments: 'Milk payments (INR)',
  feedCost: 'Feed cost (INR)',
  vetCost: 'Vet cost (INR)',
  animalSales: 'Animal sales (INR)',
  animalPurchases: 'Animal purchases (INR)',
  netProfit: 'Net profit (INR)',
  milkByAnimal: 'Milk by animal',
  litres: 'Litres',
  sessions: 'Sessions',
  date: 'Date',
  paymentPeriod: 'Payment period',
  ratePerLitre: 'Rate/L',
  amount: 'Amount (INR)',
  source: 'Source',
  feedItem: 'Feed item',
  quantity: 'Quantity',
  unit: 'Unit',
  cost: 'Cost (INR)',
  activities: 'Activities this month',
  feedsRecorded: 'Feeds recorded',
  paymentsRecorded: 'Payments recorded',
  tradesRecorded: 'Trades recorded',
  vaccinationsRecorded: 'Vaccinations recorded',
  healthLogsRecorded: 'Health logs recorded',
  breedingRecords: 'Breeding records',
  assessmentsRecorded: 'Assessments recorded',
  wholeFarm: 'Whole farm',
  monthlyFarmReport: 'Monthly Farm Report',
  avgFatSnf: 'Avg fat / SNF',
  payments: 'Payments',
  netProfitShort: 'Net profit',
  animal: 'Animal',
  incomeExpenses: 'Income & expenses',
  vetFees: 'Vet fees',
  period: 'Period',
  amountShort: 'Amount',
  feedExpenses: 'Feed & expenses',
  item: 'Item',
  noMilkEntries: 'No milk entries this month',
  noPayments: 'No payments recorded',
  noFeedExpenses: 'No feed expenses recorded',
  dateLocale: 'en-IN',
  noFarmerName: 'Farmer',
  activitiesFootnote:
    'Activities: {feeds} feed entries · {payments} payments · {vaccinations} vaccinations · {healthLogs} health logs · {breeding} breeding records · {assessments} assessments.',
  localFootnote:
    'Generated locally by PathoTrace from records saved on this device. Keep this report for your own farm records.',
};

const REPORT_TEXT_TA: Record<keyof typeof REPORT_TEXT_EN, string> = {
  reportTitle: 'PathoTrace மாதாந்திர பண்ணை அறிக்கை',
  month: 'மாதம்',
  farmer: 'விவசாயி',
  generated: 'உருவாக்கப்பட்டது',
  summary: 'சுருக்கம்',
  milk: 'பால் (லி)',
  morningMilk: 'காலை பால் (லி)',
  eveningMilk: 'மாலை பால் (லி)',
  avgFat: 'சராசரி கொழுப்பு (%)',
  avgSnf: 'சராசரி SNF (%)',
  milkPayments: 'பால் பணம் (INR)',
  feedCost: 'தீவன செலவு (INR)',
  vetCost: 'மருத்துவ செலவு (INR)',
  animalSales: 'மாட்டு விற்பனை (INR)',
  animalPurchases: 'மாட்டு கொள்முதல் (INR)',
  netProfit: 'நிகர லாபம் (INR)',
  milkByAnimal: 'மாடு வாரியாக பால்',
  litres: 'லிட்டர்',
  sessions: 'கறவை முறைகள்',
  date: 'தேதி',
  paymentPeriod: 'பணம் காலம்',
  ratePerLitre: 'விலை/லி',
  amount: 'தொகை (INR)',
  source: 'மூலம்',
  feedItem: 'தீவனப் பொருள்',
  quantity: 'அளவு',
  unit: 'அலகு',
  cost: 'செலவு (INR)',
  activities: 'இந்த மாத செயல்பாடுகள்',
  feedsRecorded: 'பதிவு செய்யப்பட்ட தீவனங்கள்',
  paymentsRecorded: 'பதிவு செய்யப்பட்ட பணம்',
  tradesRecorded: 'பதிவு செய்யப்பட்ட விற்பனை/கொள்முதல்',
  vaccinationsRecorded: 'பதிவு செய்யப்பட்ட தடுப்பூசிகள்',
  healthLogsRecorded: 'பதிவு செய்யப்பட்ட மருத்துவப் பதிவுகள்',
  breedingRecords: 'இனப்பெருக்கப் பதிவுகள்',
  assessmentsRecorded: 'பதிவு செய்யப்பட்ட மதிப்பீடுகள்',
  wholeFarm: 'முழு பண்ணை',
  monthlyFarmReport: 'மாதாந்திர பண்ணை அறிக்கை',
  avgFatSnf: 'சராசரி கொழுப்பு / SNF',
  payments: 'பணம்',
  netProfitShort: 'நிகர லாபம்',
  animal: 'மாடு',
  incomeExpenses: 'வருமானம் & செலவுகள்',
  vetFees: 'மருத்துவக் கட்டணம்',
  period: 'காலம்',
  amountShort: 'தொகை',
  feedExpenses: 'தீவனம் & செலவுகள்',
  item: 'பொருள்',
  noMilkEntries: 'இந்த மாதம் பால் பதிவுகள் இல்லை',
  noPayments: 'பணம் பதிவுகள் இல்லை',
  noFeedExpenses: 'தீவன செலவுகள் இல்லை',
  dateLocale: 'ta-IN',
  noFarmerName: 'விவசாயி',
  activitiesFootnote:
    'செயல்பாடுகள்: {feeds} தீவனப் பதிவுகள் · {payments} பணம் · {vaccinations} தடுப்பூசிகள் · {healthLogs} மருத்துவப் பதிவுகள் · {breeding} இனப்பெருக்கப் பதிவுகள் · {assessments} மதிப்பீடுகள்.',
  localFootnote:
    'இந்தச் சாதனத்தில் சேமிக்கப்பட்ட பதிவுகளிலிருந்து PathoTrace மூலம் உள்ளூரில் உருவாக்கப்பட்டது. உங்கள் பண்ணைப் பதிவுகளுக்காக இந்த அறிக்கையை வைத்துக் கொள்ளவும்.',
};

function reportText(language: AppLanguage) {
  return language === 'ta' ? REPORT_TEXT_TA : REPORT_TEXT_EN;
}

function fill(text: string, params: Record<string, string | number>): string {
  let result = text;
  for (const [name, value] of Object.entries(params)) {
    result = result.replaceAll(`{${name}}`, String(value));
  }
  return result;
}

export interface MonthlyReport {
  monthKey: string;
  monthLabel: string;
  milkLitres: number;
  morningLitres: number;
  eveningLitres: number;
  avgFat: number;
  avgSnf: number;
  milkEntryCount: number;
  incomeTotal: number;
  paymentLitres: number;
  feedCost: number;
  vetCost: number;
  tradeBuyCost: number;
  tradeSellIncome: number;
  netProfit: number;
  topAnimals: { animalId?: string; label: string; litres: number; sessions: number }[];
  counts: {
    payments: number;
    feeds: number;
    trades: number;
    vaccinations: number;
    healthLogs: number;
    breeding: number;
    assessments: number;
  };
  payments: PaymentEntry[];
  feeds: FeedEntry[];
}

export function buildMonthlyReport(
  state: FarmState,
  monthKey: string,
  language: AppLanguage = 'en'
): MonthlyReport {
  const text = reportText(language);
  const inMonth = (dateKey: string) => monthKeyOf(dateKey) === monthKey;
  const milk = state.milkEntries.filter((entry) => inMonth(entry.date));
  const payments = state.payments.filter((entry) => inMonth(entry.date));
  const feeds = state.feeds.filter((entry) => inMonth(entry.date));
  const healthLogs = state.healthLogs.filter((entry) => inMonth(entry.date));
  const trades = state.trades.filter((entry) => inMonth(entry.date));
  const vaccinations = state.vaccinations.filter((entry) => inMonth(entry.date));
  const breeding = state.breeding.filter(
    (entry) =>
      inMonth(entry.heatDate) ||
      (entry.inseminationDate ? inMonth(entry.inseminationDate) : false) ||
      (entry.calvingDate ? inMonth(entry.calvingDate) : false)
  );
  const assessments = state.assessments.filter((entry) =>
    inMonth(entry.createdAt.slice(0, 10))
  );

  const milkLitres = milk.reduce((sum, entry) => sum + entry.litres, 0);
  const morningLitres = milk
    .filter((entry) => entry.session === 'am')
    .reduce((sum, entry) => sum + entry.litres, 0);
  const eveningLitres = milk
    .filter((entry) => entry.session === 'pm')
    .reduce((sum, entry) => sum + entry.litres, 0);
  const avgFat =
    milk.length > 0 ? milk.reduce((sum, entry) => sum + entry.fat, 0) / milk.length : 0;
  const avgSnf =
    milk.length > 0 ? milk.reduce((sum, entry) => sum + entry.snf, 0) / milk.length : 0;

  const incomeTotal = payments.reduce((sum, entry) => sum + entry.amount, 0);
  const paymentLitres = payments.reduce((sum, entry) => sum + entry.litres, 0);
  const feedCost = feeds.reduce((sum, entry) => sum + entry.cost, 0);
  const vetCost = healthLogs.reduce((sum, entry) => sum + entry.vetFee, 0);
  const tradeBuyCost = trades
    .filter((entry) => entry.kind === 'buy')
    .reduce((sum, entry) => sum + entry.price, 0);
  const tradeSellIncome = trades
    .filter((entry) => entry.kind === 'sell')
    .reduce((sum, entry) => sum + entry.price, 0);

  const animalMap = new Map(state.animals.map((animal) => [animal.id, animal]));
  const byAnimal = new Map<string, { animalId?: string; label: string; litres: number; sessions: number }>();
  for (const entry of milk) {
    const key = entry.animalId ?? 'farm';
    const animal = entry.animalId ? animalMap.get(entry.animalId) : undefined;
    const label = animal
      ? `${animal.earTag}${animal.name ? ` · ${animal.name}` : ''}`
      : text.wholeFarm;
    const existing = byAnimal.get(key) ?? { animalId: entry.animalId, label, litres: 0, sessions: 0 };
    existing.litres += entry.litres;
    existing.sessions += 1;
    byAnimal.set(key, existing);
  }
  const topAnimals = Array.from(byAnimal.values())
    .map((row) => ({ ...row, litres: Math.round(row.litres * 10) / 10 }))
    .sort((a, b) => b.litres - a.litres);

  return {
    monthKey,
    monthLabel: formatMonthLabel(monthKey, language),
    milkLitres: Math.round(milkLitres * 10) / 10,
    morningLitres: Math.round(morningLitres * 10) / 10,
    eveningLitres: Math.round(eveningLitres * 10) / 10,
    avgFat: Math.round(avgFat * 10) / 10,
    avgSnf: Math.round(avgSnf * 10) / 10,
    milkEntryCount: milk.length,
    incomeTotal,
    paymentLitres: Math.round(paymentLitres * 10) / 10,
    feedCost,
    vetCost,
    tradeBuyCost,
    tradeSellIncome,
    netProfit: incomeTotal + tradeSellIncome - feedCost - vetCost - tradeBuyCost,
    topAnimals,
    counts: {
      payments: payments.length,
      feeds: feeds.length,
      trades: trades.length,
      vaccinations: vaccinations.length,
      healthLogs: healthLogs.length,
      breeding: breeding.length,
      assessments: assessments.length,
    },
    payments: [...payments].sort((a, b) => b.date.localeCompare(a.date)),
    feeds: [...feeds].sort((a, b) => b.date.localeCompare(a.date)),
  };
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvRow(values: (string | number)[]): string {
  return values.map(csvCell).join(',');
}

export function buildMonthlyReportCsv(
  state: FarmState,
  report: MonthlyReport,
  language: AppLanguage = 'en'
): string {
  const text = reportText(language);
  const lines: string[] = [];
  lines.push(csvRow([text.reportTitle]));
  lines.push(csvRow([text.month, report.monthLabel]));
  lines.push(csvRow([text.farmer, state.farmerVillage || '']));
  lines.push(csvRow([text.generated, new Date().toISOString().slice(0, 10)]));
  lines.push('');

  lines.push(csvRow([text.summary]));
  lines.push(csvRow([text.milk, report.milkLitres]));
  lines.push(csvRow([text.morningMilk, report.morningLitres]));
  lines.push(csvRow([text.eveningMilk, report.eveningLitres]));
  lines.push(csvRow([text.avgFat, report.avgFat]));
  lines.push(csvRow([text.avgSnf, report.avgSnf]));
  lines.push(csvRow([text.milkPayments, report.incomeTotal]));
  lines.push(csvRow([text.feedCost, report.feedCost]));
  lines.push(csvRow([text.vetCost, report.vetCost]));
  lines.push(csvRow([text.animalSales, report.tradeSellIncome]));
  lines.push(csvRow([text.animalPurchases, report.tradeBuyCost]));
  lines.push(csvRow([text.netProfit, report.netProfit]));
  lines.push('');

  lines.push(csvRow([text.milkByAnimal, text.litres, text.sessions]));
  for (const row of report.topAnimals) {
    lines.push(csvRow([row.label, row.litres, row.sessions]));
  }
  lines.push('');

  lines.push(
    csvRow([text.date, text.paymentPeriod, text.litres, text.ratePerLitre, text.amount, text.source])
  );
  for (const payment of report.payments) {
    lines.push(
      csvRow([
        payment.date,
        payment.periodLabel,
        payment.litres,
        payment.ratePerLitre,
        payment.amount,
        payment.source,
      ])
    );
  }
  lines.push('');

  lines.push(csvRow([text.date, text.feedItem, text.quantity, text.unit, text.cost]));
  for (const feed of report.feeds) {
    lines.push(csvRow([feed.date, feed.type, feed.quantity, feed.unit, feed.cost]));
  }
  lines.push('');

  lines.push(csvRow([text.activities]));
  lines.push(csvRow([text.feedsRecorded, report.counts.feeds]));
  lines.push(csvRow([text.paymentsRecorded, report.counts.payments]));
  lines.push(csvRow([text.tradesRecorded, report.counts.trades]));
  lines.push(csvRow([text.vaccinationsRecorded, report.counts.vaccinations]));
  lines.push(csvRow([text.healthLogsRecorded, report.counts.healthLogs]));
  lines.push(csvRow([text.breedingRecords, report.counts.breeding]));
  lines.push(csvRow([text.assessmentsRecorded, report.counts.assessments]));

  return lines.join('\n');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function tableRows(rows: (string | number)[][]): string {
  return rows
    .map(
      (row) =>
        `<tr>${row.map((cell, index) => `<${index === 0 ? 'td' : 'td'}>${escapeHtml(String(cell))}</td>`).join('')}</tr>`
    )
    .join('');
}

export function buildMonthlyReportHtml(
  state: FarmState,
  report: MonthlyReport,
  farmerName?: string,
  language: AppLanguage = 'en'
): string {
  const text = reportText(language);
  const animalRows =
    report.topAnimals.length > 0
      ? report.topAnimals
          .map(
            (row) =>
              `<tr><td>${escapeHtml(row.label)}</td><td>${row.litres.toFixed(1)} L</td><td>${row.sessions}</td></tr>`
          )
          .join('')
      : `<tr><td colspan="3">${escapeHtml(text.noMilkEntries)}</td></tr>`;
  const paymentRows =
    report.payments.length > 0
      ? report.payments
          .map(
            (p) =>
              `<tr><td>${escapeHtml(formatShortDate(p.date))}</td><td>${escapeHtml(p.periodLabel)}</td><td>${p.litres} L</td><td>${escapeHtml(formatRupee(p.amount))}</td></tr>`
          )
          .join('')
      : `<tr><td colspan="4">${escapeHtml(text.noPayments)}</td></tr>`;
  const feedRows =
    report.feeds.length > 0
      ? report.feeds
          .map(
            (f) =>
              `<tr><td>${escapeHtml(formatShortDate(f.date))}</td><td>${escapeHtml(f.type)}</td><td>${f.quantity} ${escapeHtml(f.unit)}</td><td>${escapeHtml(formatRupee(f.cost))}</td></tr>`
          )
          .join('')
      : `<tr><td colspan="4">${escapeHtml(text.noFeedExpenses)}</td></tr>`;

  const activities = fill(text.activitiesFootnote, {
    feeds: report.counts.feeds,
    payments: report.counts.payments,
    vaccinations: report.counts.vaccinations,
    healthLogs: report.counts.healthLogs,
    breeding: report.counts.breeding,
    assessments: report.counts.assessments,
  });

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body { font-family: -apple-system, Roboto, Arial, sans-serif; color: #1c2a22; padding: 28px; }
  h1 { color: #123D2C; margin: 0 0 4px; font-size: 24px; }
  h2 { color: #123D2C; font-size: 16px; margin: 24px 0 8px; }
  .meta { color: #5c6b61; font-size: 12px; margin-bottom: 18px; }
  .cards { display: flex; flex-wrap: wrap; gap: 10px; }
  .card { border: 1px solid #dfe6e0; border-radius: 10px; padding: 10px 14px; min-width: 130px; flex: 1; }
  .label { font-size: 11px; color: #5c6b61; text-transform: uppercase; letter-spacing: 0.4px; }
  .value { font-size: 20px; font-weight: 700; color: #123D2C; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  td { padding: 6px 8px; border-bottom: 1px solid #e7ece8; text-align: left; }
  .foot { margin-top: 26px; font-size: 10px; color: #6a786f; }
</style>
</head>
<body>
  <h1>PathoTrace · ${escapeHtml(text.monthlyFarmReport)}</h1>
  <div class="meta">
    ${escapeHtml(report.monthLabel)} · ${escapeHtml(farmerName || text.noFarmerName)}${state.farmerVillage ? ` · ${escapeHtml(state.farmerVillage)}` : ''}<br/>
    ${escapeHtml(text.generated)} ${escapeHtml(new Date().toLocaleDateString(text.dateLocale, { day: 'numeric', month: 'short', year: 'numeric' }))}
  </div>
  <div class="cards">
    <div class="card"><div class="label">${escapeHtml(text.milk)}</div><div class="value">${report.milkLitres.toFixed(1)} L</div></div>
    <div class="card"><div class="label">${escapeHtml(text.avgFatSnf)}</div><div class="value">${report.avgFat.toFixed(1)} / ${report.avgSnf.toFixed(1)}</div></div>
    <div class="card"><div class="label">${escapeHtml(text.payments)}</div><div class="value">${escapeHtml(formatRupee(report.incomeTotal))}</div></div>
    <div class="card"><div class="label">${escapeHtml(text.netProfitShort)}</div><div class="value">${escapeHtml(formatRupee(report.netProfit))}</div></div>
  </div>
  <h2>${escapeHtml(text.milkByAnimal)}</h2>
  <table><tr><td><b>${escapeHtml(text.animal)}</b></td><td><b>${escapeHtml(text.litres)}</b></td><td><b>${escapeHtml(text.sessions)}</b></td></tr>${animalRows}</table>
  <h2>${escapeHtml(text.incomeExpenses)}</h2>
  <table>
    ${tableRows([
      [text.feedCost, formatRupee(report.feedCost)],
      [text.vetFees, formatRupee(report.vetCost)],
      [text.animalPurchases, formatRupee(report.tradeBuyCost)],
      [text.animalSales, formatRupee(report.tradeSellIncome)],
      [text.netProfitShort, formatRupee(report.netProfit)],
    ])}
  </table>
  <h2>${escapeHtml(text.payments)}</h2>
  <table><tr><td><b>${escapeHtml(text.date)}</b></td><td><b>${escapeHtml(text.period)}</b></td><td><b>${escapeHtml(text.litres)}</b></td><td><b>${escapeHtml(text.amountShort)}</b></td></tr>${paymentRows}</table>
  <h2>${escapeHtml(text.feedExpenses)}</h2>
  <table><tr><td><b>${escapeHtml(text.date)}</b></td><td><b>${escapeHtml(text.item)}</b></td><td><b>${escapeHtml(text.quantity)}</b></td><td><b>${escapeHtml(text.cost)}</b></td></tr>${feedRows}</table>
  <div class="foot">
    ${escapeHtml(activities)}<br/>
    ${escapeHtml(text.localFootnote)}
  </div>
</body>
</html>`;
}
