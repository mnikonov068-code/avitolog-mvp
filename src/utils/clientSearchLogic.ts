// src/utils/clientSearchLogic.ts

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
}

export interface ClientSearchResult {
  text: string;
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

function buildAvitoMessage(input: ClientSearchInput): { text: string; warnings: string[] } {
  const warnings: string[] = [];
  const problems = pickProblems(input.problems, 3);
  const problemsText = formatProblems(problems);

  const parts: string[] = [];

  parts.push(
    `Заметил, что ваше объявление (${input.category}) теряется среди конкурентов?`
  );
  parts.push('Товар хороший, но оформление не дотягивает.');
  if (problemsText) {
    parts.push(`Что не так: ${problemsText}.`);
  }
  parts.push('Могу показать, как поднять просмотры в 2–3 раза — бесплатный аудит.');
  parts.push('Ответьте "да" — пришлю разбор.');

  let text = parts.join(' ');

  if (text.length > 500) {
    text = truncate(text, 500).text;
    warnings.push('Авито ограничивает длину сообщения 500 знаками. Текст адаптирован.');
  }

  return { text, warnings };
}

function buildMessengerMessage(input: ClientSearchInput): { text: string; warnings: string[] } {
  const warnings: string[] = [];
  const problems = pickProblems(input.problems, 3);
  const problemsText = formatProblems(problems);

  const greeting = input.clientName?.trim()
    ? `Здравствуйте, ${input.clientName.trim()}!`
    : 'Здравствуйте!';

  const whoIAm = `Меня зовут ${input.myName || 'авитолог'}, я авитолог с опытом ${
    input.experience || 0
  } лет, специализация — ${input.niche || 'продвижение на Авито'}.`;

  const whyYou = problemsText
    ? `Увидел ваше объявление (${input.category}) — ${problemsText}.`
    : `Увидел ваше объявление (${input.category}) — есть что улучшить.`;

  const offer = 'Могу помочь с оформлением и продвижением.';

  const caseLine = input.cases?.trim() ? `${safeTrim(input.cases)}.` : '';

  const cta = 'Если интересно — напишите, пришлю бесплатный разбор.';

  const parts = [greeting, whoIAm, whyYou, offer];
  if (caseLine) parts.push(caseLine);
  parts.push(cta);

  let text = parts.join('\n\n');

  if (text.length > 1000) {
    text = truncate(text, 1000).text;
    warnings.push('Сообщение превышает 1000 знаков. Текст адаптирован.');
  }

  return { text, warnings };
}

function buildCallScript(input: ClientSearchInput): { text: string; warnings: string[] } {
  const warnings: string[] = [];
  const problems = pickProblems(input.problems, 3);
  const problemsText = formatProblems(problems);

  const lines: string[] = [];

  lines.push('=== СКРИПТ ЗВОНКА ===');
  lines.push('');
  lines.push(
    `— Здравствуйте! Меня зовут ${input.myName || 'авитолог'}, я авитолог.`
  );
  lines.push('');
  lines.push(
    problemsText
      ? `— Увидел ваше объявление (${input.category}) — заметил, что ${problemsText}.`
      : `— Увидел ваше объявление (${input.category}) — заметил, что есть что улучшить.`
  );
  lines.push('');
  lines.push('ВОПРОСЫ:');
  lines.push('— Скажите, вы давно продаёте?');
  lines.push('— Какой бюджет на продвижение?');
  lines.push('— Что для вас важнее — просмотры или звонки?');
  lines.push('— Пробовали уже продвигать объявление?');
  lines.push('');
  lines.push(
    '— Могу сделать бесплатный аудит и показать, как поднять просмотры.'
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

  const text = lines.join('\n');

  return { text, warnings };
}

export function generateClientMessage(input: ClientSearchInput): ClientSearchResult {
  switch (input.channel) {
    case 'avito':
      return buildAvitoMessage(input);
    case 'messenger':
      return buildMessengerMessage(input);
    case 'call':
      return buildCallScript(input);
    default:
      return { text: '', warnings: ['Неизвестный канал связи.'] };
  }
}