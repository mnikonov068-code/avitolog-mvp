// src/utils/clientSearchLogic.ts

import { getNicheTemplates, getToneRules, type ClientToneAction } from './knowledgeRules';

export type ClientCategory = 'товар' | 'услуга';

export type ClientProblem =
  | 'bad-title'
  | 'no-photo'
  | 'no-price'
  | 'no-cta'
  | 'no-benefits'
  | 'no-price-argument';

export type ContactChannel = 'avito' | 'messenger' | 'call';

export type ClientGoal =
  | 'free-audit'
  | 'consultation'
  | 'promotion'
  | 'acquaintance';

export type NichePreset = 'auto' | 'realty' | 'services' | 'goods' | 'other';

export type Tone = 'friendly' | 'expert' | 'urgent';

export interface ClientSearchInput {
  // Блок 1 — О тебе
  myName: string;
  experience: number;
  niche: string;
  cases: string;
  contacts: string;

  // Блок 2 — О клиенте
  clientAdText: string;
  category: ClientCategory;
  problems: ClientProblem[];
  clientName?: string;

  // Блок 3 — Канал
  channel: ContactChannel;

  // Блок 4 — Цель
  goal: ClientGoal;

  // Новые поля
  nichePreset: NichePreset;
  tone: Tone;
}

export interface ClientSearchResult {
  text: string;
  variants: string[];
  warnings: string[];
}

const PROBLEM_LABELS: Record<ClientProblem, string> = {
  'bad-title': 'слабый заголовок',
  'no-photo': 'нет фото',
  'no-price': 'не указана цена',
  'no-cta': 'нет призыва к действию',
  'no-benefits': 'не показаны выгоды',
  'no-price-argument': 'цена не аргументирована',
};

const GOAL_LABELS: Record<ClientGoal, string> = {
  'free-audit': 'бесплатный аудит',
  consultation: 'консультация',
  promotion: 'услуги продвижения',
  acquaintance: 'знакомство',
};

const TONE_LABELS: Record<Tone, string> = {
  friendly: 'Дружелюбный',
  expert: 'Экспертный',
  urgent: 'Срочный',
};

const NICHE_LABELS: Record<NichePreset, string> = {
  auto: 'Автозапчасти',
  realty: 'Недвижимость',
  services: 'Услуги',
  goods: 'Товары',
  other: 'Другое',
};

function pickProblems(problems: ClientProblem[], limit = 3): string[] {
  return problems.slice(0, limit).map((p) => PROBLEM_LABELS[p]);
}

function formatProblems(problems: string[]): string {
  if (problems.length === 0) return '';
  if (problems.length === 1) return problems[0];
  return problems.slice(0, -1).join(', ') + ' и ' + problems[problems.length - 1];
}

