// src/utils/clientSearchLogic.ts

import {
  getClientCopyTemplates,
  getClientMessageLimits,
  getCopywritingRuleExample,
  getNicheTemplates,
  getToneRules,
  type ClientToneAction,
} from './knowledgeRules';
import { auditListing } from './auditLogic';
import { isGenericTitle, titleHasSpecifics } from './knowledgeBrain';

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

/* ---------- Копирайтинг: тексты из knowledgeBase, структура сообщений остаётся в коде ---------- */

function copyBits() {
  const templates = getClientCopyTemplates();
  return {
    entry: templates.entry || getCopywritingRuleExample('enter-dialog'),
    story: templates.story || getCopywritingRuleExample('story-not-direct'),
    benefits: templates.benefits || getCopywritingRuleExample('write-about-him'),
    fear: templates.fear || getCopywritingRuleExample('fear-of-loss'),
    relief: templates.relief || getCopywritingRuleExample('cognitive-relief'),
    question: templates.question || getCopywritingRuleExample('end-with-question'),
  };
}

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

export function detectClientProblems(adText: string): ClientProblem[] {
  const text = adText.trim();
  if (!text) return [];
  const [firstLine, ...rest] = text.split(/\n+/);
  const title = firstLine.trim();
  const description = rest.join('\n').trim() || text;
  const audit = auditListing({
    title,
    description,
    photoCount: 5,
    price: /\d[\d\s]{2,}/.test(text) ? '1' : '',
    hasPriceJustification: false,
    hasUniquePhoto: true,
    hasCompetitorAnalysis: false,
  });
  const failed = new Set(audit.results.filter((item) => !item.passed).map((item) => item.criterion));
  const found: ClientProblem[] = [];
  if (!titleHasSpecifics(title) || isGenericTitle(title) || [...failed].some((item) => item.includes('Заголовок'))) found.push('bad-title');
  if (!/\d[\d\s]{2,}/.test(text)) found.push('no-price');
  if ([...failed].some((item) => item.includes('призыв') || item.includes('CTA'))) found.push('no-cta');
  if ([...failed].some((item) => item.includes('выгод'))) found.push('no-benefits');
  if ([...failed].some((item) => item.includes('аргумент'))) found.push('no-price-argument');
  return found;
}

function resolvedProblems(input: ClientSearchInput): ClientProblem[] {
  return [...new Set([...detectClientProblems(input.clientAdText), ...input.problems])];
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
  const problems = pickProblems(resolvedProblems(input), 3);
  const problemsText = formatProblems(problems);
  const cw = copyBits();
  const parts: string[] = [];

  // вход → история → выгоды → страх потери → снятие нагрузки; вопрос добавляется отдельно в конце
  parts.push(cw.entry);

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

  parts.push(cw.story);

  if (accent === 'problems') {
    if (problemsText) {
      parts.push(`Вы получите разбор: ${problemsText}.`);
    } else {
      parts.push(cw.benefits);
    }
  } else if (accent === 'price') {
    parts.push(
      input.problems.includes('no-price') || input.problems.includes('no-price-argument')
        ? 'Вы получите понятную цену: покупатель сразу видит, за что платит.'
        : 'Вы получите аргументацию цены — так объявление выглядит честнее конкурентов.'
    );
  } else if (accent === 'photo') {
    parts.push('Вы получите фото, которое выделяется в списке — на него смотрят в первую очередь.');
  } else if (accent === 'title') {
    parts.push('Вы получите заголовок, по которому вас находят в поиске.');
  }

  parts.push(toneOffer(tone, nicheOfferText(input.nichePreset)));
  parts.push(cw.fear);
  parts.push(cw.relief);

  return parts.join(' ');
}

