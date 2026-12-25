// src/utils/parserLogic.ts

import { fillRuleTemplate, getParserRules } from './knowledgeRules';

export interface CompetitorItem {
  title: string;
  price: number | null;
  url: string;
  description: string;
  seller: string;
  sellerType: string;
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
  const descriptionSource = [obj.description, obj.desc, obj.text].find((value) => typeof value === 'string' && value.trim());
  const description = typeof descriptionSource === 'string' ? descriptionSource.trim() : '';
  const seller = typeof obj.seller === 'string' ? obj.seller.trim() : '';
  const sellerType = typeof obj.sellerType === 'string' ? obj.sellerType.trim() : '';

  if (!title && !url) return null;
  return { title, price, url, description, seller, sellerType };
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
  const minLen = getParserRules().minWordLength;
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length > minLen);
}

function parserText(key: string, vars: Record<string, string | number> = {}, fallback = ''): string {
  return fillRuleTemplate(getParserRules().texts[key] ?? fallback, vars);
}

function parserError(key: string, vars: Record<string, string | number> = {}, fallback = ''): string {
  return fillRuleTemplate(getParserRules().errors[key] ?? fallback, vars);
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
    return { error: parserError('empty', {}, 'Вставьте JSON с данными конкурентов.') };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (e) {
    return {
      error: parserError(
        'invalidJson',
        { message: e instanceof Error ? e.message : 'неизвестная ошибка' },
        `Не удалось разобрать JSON: ${e instanceof Error ? e.message : 'неизвестная ошибка'}`,
      ),
    };
  }

  if (!Array.isArray(raw)) {
    return { error: parserError('notArray', {}, 'JSON должен быть массивом объектов вида { title, price, url }.') };
  }

  const items: CompetitorItem[] = [];
  for (const entry of raw) {
    const item = normalizeItem(entry);
    if (item) items.push(item);
  }

  if (items.length === 0) {
    return { error: parserError('noItems', {}, 'В JSON не найдено ни одного объявления с title или url.') };
  }

  const prices = items
    .map((i) => i.price)
    .filter((p): p is number => p !== null);

  const min = prices.length ? Math.min(...prices) : 0;
  const max = prices.length ? Math.max(...prices) : 0;
  const med = median(prices);

  const parserRules = getParserRules();
  const titles = items.map((i) => i.title).filter(Boolean);
  const wordCounts = countWords(titles);

  // Порог общих слов задаётся в knowledgeBase.rules.parser: минимум N заголовков или доля от выборки.
  const threshold = Math.max(parserRules.sharedMinCount, Math.ceil(titles.length * parserRules.sharedMinRatio));
  const sharedWords = Array.from(wordCounts.entries())
    .filter(([, count]) => count >= threshold)
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word)
    .slice(0, parserRules.maxSharedWords);

  // Слова, которые есть у конкурентов, но нет в заголовке пользователя
  const userWords = new Set(extractWords(userTitle));
  const missingKeywords = sharedWords.filter((w) => !userWords.has(w));

  // Рекомендации
  const recommendations: string[] = [
    'По базе знаний: сначала изучите конкурентов, затем сравните свою карточку и оптимизируйте заголовок, цену и фото.',
  ];

  if (prices.length > 0) {
    recommendations.push(parserText('median', { median: med, min, max }));
  } else {
    recommendations.push(parserText('noPrices'));
  }

  if (missingKeywords.length > 0) {
    recommendations.push(
      parserText('missingKeywords', { words: missingKeywords.slice(0, parserRules.maxMissingInTip).join(', ') }),
    );
  } else if (userTitle) {
    recommendations.push(parserText('keywordsOk'));
  } else {
    recommendations.push(parserText('needTitle'));
  }

  if (sharedWords.length > 0) {
    recommendations.push(
      parserText('sharedWords', { words: sharedWords.slice(0, parserRules.maxSharedInTip).join(', ') }),
    );
  }

  recommendations.push(parserText('photoTip'));

  if (prices.length > 0 && userTitle) {
    recommendations.push(parserText('lowPriceTip'));
  }

  return {
    items,
    median: med,
    min,
    max,
    sharedWords,
    missingKeywords,
    recommendations: recommendations.slice(0, parserRules.maxRecommendations),
  };
}

export { isError };