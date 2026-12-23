// src/utils/clientSearchLogic.ts

import { getCopywritingRules } from './knowledgeRules';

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

/* ---------- Копирайтинг: правила из базы ---------- */

const copyRules = getCopywritingRules();
const copyRuleEx = (id: string): string =>
  copyRules.find((r) => r.id === id)?.example ?? '';

const CW_ENTRY =
  copyRuleEx('enter-dialog') || 'Здравствуйте! Я авитолог, заметил ваше объявление…';
const CW_STORY =
  (copyRuleEx('story-not-direct') || '').replace('заголовком', 'объявлением') ||
  'Однажды ко мне пришёл продавец с таким же объявлением — после правки просмотры выросли в 3 раза.';
const CW_QUESTION =
  copyRuleEx('end-with-question') || 'Ответьте "да" — пришлю разбор?';
const CW_FEAR =
  'Если не исправить — потеряете просмотры.';
const CW_RELIEF =
  copyRuleEx('cognitive-relief') || 'Это займёт 5 минут. Вам не нужно ничего делать — просто ответьте.';

/** Обрезает тело по лимиту, но сохраняет финальный вопрос в конце. */
function fitWithEndQuestion(body: string, maxLength: number, question: string): string {
  const q = question.trim();
  if (q && !body.trim().endsWith(q)) {
    const sep = body.endsWith(' ') ? '' : ' ';
    const combined = `${body}${sep}${q}`;
    if (combined.length <= maxLength) return combined;
    const room = Math.max(0, maxLength - q.length - 2);
    return `${body.slice(0, room).trimEnd()}…${sep}${q}`;
  }
  if (body.length <= maxLength) return body;
  return `${body.slice(0, maxLength - 1).trimEnd()}…`;
}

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
  switch (niche) {
    case 'auto':
      return 'Заметил, что ваше объявление по запчастям теряется среди конкурентов.';
    case 'realty':
      return 'Увидел ваше объявление по недвижимости — есть что улучшить.';
    case 'services':
      return 'Заметил, что ваше объявление по услугам не дотягивает до конкурентов.';
    case 'goods':
      return 'Увидел ваше объявление — товар хороший, но оформление не дотягивает.';
    case 'other':
    default:
      return '';
  }
}

/* ---------- Тональные обёртки ---------- */

function toneOpen(tone: Tone, base: string): string {
  switch (tone) {
    case 'friendly':
      return base;
    case 'expert':
      return base.replace(/^Заметил/, 'Проанализировал').replace(/^Увидел/, 'Проанализировал');
    case 'urgent':
      return `Пока есть время — ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
    default:
      return base;
  }
}

function toneOffer(tone: Tone, base: string): string {
  switch (tone) {
    case 'friendly':
      return base;
    case 'expert':
      return base.replace(/^Могу/, 'Рекомендую').replace(/^Могу сделать/, 'Рекомендую сделать');
    case 'urgent':
      return `Успейте — ${base.charAt(0).toLowerCase()}${base.slice(1)}`;
    default:
      return base;
  }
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

  parts.push(CW_ENTRY);

  const nicheCore = nicheAvitoCore(input.nichePreset);
  if (nicheCore) {
    parts.push(toneOpen(tone, nicheCore));
  } else {
    parts.push(
      toneOpen(
        tone,
        `Заметил, что ваше объявление (${input.category}) теряется среди конкурентов?`
      )
    );
    parts.push('Товар хороший, но оформление не дотягивает.');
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

  if (input.nichePreset === 'auto') {
    parts.push(
      toneOffer(
        tone,
        'Могу показать, как поднять просмотры в 2–3 раза — бесплатный аудит.'
      )
    );
  } else if (input.nichePreset === 'realty') {
    parts.push(
      toneOffer(
        tone,
        'Могу сделать бесплатный аудит и показать, как повысить отклики.'
      )
    );
  } else if (input.nichePreset === 'services') {
    parts.push(
      toneOffer(tone, 'Могу показать, как поднять заявки — бесплатный аудит.')
    );
  } else if (input.nichePreset === 'goods') {
    parts.push(toneOffer(tone, 'Могу сделать бесплатный аудит.'));
  } else {
    parts.push(
      toneOffer(tone, 'Могу показать, как поднять просмотры — бесплатный аудит.')
    );
  }

  parts.push(CW_STORY);
  parts.push(CW_FEAR);
  parts.push(CW_RELIEF);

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
    let body = buildAvitoVariant(input, input.tone, accent);
    let text = fitWithEndQuestion(body, 500, CW_QUESTION);
    if (text !== body && text.length >= 500) {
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

  const parts = [CW_ENTRY, greeting, whoIAm, whyYou, offer, CW_STORY, CW_FEAR, CW_RELIEF];
  if (caseLine) parts.push(caseLine);
  parts.push(cta);
  parts.push(CW_QUESTION);

  return parts.join('\n\n');
}

function buildMessengerVariants(input: ClientSearchInput): {
  variants: string[];
  warnings: string[];
} {
  const warnings: string[] = [];

  const accents: Array<'problems' | 'price' | 'photo'> = ['problems', 'price', 'photo'];

  const variants: string[] = accents.map((accent) => {
    let body = buildMessengerVariant(input, input.tone, accent);
    let text = fitWithEndQuestion(body, 1000, CW_QUESTION);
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
  lines.push(`— ${CW_ENTRY}`);
  lines.push(`— Меня зовут ${input.myName || 'авитолог'}, опыт ${input.experience || 0} лет, специализация — ${input.niche || 'продвижение на Авито'}.`);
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
  lines.push(`— ${CW_STORY}`);
  lines.push('');
  lines.push(`— ${CW_FEAR}`);
  lines.push('');
  lines.push(`— ${CW_RELIEF}`);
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
  lines.push('');
  lines.push(`— ${CW_QUESTION}`);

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