function buildAvitoVariants(input: ClientSearchInput): { variants: string[]; warnings: string[] } {
  const warnings: string[] = [];

  const accents: Array<'problems' | 'price' | 'photo' | 'title'> = [
    'problems',
    'price',
    'photo',
  ];

  const limit = getClientMessageLimits().avito;
  const question = copyBits().question;
  const variants: string[] = accents.map((accent) => {
    const body = buildAvitoVariant(input, input.tone, accent);
    const text = fitWithEndQuestion(body, limit, question);
    if (text !== `${body} ${question}` && text !== body) {
      if (!warnings.includes(`Авито ограничивает длину сообщения ${limit} знаками. Текст адаптирован.`)) {
        warnings.push(`Авито ограничивает длину сообщения ${limit} знаками. Текст адаптирован.`);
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
  const problems = pickProblems(resolvedProblems(input), 3);
  const problemsText = formatProblems(problems);

  const cw = copyBits();
  const greeting = input.clientName?.trim()
    ? `${cw.entry.replace(/\.$/, '')}, ${input.clientName.trim()}.`
    : cw.entry;

  let whyYou: string;
  if (accent === 'problems' && problemsText) {
    whyYou = `Вы получите разбор объявления (${input.category}): ${problemsText}.`;
  } else if (accent === 'price') {
    whyYou = `Вы получите понятную аргументацию цены — так объявление вызывает больше доверия.`;
  } else if (accent === 'photo') {
    whyYou = `Вы получите фото, которое выделяется среди конкурентов.`;
  } else {
    whyYou = cw.benefits;
  }
  whyYou = toneOpen(tone, whyYou);

  const offer = toneOffer(tone, nicheOfferText(input.nichePreset) || 'Могу помочь с оформлением и продвижением.');
  const caseLine = input.cases?.trim() ? `${safeTrim(input.cases)}.` : cw.story;
  const whoIAm = input.myName
    ? `Меня зовут ${input.myName}, специализация — ${input.niche || 'продвижение на Авито'}.`
    : '';

  const parts = [greeting];
  if (whoIAm) parts.push(whoIAm);
  parts.push(caseLine, whyYou, offer, cw.fear, cw.relief, cw.question);

  return parts.join('\n\n');
}

function buildMessengerVariants(input: ClientSearchInput): {
  variants: string[];
  warnings: string[];
} {
  const warnings: string[] = [];

  const accents: Array<'problems' | 'price' | 'photo'> = ['problems', 'price', 'photo'];

  const limit = getClientMessageLimits().messenger;
  const question = copyBits().question;
  const variants: string[] = accents.map((accent) => {
    let text = fitWithEndQuestion(buildMessengerVariant(input, input.tone, accent), limit, question);
    if (text.length > limit) {
      text = truncate(text, limit).text;
      if (!warnings.includes(`Сообщение превышает ${limit} знаков. Текст адаптирован.`)) {
        warnings.push(`Сообщение превышает ${limit} знаков. Текст адаптирован.`);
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
  const problems = pickProblems(resolvedProblems(input), 3);
  const problemsText = formatProblems(problems);

  const cw = copyBits();
  const lines: string[] = [];

  lines.push('=== СКРИПТ ЗВОНКА ===');
  lines.push('');
  lines.push(`— ${cw.entry}`);
  lines.push(`— Меня зовут ${input.myName || 'авитолог'}, опыт ${input.experience || 0} лет, специализация — ${input.niche || 'продвижение на Авито'}.`);
  lines.push('');
  lines.push(`— ${cw.story}`);
  lines.push('');

  let reason: string;
  if (accent === 'problems' && problemsText) {
    reason = `Вы получите разбор: ${problemsText}.`;
  } else if (accent === 'price') {
    reason = 'Вы получите понятную аргументацию цены — покупателю проще решиться.';
  } else if (accent === 'photo') {
    reason = 'Вы получите фото, которое выделяется среди конкурентов.';
  } else {
    reason = cw.benefits;
  }
  lines.push(`— ${toneOpen(tone, reason)}`);
  lines.push('');
  lines.push(
    `— ${toneOffer(
      tone,
      nicheOfferText(input.nichePreset) || 'Могу сделать бесплатный аудит и показать, как поднять просмотры.'
    )}`
  );
  lines.push('');
  lines.push(`— ${cw.fear}`);
  lines.push('');
  lines.push(`— ${cw.relief}`);
  lines.push('');
  lines.push('ВОПРОСЫ:');
  lines.push('— Скажите, вы давно продаёте?');
  lines.push('— Какой бюджет на продвижение?');
  lines.push('— Что для вас важнее — просмотры или звонки?');
  lines.push('— Пробовали уже продвигать объявление?');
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
  lines.push(`— ${cw.question}`);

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