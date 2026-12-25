import { fillRuleTemplate, getCompetitorRules } from './knowledgeRules';

export interface CompetitorOffer {
  title: string;
  price: number;
}

export interface CompetitorComparisonInput {
  userTitle: string;
  userPrice: string;
  raw: string;
}

export interface CompetitorComparison {
  offers: CompetitorOffer[];
  skipped: number;
  median: number;
  userPrice: number | null;
  /** Positive — user is more expensive than the median. */
  priceDeltaPercent: number | null;
  priceVerdict: string;
  sharedWords: string[];
  missingKeywords: string[];
  recommendations: string[];
}

/* Стоп-слова, пороги и тексты рекомендаций — в knowledgeBase.rules.competitors.
   Разбор строк, медиана и частота слов остаются в коде: это алгоритм, а не правило. */

function stopWords(): Set<string> {
  return new Set(getCompetitorRules().stopWords);
}

function competitorText(key: string, vars: Record<string, string | number> = {}, fallback = ''): string {
  const template = getCompetitorRules().texts[key] ?? fallback;
  return fillRuleTemplate(template, vars);
}

function parsePrice(raw: string): number | null {
  const match = raw.replace(/\u00a0/g, ' ').match(/(\d[\d\s]{0,14})/);
  if (!match) return null;
  const value = Number(match[1].replace(/\s/g, ''));
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function tokens(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/ё/g, 'е')
    .split(/[^a-zа-я0-9]+/i)
    .map((word) => word.trim())
    .filter((word) => (word.length >= 3 || /\d/.test(word)) && word.length >= 2 && !stopWords().has(word));
}

function unique(words: string[]): string[] {
  return [...new Set(words)];
}

function formatPercent(value: number): string {
  const rounded = Math.round(Math.abs(value) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Math.round(value));
}

export function parseCompetitorLines(raw: string): { offers: CompetitorOffer[]; skipped: number } {
  const offers: CompetitorOffer[] = [];
  let skipped = 0;

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const parts = trimmed.split(/\s*[—–]\s*|\s+-\s+/);
    if (parts.length < 2) {
      skipped += 1;
      continue;
    }

    const price = parsePrice(parts[parts.length - 1]);
    const title = parts.slice(0, -1).join(' — ').trim();
    if (!title || price == null) {
      skipped += 1;
      continue;
    }

    offers.push({ title, price });
  }

  return { offers, skipped };
}

export function compareWithCompetitors(input: CompetitorComparisonInput): CompetitorComparison | null {
  const { offers, skipped } = parseCompetitorLines(input.raw);
  if (offers.length === 0) return null;

  const competitorRules = getCompetitorRules();
  const medianPrice = median(offers.map((offer) => offer.price));
  const userPrice = parsePrice(input.userPrice);
  const priceDeltaPercent =
    userPrice == null || medianPrice === 0 ? null : ((userPrice - medianPrice) / medianPrice) * 100;
  const deltaLimit = competitorRules.priceDeltaPercent;

  let priceVerdict: string;
  if (userPrice == null) {
    priceVerdict = competitorText('noUserPrice', {}, 'Укажите свою цену в поле аудита, чтобы сравнить её с медианой конкурентов.');
  } else if (priceDeltaPercent != null && priceDeltaPercent > deltaLimit) {
    priceVerdict = competitorText('priceAbove', { delta: formatPercent(priceDeltaPercent) }, `Ваша цена выше медианы на ${formatPercent(priceDeltaPercent)}% — обоснуйте в описании`);
  } else if (priceDeltaPercent != null && priceDeltaPercent < -deltaLimit) {
    priceVerdict = competitorText('priceBelow', {}, 'Цена ниже медианы — проверьте, не слишком ли дёшево');
  } else {
    priceVerdict = competitorText(
      'priceNear',
      { median: formatMoney(medianPrice), delta: formatPercent(priceDeltaPercent ?? 0) },
      `Цена близка к медиане (${formatMoney(medianPrice)} ₽, отличие ${formatPercent(priceDeltaPercent ?? 0)}%).`,
    );
  }

  const userTokens = unique(tokens(input.userTitle));
  const userSet = new Set(userTokens);
  const frequency = new Map<string, number>();

  for (const offer of offers) {
    for (const word of unique(tokens(offer.title))) {
      frequency.set(word, (frequency.get(word) ?? 0) + 1);
    }
  }

  const threshold = competitorRules.keywordMinCount;
  const maxKeywords = competitorRules.maxKeywords;
  const ranked = [...frequency.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'));
  const sharedWords = ranked.filter(([word]) => userSet.has(word)).map(([word]) => word).slice(0, maxKeywords);
  const missingKeywords = ranked
    .filter(([word, count]) => count >= threshold && !userSet.has(word))
    .map(([word]) => word)
    .slice(0, maxKeywords);

  const avgTitleLength = offers.reduce((sum, offer) => sum + offer.title.length, 0) / offers.length;
  const recommendations: string[] = [
    'По базе знаний: изучите выдачу, сравните свою карточку с конкурентами и только потом меняйте заголовок и цену.',
    priceVerdict,
  ];

  if (missingKeywords.length > 0) {
    recommendations.push(
      competitorText('missingKeywords', { words: missingKeywords.slice(0, 5).join(', ') }),
    );
  } else {
    recommendations.push(competitorText('keywordsOk'));
  }

  if (sharedWords.length > 0) {
    recommendations.push(
      competitorText('sharedWords', { words: sharedWords.slice(0, 5).join(', ') }),
    );
  } else if (input.userTitle.trim()) {
    recommendations.push(competitorText('noSharedWords'));
  } else {
    recommendations.push(competitorText('emptyTitle'));
  }

  if (input.userTitle.trim() && input.userTitle.trim().length + competitorRules.titleShorterBy < avgTitleLength) {
    recommendations.push(competitorText('titleShort', { avg: Math.round(avgTitleLength) }));
  } else if (priceDeltaPercent != null && priceDeltaPercent > deltaLimit) {
    recommendations.push(competitorText('justifyHigh'));
  } else if (priceDeltaPercent != null && priceDeltaPercent < -deltaLimit) {
    recommendations.push(competitorText('justifyLow'));
  } else if (offers.length < competitorRules.minOffersForMedian) {
    recommendations.push(competitorText('needMoreOffers'));
  } else {
    recommendations.push(competitorText('defaultTip'));
  }

  if (skipped > 0 && recommendations.length < competitorRules.maxRecommendations) {
    recommendations.push(competitorText('skippedLines', { skipped }));
  }

  return {
    offers,
    skipped,
    median: medianPrice,
    userPrice,
    priceDeltaPercent,
    priceVerdict,
    sharedWords,
    missingKeywords,
    recommendations: recommendations.slice(0, competitorRules.maxRecommendations),
  };
}
