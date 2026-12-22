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

const STOP_WORDS = new Set([
  'для', 'это', 'как', 'что', 'или', 'при', 'без', 'над', 'под', 'про',
  'ваш', 'ваша', 'ваше', 'ваши', 'наши', 'свой', 'свои', 'своя',
  'продам', 'продаю', 'куплю', 'купить', 'авито', 'объявление',
  'новый', 'новая', 'новое', 'новые', 'цена', 'руб',
]);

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
    .filter((word) => (word.length >= 3 || /\d/.test(word)) && word.length >= 2 && !STOP_WORDS.has(word));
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

  const medianPrice = median(offers.map((offer) => offer.price));
  const userPrice = parsePrice(input.userPrice);
  const priceDeltaPercent =
    userPrice == null || medianPrice === 0 ? null : ((userPrice - medianPrice) / medianPrice) * 100;

  let priceVerdict: string;
  if (userPrice == null) {
    priceVerdict = 'Укажите свою цену в поле аудита, чтобы сравнить её с медианой конкурентов.';
  } else if (priceDeltaPercent != null && priceDeltaPercent > 10) {
    priceVerdict = `Ваша цена выше медианы на ${formatPercent(priceDeltaPercent)}% — обоснуйте в описании`;
  } else if (priceDeltaPercent != null && priceDeltaPercent < -10) {
    priceVerdict = 'Цена ниже медианы — проверьте, не слишком ли дёшево';
  } else {
    priceVerdict = `Цена близка к медиане (${formatMoney(medianPrice)} ₽, отличие ${formatPercent(priceDeltaPercent ?? 0)}%).`;
  }

  const userTokens = unique(tokens(input.userTitle));
  const userSet = new Set(userTokens);
  const frequency = new Map<string, number>();

  for (const offer of offers) {
    for (const word of unique(tokens(offer.title))) {
      frequency.set(word, (frequency.get(word) ?? 0) + 1);
    }
  }

  const threshold = 1;
  const ranked = [...frequency.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'));
  const sharedWords = ranked.filter(([word]) => userSet.has(word)).map(([word]) => word).slice(0, 8);
  const missingKeywords = ranked
    .filter(([word, count]) => count >= threshold && !userSet.has(word))
    .map(([word]) => word)
    .slice(0, 8);

  const avgTitleLength = offers.reduce((sum, offer) => sum + offer.title.length, 0) / offers.length;
  const recommendations: string[] = [priceVerdict];

  if (missingKeywords.length > 0) {
    recommendations.push(
      `Конкуренты используют слова, которых нет в вашем заголовке: ${missingKeywords.slice(0, 5).join(', ')}. Добавьте 1–2, если они описывают ваш товар.`,
    );
  } else {
    recommendations.push(
      'В заголовке уже есть частые слова конкурентов. Оставьте их и добавьте конкретное отличие: состояние, комплектацию или срок.',
    );
  }

  if (sharedWords.length > 0) {
    recommendations.push(
      `Общие слова с конкурентами: ${sharedWords.slice(0, 5).join(', ')}. На них нельзя отличиться — усильте хвост заголовка своей выгодой.`,
    );
  } else if (input.userTitle.trim()) {
    recommendations.push(
      'С заголовками конкурентов почти нет общих слов. Проверьте, что в вашем есть то, что люди вводят в поиск.',
    );
  } else {
    recommendations.push('Заполните заголовок своего объявления, чтобы увидеть пропущенные слова конкурентов.');
  }

  if (input.userTitle.trim() && input.userTitle.trim().length + 12 < avgTitleLength) {
    recommendations.push(
      `Ваш заголовок короче типичного у конкурентов (~${Math.round(avgTitleLength)} знаков). Добавьте модель или характеристику, но держите его в пределах 60 знаков.`,
    );
  } else if (priceDeltaPercent != null && priceDeltaPercent > 10) {
    recommendations.push(
      'Разложите более высокую цену в описании: что входит, гарантия, состояние и чем товар не равен соседним карточкам.',
    );
  } else if (priceDeltaPercent != null && priceDeltaPercent < -10) {
    recommendations.push(
      'Если низкая цена честная, напишите почему: без посредника, витринный образец или срочность. Иначе она выглядит подозрительно.',
    );
  } else if (offers.length < 3) {
    recommendations.push('Для устойчивой медианы добавьте ещё 2–3 конкурента из того же города и в том же состоянии.');
  } else {
    recommendations.push(
      'Цена не выделяет карточку сама по себе: после общих ключей поставьте в заголовок одну свою выгоду, которой нет у большинства.',
    );
  }

  if (skipped > 0 && recommendations.length < 5) {
    recommendations.push(
      `Не разобраны строки: ${skipped}. Пишите каждую как «Заголовок — Цена», цену — числом.`,
    );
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
    recommendations: recommendations.slice(0, 5),
  };
}