function safeTrim(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function truncate(text: string, maxLength: number): { text: string; truncated: boolean } {
  if (text.length <= maxLength) return { text, truncated: false };
  const cut = text.slice(0, maxLength - 1).trimEnd();
  return { text: cut + '…', truncated: true };
}

/* ---------- Нишевые шаблоны для Авито ---------- */

function nicheAvitoCore(niche: NichePreset): string {
  return getNicheTemplates()[niche]?.core ?? '';
}

function nicheOfferText(niche: NichePreset): string {
  const templates = getNicheTemplates();
  return templates[niche]?.offer ?? templates.other?.offer ?? '';
}

/* ---------- Тональные обёртки ---------- */

function applyToneAction(base: string, action: ClientToneAction | undefined): string {
  if (!action || action.mode === 'identity') return base;
  if (action.mode === 'prefix') {
    const rest = action.lowerFirst ? `${base.charAt(0).toLowerCase()}${base.slice(1)}` : base;
    return `${action.prefix ?? ''}${rest}`;
  }
  return (action.replacements ?? []).reduce(
    (text, rule) => text.replace(new RegExp(rule.pattern), rule.replace),
    base
  );
}

function toneOpen(tone: Tone, base: string): string {
  const rules = getToneRules().clientSearch;
  return applyToneAction(base, (rules[tone] ?? rules.friendly)?.open);
}

function toneOffer(tone: Tone, base: string): string {
  const rules = getToneRules().clientSearch;
  return applyToneAction(base, (rules[tone] ?? rules.friendly)?.offer);
}

/* ---------- Авито ---------- */

function buildAvitoVariant(
  input: ClientSearchInput,
  tone: Tone,
  accent: 'problems' | 'price' | 'photo' | 'title'
): string {
  const problems = pickProblems(input.problems, 3);
  const problemsText = formatProblems(problems);

  const parts: string[] = [];

  const nicheTpl = getNicheTemplates()[input.nichePreset] ?? getNicheTemplates().other;
  const nicheCore = nicheTpl?.core ?? nicheAvitoCore(input.nichePreset);
  if (nicheCore) {
    parts.push(toneOpen(tone, nicheCore));
  } else {
    const fallback = (nicheTpl?.fallback ?? 'Заметил, что ваше объявление ({category}) теряется среди конкурентов?')
      .replace('{category}', input.category);
    parts.push(toneOpen(tone, fallback));
    if (nicheTpl?.fallbackExtra) parts.push(nicheTpl.fallbackExtra);
  }

  if (accent === 'problems') {
    if (problemsText) {
      parts.push(`Что не так: ${problemsText}.`);
    }
  } else if (accent === 'price') {
    parts.push(
      input.problems.includes('no-price') || input.problems.includes('no-price-argument')
        ? 'Цена не указана или не аргументирована — это снижает доверие и отклики.'
        : 'Цена выглядит слабо на фоне конкурентов — могу показать, как её аргументировать.'
    );
  } else if (accent === 'photo') {
    parts.push('Фото не выделяется в списке — а это первое, на что смотрят покупатели.');
  } else if (accent === 'title') {
    parts.push('Заголовок не цепляет — по нему вас просто не замечают в поиске.');
  }

  parts.push(toneOffer(tone, nicheOfferText(input.nichePreset)));

  parts.push('Ответьте "да" — пришлю разбор.');

  return parts.join(' ');
}

function buildAvitoVariants(input: ClientSearchInput): { variants: string[]; warnings: string[] } {
  const warnings: string[] = [];

  const accents: Array<'problems' | 'price' | 'photo' | 'title'> = [
    'problems',
    'price',
    'photo',
  ];

  const variants: string[] = accents.map((accent) => {
    let text = buildAvitoVariant(input, input.tone, accent);
    if (text.length > 500) {
      text = truncate(text, 500).text;
      if (!warnings.includes('Авито ограничивает длину сообщения 500 знаками. Текст адаптирован.')) {
        warnings.push('Авито ограничивает длину сообщения 500 знаками. Текст адаптирован.');
      }
    }
    return text;
  });

  return { variants, warnings };
}

/* ---------- Telegram / WhatsApp ---------- */

function buildMessengerVariant(
  input: ClientSearchInput,
  tone: Tone,
  accent: 'problems' | 'price' | 'photo'
): string {
  const problems = pickProblems(input.problems, 3);
  const problemsText = formatProblems(problems);

  const greeting = input.clientName?.trim()
    ? `Здравствуйте, ${input.clientName.trim()}!`
    : 'Здравствуйте!';

  const whoIAm = `Меня зовут ${input.myName || 'авитолог'}, я авитолог с опытом ${
    input.experience || 0
  } лет, специализация — ${input.niche || 'продвижение на Авито'}.`;

  let whyYou: string;
  if (accent === 'problems' && problemsText) {
    whyYou = `Увидел ваше объявление (${input.category}) — ${problemsText}.`;
  } else if (accent === 'price') {
    whyYou = `Увидел ваше объявление (${input.category}) — цена не аргументирована, это снижает доверие.`;
  } else if (accent === 'photo') {
    whyYou = `Увидел ваше объявление (${input.category}) — фото не выделяется среди конкурентов.`;
  } else {
    whyYou = `Увидел ваше объявление (${input.category}) — есть что улучшить.`;
  }
  whyYou = toneOpen(tone, whyYou);

  const offer = toneOffer(tone, 'Могу помочь с оформлением и продвижением.');

  const caseLine = input.cases?.trim() ? `${safeTrim(input.cases)}.` : '';

  const cta = 'Если интересно — напишите, пришлю бесплатный разбор.';

  const parts = [greeting, whoIAm, whyYou, offer];
  if (caseLine) parts.push(caseLine);
  parts.push(cta);

  return parts.join('\n\n');
}

function buildMessengerVariants(input: ClientSearchInput): {
  variants: string[];
  warnings: string[];
} {
  const warnings: string[] = [];

  const accents: Array<'problems' | 'price' | 'photo'> = ['problems', 'price', 'photo'];

  const variants: string[] = accents.map((accent) => {
    let text = buildMessengerVariant(input, input.tone, accent);
    if (text.length > 1000) {
      text = truncate(text, 1000).text;
      if (!warnings.includes('Сообщение превышает 1000 знаков. Текст адаптирован.')) {
        warnings.push('Сообщение превышает 1000 знаков. Текст адаптирован.');
      }
    }
    return text;
  });

  return { variants, warnings };
}

/* ---------- Звонок ---------- */

function buildCallVariant(
  input: ClientSearchInput,
  tone: Tone,
  accent: 'problems' | 'price' | 'photo'
): string {
  const problems = pickProblems(input.problems, 3);
  const problemsText = formatProblems(problems);

  const lines: string[] = [];

  lines.push('=== СКРИПТ ЗВОНКА ===');
  lines.push('');
  lines.push(
    `— Здравствуйте! Меня зовут ${input.myName || 'авитолог'}, я авитолог.`
  );
  lines.push('');

  let reason: string;
  if (accent === 'problems' && problemsText) {
    reason = `Увидел ваше объявление (${input.category}) — заметил, что ${problemsText}.`;
  } else if (accent === 'price') {
    reason = `Увидел ваше объявление (${input.category}) — цена не аргументирована, это снижает доверие.`;
  } else if (accent === 'photo') {
    reason = `Увидел ваше объявление (${input.category}) — фото не выделяется среди конкурентов.`;
  } else {
    reason = `Увидел ваше объявление (${input.category}) — заметил, что есть что улучшить.`;
  }
  lines.push(`— ${toneOpen(tone, reason)}`);
  lines.push('');
  lines.push('ВОПРОСЫ:');
  lines.push('— Скажите, вы давно продаёте?');
  lines.push('— Какой бюджет на продвижение?');
  lines.push('— Что для вас важнее — просмотры или звонки?');
  lines.push('— Пробовали уже продвигать объявление?');
  lines.push('');
  lines.push(
    `— ${toneOffer(
      tone,
      'Могу сделать бесплатный аудит и показать, как поднять просмотры.'
    )}`
  );
  lines.push('');
  lines.push('РАБОТА С ВОЗРАЖЕНИЯМИ:');
  lines.push('— «Нет времени» → «Аудит займёт 10 минут, пришлю текстом».');
  lines.push(
    '— «Уже есть авитолог» → «Могу сделать независимый разбор, чтобы сравнить».'
  );
  lines.push(
    '— «Дорого» → «Бесплатный аудит покажет, стоит ли вкладываться».'
  );
  lines.push('');
  lines.push(
    `— Если интересно — ${GOAL_LABELS[input.goal]}. Связаться: ${
      input.contacts || 'укажите контакты'
    }.`
  );

  return lines.join('\n');
}

function buildCallVariants(input: ClientSearchInput): {
  variants: string[];
  warnings: string[];
} {
  const warnings: string[] = [];
  const accents: Array<'problems' | 'price' | 'photo'> = ['problems', 'price', 'photo'];
  const variants = accents.map((accent) => buildCallVariant(input, input.tone, accent));
  return { variants, warnings };
}

/* ---------- Публичная функция ---------- */

export function generateClientMessage(input: ClientSearchInput): ClientSearchResult {
  let result: { variants: string[]; warnings: string[] };

  switch (input.channel) {
    case 'avito':
      result = buildAvitoVariants(input);
      break;
    case 'messenger':
      result = buildMessengerVariants(input);
      break;
    case 'call':
      result = buildCallVariants(input);
      break;
    default:
      return { text: '', variants: [], warnings: ['Неизвестный канал связи.'] };
  }

  const [first, ...rest] = result.variants;
  return {
    text: first ?? '',
    variants: result.variants,
    warnings: result.warnings,
  };
}

/* Экспортируем справочники для UI */
export { NICHE_LABELS, TONE_LABELS };