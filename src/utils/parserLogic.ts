// src/utils/parserLogic.ts

export interface CompetitorItem {
  title: string;
  price: number | null;
  url: string;
}

export interface ParsedCompetitors {
  items: CompetitorItem[];
  median: number;
  min: number;
  max: number;
  sharedWords: string[];
  missingKeywords: string[];
  recommendations: string[];
}

export type ParseResult = ParsedCompetitors | { error: string };

function isError(x: ParseResult): x is { error: string } {
  return (x as { error?: string }).error !== undefined;
}

/* ---------- Вспомогательные ---------- */

function toNumberOrNull(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^\d]/g, '');
    if (!cleaned) return null;
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

function normalizeItem(raw: unknown): CompetitorItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  const price = toNumberOrNull(obj.price);
  const url = typeof obj.url === 'string' ? obj.url.trim() : '';

  if (!title && !url) return null;
  return { title, price, url };
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }
  return sorted[mid];
}

/**
 * Извлекает слова длиннее 3 символов, приводит к нижнему регистру,
 * убирает пунктуацию.
 */
function extractWords(text: string): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 3);
}

/**
 * Считает частоту слов в массиве заголовков.
 */
function countWords(titles: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const title of titles) {
    const words = new Set(extractWords(title)); // считаем слово один раз на заголовок
    for (const w of words) {
      map.set(w, (map.get(w) ?? 0) + 1);
    }
  }
  return map;
}

/* ---------- Основная функция ---------- */

export function parseCompetitors(
  json: string,
  userTitle = ''
): ParseResult {
  if (!json || !json.trim()) {
    return { error: 'Вставьте JSON с данными конкурентов.' };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (e) {
    return {
      error: `Не удалось разобрать JSON: ${
        e instanceof Error ? e.message : 'неизвестная ошибка'
      }`,
    };
  }

  if (!Array.isArray(raw)) {
    return { error: 'JSON должен быть массивом объектов вида { title, price, url }.' };
  }

  const items: CompetitorItem[] = [];
  for (const entry of raw) {
    const item = normalizeItem(entry);
    if (item) items.push(item);
  }

  if (items.length === 0) {
    return { error: 'В JSON не найдено ни одного объявления с title или url.' };
  }

  const prices = items
    .map((i) => i.price)
    .filter((p): p is number => p !== null);

  const min = prices.length ? Math.min(...prices) : 0;
  const max = prices.length ? Math.max(...prices) : 0;
  const med = median(prices);

  const titles = items.map((i) => i.title).filter(Boolean);
  const wordCounts = countWords(titles);

  // Общие слова: встречаются минимум в 2 заголовках (или в 30%+ заголовков)
  const threshold = Math.max(2, Math.ceil(titles.length * 0.3));
  const sharedWords = Array.from(wordCounts.entries())
    .filter(([, count]) => count >= threshold)
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word)
    .slice(0, 15);

  // Слова, которые есть у конкурентов, но нет в заголовке пользователя
  const userWords = new Set(extractWords(userTitle));
  const missingKeywords = sharedWords.filter((w) => !userWords.has(w));

  // Рекомендации
  const recommendations: string[] = [];

  if (prices.length > 0) {
    recommendations.push(
      `Медиана цен конкурентов — ${med} ₽ (диапазон ${min}–${max} ₽). Ориентируйтесь на этот коридор при выборе цены.`
    );
  } else {
    recommendations.push(
      'У конкурентов не указаны цены — добавьте конкретную цену в своё объявление, это повышает доверие.'
    );
  }

  if (missingKeywords.length > 0) {
    recommendations.push(
      `Добавьте в заголовок и описание ключевые слова, которые используют конкуренты: ${missingKeywords
        .slice(0, 8)
        .join(', ')}.`
    );
  } else if (userTitle) {
    recommendations.push(
      'Ваш заголовок уже содержит основные ключевые слова конкурентов — можно усилить конкретикой (модель, характеристики, бонусы).'
    );
  } else {
    recommendations.push(
      'Укажите свой заголовок в поле выше — покажем, каких слов конкурентов в нём не хватает.'
    );
  }

  if (sharedWords.length > 0) {
    recommendations.push(
      `Проверьте, есть ли в вашем заголовке самые частые слова конкурентов: ${sharedWords
        .slice(0, 5)
        .join(', ')}.`
    );
  }

  recommendations.push(
    'Сделайте главное фото ярким и контрастным — оно должно выделяться в списке среди карточек конкурентов.'
  );

  if (prices.length > 0 && userTitle) {
    recommendations.push(
      'Если ваша цена ниже медианы — аргументируйте это в описании (акция, распродажа, сезон), чтобы не вызывать подозрений.'
    );
  }

  return {
    items,
    median: med,
    min,
    max,
    sharedWords,
    missingKeywords,
    recommendations: recommendations.slice(0, 5),
  };
}

export { isError };