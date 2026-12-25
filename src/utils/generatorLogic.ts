import {
  fillRuleTemplate,
  getBannedPhrases,
  getHypnoticTemplates,
  getKeywordExtras,
  getPriceEstimate,
  getTemplates,
  getTitleTemplates,
  getToneRules,
} from './knowledgeRules';

export type ItemCondition = 'new' | 'used' | 'refurbished';
export type Tone = 'friendly' | 'expert' | 'urgent' | 'hypnotic';

export interface GeneratorInput {
  product: string;
  niche: string;
  utp: string;
  price: string;
  targetAudience: string;
  condition?: ItemCondition;
  tone?: Tone;
}

export interface GeneratedListing {
  titles: string[];
  descriptions: string[];
  priceArgument: string;
  keywords: string[];
}

export function generateListing(input: GeneratorInput): GeneratedListing {
  const titles = generateTitles(input);
  const descriptions = generateDescriptions(input);
  const priceArgument = generatePriceArgument(input);
  const keywords = generateKeywords(input.product, input.niche);

  return { titles, descriptions, priceArgument, keywords };
}

function sanitizeTitle(title: string, product: string): string {
  const trimmed = title.trim();
  const lower = trimmed.toLowerCase();
  for (const banned of getBannedPhrases()) {
    if (lower.startsWith(banned.toLowerCase())) {
      return `${product} — ${trimmed.replace(new RegExp(`^${banned}\\s*`, 'i'), '').trim()}`.trim();
    }
  }
  return trimmed;
}

function sanitizeDescription(text: string): string {
  return text
    .replace(/Количество ограничено\.?/gi, '')
    .replace(/[^\S\n]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function generateTitles(input: GeneratorInput): string[] {
  const p = input.product.trim();
  const n = input.niche.trim();
  const utp = input.utp.trim();
  const cond = conditionLabel(input.condition);
  const variants = [
    `${p} | ${n}`,
    utp ? `${p} — ${utp}` : `${p} | ${cond}`,
    `${p} | ${n} | ${utp || cond}`,
    utp ? `${n}: ${p} — ${utp}` : `${p} | ${n} | ${cond}`,
    `${p} | ${cond} | ${n}`,
  ];
  return variants
    .map((title) => sanitizeTitle(title, p).slice(0, 60).trim())
    .filter((title, index, arr) => title && arr.indexOf(title) === index);
}

/* ---------- Падежи для ЦА ----------
   Склонение остаётся в коде: это морфология, а не правило базы знаний. */

const AUDIENCE_NOUNS: Record<string, string> = {
  люди: 'людей',
  человек: 'человека',
  покупатели: 'покупателей',
  покупатель: 'покупателя',
  клиенты: 'клиентов',
  клиент: 'клиента',
  семьи: 'семей',
  семья: 'семьи',
  родители: 'родителей',
  родитель: 'родителя',
  женщины: 'женщин',
  женщина: 'женщины',
  мужчины: 'мужчин',
  мужчина: 'мужчины',
  студенты: 'студентов',
  студент: 'студента',
  девушки: 'девушек',
  девушка: 'девушки',
  парни: 'парней',
  парень: 'парня',
  специалисты: 'специалистов',
  специалист: 'специалиста',
  мастера: 'мастеров',
  мастер: 'мастера',
  владельцы: 'владельцев',
  владелец: 'владельца',
  водители: 'водителей',
  водитель: 'водителя',
  пользователи: 'пользователей',
  пользователь: 'пользователя',
  любители: 'любителей',
  любитель: 'любителя',
  профессионалы: 'профессионалов',
  профессионал: 'профессионала',
  новички: 'новичков',
  новичок: 'новичка',
  геймеры: 'геймеров',
  геймер: 'геймера',
};

function declineAudienceWord(word: string): string | null {
  const lower = word.toLowerCase();
  if (/щие$/i.test(lower)) return lower.replace(/щие$/i, 'щих');
  if (/щий$/i.test(lower)) return lower.replace(/щий$/i, 'щего');
  if (/щая$/i.test(lower)) return lower.replace(/щая$/i, 'щей');
  if (/щее$/i.test(lower)) return lower.replace(/щее$/i, 'щего');
  if (/ые$/i.test(lower)) return lower.replace(/ые$/i, 'ых');
  if (/ие$/i.test(lower)) return lower.replace(/ие$/i, 'их');
  if (/ая$/i.test(lower)) return lower.replace(/ая$/i, 'ой');
  if (/яя$/i.test(lower)) return lower.replace(/яя$/i, 'ей');
  if (/ый$/i.test(lower)) return lower.replace(/ый$/i, 'ого');
  if (/ий$/i.test(lower)) return lower.replace(/ий$/i, 'его');
  if (/ое$/i.test(lower)) return lower.replace(/ое$/i, 'ого');
  return null;
}

function isParticiple(word: string): boolean {
  return /щ(?:ие|ий|ая|ее)$/i.test(word);
}

function audienceGenitive(raw: string): string | null {
  const text = raw.trim().replace(/\s+/g, ' ').replace(/[.!?,;:]+$/g, '');
  if (!text) return null;
  const clauses = text.split(',').map((part) => part.trim()).filter(Boolean);
  const declined: string[] = [];

  for (let i = 0; i < clauses.length; i++) {
    const words = clauses[i].split(/\s+/);
    if (i === 0) {
      const nounIndex = words.findIndex((word) => AUDIENCE_NOUNS[word.toLowerCase()]);
      if (nounIndex === -1) return null;
      const out: string[] = [];
      for (let w = 0; w < nounIndex; w++) {
        const modifier = declineAudienceWord(words[w]);
        if (!modifier) return null;
        out.push(modifier);
      }
      out.push(AUDIENCE_NOUNS[words[nounIndex].toLowerCase()]);
      const rest = words.slice(nounIndex + 1);
      if (rest.length > 0) {
        if (!isParticiple(rest[0])) return null;
        const participle = declineAudienceWord(rest[0]);
        if (!participle) return null;
        out.push(participle, ...rest.slice(1));
      }
      declined.push(out.join(' '));
      continue;
    }
    if (!isParticiple(words[0] ?? '')) return null;
    const participle = declineAudienceWord(words[0]);
    if (!participle) return null;
    declined.push([participle, ...words.slice(1)].join(' '));
  }
  return declined.join(', ');
}

function statedPrice(price: string): number | null {
  const digits = price.replace(/[^\d]/g, '');
  if (!digits) return null;
  const value = Number(digits);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value;
}

function conditionLabel(condition?: ItemCondition): string {
  if (condition === 'used') return 'б/у';
  if (condition === 'refurbished') return 'восстановленное';
  return 'новое';
}

function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? '');
}

function fromTemplate(id: string, vars: Record<string, string>, fallback: string): string {
  const block = getTemplates().find((item) => item.id === id);
  if (!block?.content) return fallback;
  return fillTemplate(block.content, vars);
}

function toneQuestion(tone: Tone, product: string): string {
  const rules = getToneRules().generator;
  const rule = rules[tone] ?? rules.friendly;
  const template = rule?.question || fromTemplate('questions', {}, 'Ищете {product}?');
  return fillTemplate(template, { product: product.toLowerCase() });
}

function toneCta(tone: Tone): string {
  const rules = getToneRules().generator;
  const rule = rules[tone] ?? rules.friendly;
  return rule?.cta || fromTemplate('cta', {}, 'Звоните или пишите прямо сейчас — отвечу на все вопросы!');
}

function toneOffer(tone: Tone, product: string): string {
  const rules = getToneRules().generator;
  const rule = rules[tone] ?? rules.friendly;
  const template = rule?.offer || '{product}';
  return fillTemplate(template, { product });
}

function buildDescriptionBenefits(input: GeneratorInput, tone: Tone): string {
  const { product, niche, utp, price, targetAudience, condition } = input;
  const p = product.trim();
  const n = niche.trim();
  const hasUtp = utp.trim().length > 0;
  const hasAudience = targetAudience.trim().length > 0;
  const hasPrice = statedPrice(price) != null;
  const audienceFor = hasAudience ? audienceGenitive(targetAudience) : null;
  const cond = conditionLabel(condition);

  const parts: string[] = [];

  parts.push(toneQuestion(tone, p));
  if (hasAudience) {
    parts.push(
      audienceFor
        ? `Отличное предложение для ${audienceFor}!`
        : `Отличное предложение — для вас, если вы ищете ${p.toLowerCase()}.`
    );
  } else {
    parts.push(`Предлагаем ${p.toLowerCase()} в категории «${n}» по честной цене.`);
  }
  parts.push('');
  parts.push(toneCta(tone));
  parts.push('');
  parts.push(`✅ Что вы получаете:`);
  parts.push(`• ${fromTemplate('offer', { product: p, niche: n }, `${p} — категория «${n}»`)}`);
  if (hasUtp) parts.push(`• ${fromTemplate('benefits', { utp }, utp)}`);
  parts.push(`• Состояние: ${cond}`);
  parts.push(`• Надёжная упаковка и бережная доставка`);
  parts.push('');
  parts.push(`💡 Почему выбирают нас:`);
  parts.push(`• Честная цена без скрытых наценок`);
  parts.push(`• Быстрая обработка — отправим в день заказа`);
  parts.push(`• Безопасная сделка через Авито`);
  parts.push(`• Гарантия: если что-то не так — вернём деньги`);
  if (hasAudience) {
    parts.push(audienceFor ? `• Идеально подходит для: ${audienceFor}` : `• Аудитория: ${targetAudience.trim()}`);
  }
  parts.push('');
  if (hasPrice) {
    const min = estimateMin(price);
    const max = estimateMax(price);
    parts.push(`💰 Почему такая цена:`);
    parts.push(fromTemplate('price', { price, reason: hasUtp ? utp.toLowerCase() : 'качественный товар без скрытых дефектов' }, `Цена ${price} ₽, потому что вы получаете: ${hasUtp ? utp.toLowerCase() : 'качественный товар без скрытых дефектов'}.`));
    parts.push(`Аналогичные предложения стоят в диапазоне от ${min} до ${max} ₽.`);
    parts.push('');
  } else {
    parts.push(`💰 Цена не указана.`);
    parts.push(`Укажите цену — объявления с ценой получают больше просмотров.`);
    parts.push('');
  }
  parts.push(`🎁 Бонус:`);
  parts.push(`• ${fromTemplate('bonus', {}, 'Добавьте объявление в избранное, чтобы не потерять.')}`);
  parts.push(`• Быстрая консультация по использованию — бесплатно.`);
  parts.push('');
  parts.push(toneCta(tone));

  return parts.join('\n');
}

function buildDescriptionPrice(input: GeneratorInput, tone: Tone): string {
  const { product, niche, utp, price, targetAudience, condition } = input;
  const p = product.trim();
  const n = niche.trim();
  const hasUtp = utp.trim().length > 0;
  const hasAudience = targetAudience.trim().length > 0;
  const hasPrice = statedPrice(price) != null;
  const audienceFor = hasAudience ? audienceGenitive(targetAudience) : null;
  const cond = conditionLabel(condition);

  const parts: string[] = [];
  parts.push(toneQuestion(tone, p));
  if (hasAudience) {
    parts.push(audienceFor ? `Отличное предложение для ${audienceFor}!` : `Отличное предложение — для вас, если вы ищете ${p.toLowerCase()}.`);
  }
  parts.push('');
  if (hasPrice) {
    const min = estimateMin(price);
    const max = estimateMax(price);
    parts.push(`💰 Почему такая цена:`);
    parts.push(fromTemplate('price', { price, reason: hasUtp ? utp.toLowerCase() : 'качественный товар без скрытых дефектов' }, `Цена ${price} ₽, потому что вы получаете: ${hasUtp ? utp.toLowerCase() : 'качественный товар без скрытых дефектов'}.`));
    parts.push(`Аналогичные предложения стоят от ${min} до ${max} ₽ — у нас вы получаете больше.`);
    parts.push('');
  } else {
    parts.push(`💰 Цена не указана.`);
    parts.push(`Укажите цену — объявления с ценой получают больше просмотров.`);
    parts.push('');
  }
  parts.push(toneOffer(tone, p));
  parts.push('');
  parts.push(`✅ Что вы получаете:`);
  parts.push(`• ${fromTemplate('offer', { product: p, niche: n }, `${p} — категория «${n}»`)}`);
  if (hasUtp) parts.push(`• ${fromTemplate('benefits', { utp }, utp)}`);
  parts.push(`• Состояние: ${cond}`);
  parts.push('');
  parts.push(`💡 Почему выбирают нас:`);
  parts.push(`• Честная цена без скрытых наценок`);
  parts.push(`• Безопасная сделка через Авито`);
  parts.push(`• Гарантия: если что-то не так — вернём деньги`);
  parts.push('');
  parts.push(`🎁 Бонус:`);
  parts.push(`• Быстрая консультация по использованию — бесплатно.`);
  parts.push('');
  parts.push(toneCta(tone));

  return parts.join('\n');
}

function buildDescriptionUrgency(input: GeneratorInput, tone: Tone): string {
  const { product, niche, utp, price, targetAudience, condition } = input;
  const p = product.trim();
  const n = niche.trim();
  const hasUtp = utp.trim().length > 0;
  const hasAudience = targetAudience.trim().length > 0;
  const hasPrice = statedPrice(price) != null;
  const audienceFor = hasAudience ? audienceGenitive(targetAudience) : null;
  const cond = conditionLabel(condition);

  const parts: string[] = [];

  if (tone === 'urgent') {
    parts.push(`⚡ Успейте — ${p.toLowerCase()} пока есть время.`);
    parts.push('');
    parts.push(`📞 Звоните прямо сейчас или пишите — отвечу быстро.`);
    parts.push('');
    parts.push(`✅ Что вы получаете:`);
    parts.push(`• ${fromTemplate('offer', { product: p, niche: n }, `${p} — категория «${n}»`)}`);
    if (hasUtp) parts.push(`• ${fromTemplate('benefits', { utp }, utp)}`);
    parts.push(`• Состояние: ${cond}`);
    parts.push('');
    if (hasPrice) {
      parts.push(`💰 Цена ${price} ₽ — фиксированная, пока предложение актуально.`);
      parts.push('');
    }
    parts.push(`🎁 Бонус:`);
    parts.push(`• Быстрая консультация по использованию — бесплатно.`);
    parts.push('');
    parts.push(`📞 Успейте — звоните прямо сейчас или пишите.`);
    return parts.join('\n');
  }

  // Для friendly/expert — акцент на бонусах и гарантиях
  parts.push(toneQuestion(tone, p));
  if (hasAudience) {
    parts.push(audienceFor ? `Отличное предложение для ${audienceFor}!` : `Отличное предложение — для вас, если вы ищете ${p.toLowerCase()}.`);
  }
  parts.push('');
  parts.push(toneOffer(tone, p));
  parts.push('');
  parts.push(`✅ Что вы получаете:`);
  parts.push(`• ${fromTemplate('offer', { product: p, niche: n }, `${p} — категория «${n}»`)}`);
  if (hasUtp) parts.push(`• ${fromTemplate('benefits', { utp }, utp)}`);
  parts.push(`• Состояние: ${cond}`);
  parts.push('');
  if (hasPrice) {
    parts.push(`💰 Цена ${price} ₽ — всё включено.`);
    parts.push('');
  }
  parts.push(`🎁 Бонус:`);
  parts.push(`• ${fromTemplate('bonus', {}, 'Добавьте объявление в избранное, чтобы не потерять.')}`);
  parts.push(`• Быстрая консультация по использованию — бесплатно.`);
  parts.push('');
  parts.push(`🛡 Гарантия: отвечаем на вопросы до и после покупки.`);
  parts.push('');
  parts.push(toneCta(tone));

  return parts.join('\n');
}

function buildStructuredDescription(input: GeneratorInput, accent: 'benefits' | 'price' | 'bonus'): string {
  const tone: Tone = input.tone ?? 'friendly';
  const p = input.product.trim();
  const n = input.niche.trim();
  const utp = input.utp.trim();
  const cond = conditionLabel(input.condition);
  const price = input.price.trim();
  const parts: string[] = [];

  parts.push(toneQuestion(tone, p));
  parts.push(toneCta(tone));
  parts.push('');
  parts.push(fromTemplate('offer', { product: p, niche: n }, `${p} — категория «${n}»`));
  parts.push(`Состояние: ${cond}.`);
  parts.push('');
  parts.push('Что вы получите:');
  parts.push(`• ${p} в категории «${n}»`);
  if (utp) parts.push(`• ${fromTemplate('benefits', { utp }, utp)}`);
  if (input.targetAudience.trim()) parts.push(`• Подойдёт: ${input.targetAudience.trim()}`);
  parts.push('• Понятные условия сделки через Авито');
  parts.push('');
  if (statedPrice(price) != null) {
    const reason = utp || `${cond} состояние и комплектация, которые указаны в объявлении`;
    parts.push(fromTemplate('price', { price, reason }, `Цена ${price} ₽, потому что вы получаете: ${reason}.`));
    if (accent === 'price') parts.push('Сверьте эту цену с медианой конкурентов: если она выше рынка, причина должна быть видна в этом абзаце.');
  } else {
    parts.push('Цена не указана. Поставьте конкретную сумму — без неё объявление хуже сравнивают с рынком.');
  }
  parts.push('');
  parts.push(`Бонус: ${fromTemplate('bonus', {}, 'Добавьте объявление в избранное, чтобы не потерять.')}`);
  if (accent === 'bonus' && utp) parts.push(`Дополнительно: ${utp}.`);
  parts.push('');
  parts.push(tone === 'hypnotic' ? getHypnoticTemplates().question : 'Напишите — пришлю детали и дополнительные фото?');
  return parts.join('\n');
}

function generateDescriptions(input: GeneratorInput): string[] {
  const tone: Tone = input.tone ?? 'friendly';
  if (tone === 'hypnotic') {
    return [
      buildDescriptionHypnotic(input, 'benefits'),
      buildDescriptionHypnotic(input, 'price'),
      buildDescriptionHypnotic(input, 'story'),
    ].map(sanitizeDescription);
  }
  return [
    buildStructuredDescription(input, 'benefits'),
    buildStructuredDescription(input, 'price'),
    buildStructuredDescription(input, 'bonus'),
  ].map(sanitizeDescription);
}

/* ---------- Гипнотическое письмо: вход → история → выгоды → страх потери → снятие нагрузки → вопрос ---------- */

function buildDescriptionHypnotic(
  input: GeneratorInput,
  accent: 'benefits' | 'price' | 'story',
): string {
  const { product, niche, utp, price, targetAudience, condition } = input;
  const p = product.trim();
  const n = niche.trim();
  const hasUtp = utp.trim().length > 0;
  const hasAudience = targetAudience.trim().length > 0;
  const hasPrice = statedPrice(price) != null;
  const audienceFor = hasAudience ? audienceGenitive(targetAudience) : null;
  const cond = conditionLabel(condition);
  const tpl = getHypnoticTemplates();
  const vars = { product: p, niche: n, utp: utp.trim(), price };

  const parts: string[] = [];
  parts.push(fillRuleTemplate(tpl.entry, vars));
  parts.push('');
  parts.push(fillRuleTemplate(tpl.story, vars));
  parts.push('');
  parts.push(`✅ ${tpl.benefitsHeader}`);
  parts.push(`• ${fromTemplate('offer', { product: p, niche: n }, `${p} — категория «${n}»`)}`);
  if (hasUtp) parts.push(`• ${fromTemplate('benefits', { utp }, utp)}`);
  parts.push(`• Состояние: ${cond}`);
  if (audienceFor) parts.push(`• Идеально подходит для: ${audienceFor}`);
  if (accent === 'price' && hasPrice) {
    parts.push(`• ${fromTemplate('price', { price, reason: hasUtp ? utp.toLowerCase() : 'качественный товар без скрытых дефектов' }, `Цена ${price} ₽`)}`);
  }
  if (accent === 'story' && hasUtp) {
    parts.push(`• ${utp.trim()}`);
  }
  parts.push('');
  parts.push(fillRuleTemplate(tpl.fear, vars));
  parts.push('');
  parts.push(tpl.relief);
  parts.push('');
  parts.push(fillRuleTemplate(tpl.question, vars));

  return parts.join('\n');
}

function generatePriceArgument(input: GeneratorInput): string {
  const { product, price, utp, niche } = input;
  const p = product.trim();
  const n = niche.trim();
  const priceNum = statedPrice(price);
  const hasUtp = utp.trim().length > 0;

  if (priceNum == null) {
    return [
      `Цена не указана`,
      ``,
      `Рекомендация: укажите цену в объявлении. Не оставляйте 0 ₽ — покупатель не увидит стоимость и не сравнит вас с рынком. Посмотрите 10–15 аналогов и поставьте цену в среднем диапазоне; если есть УТП, можно взять на 10–15% выше.`,
    ].join('\n');
  }

  const min = estimateMin(price);
  const max = estimateMax(price);

  return [
    `💰 Обоснование цены ${price} ₽:`,
    ``,
    fromTemplate(
      'price',
      { price, reason: hasUtp ? utp.toLowerCase() : 'качественный товар без скрытых дефектов' },
      `Цена ${price} ₽, потому что вы получаете: ${hasUtp ? utp.toLowerCase() : 'качественный товар без скрытых дефектов'}.`,
    ),
    `Рыночный коридор здесь не выдумывается: сравните цену с медианой конкурентов во вкладке аудита.`,
    ``,
    `📦 В стоимость ${price} ₽ уже включено:`,
    `• Качественный товар без скрытых дефектов`,
    `• Надёжная упаковка для безопасной доставки`,
    `• Консультация по использованию`,
    `• Гарантия обмена/возврата в течение 14 дней`,
    ``,
    `💡 Итого: вы получаете товар полного качества по честной цене, без переплат и скрытых комиссий.`,
  ].join('\n');
}

function estimateMin(price: string): string {
  const num = parseFloat(price.replace(/[^\d]/g, ''));
  const { minFactor } = getPriceEstimate();
  return isNaN(num) ? '—' : Math.round(num * minFactor).toLocaleString('ru-RU');
}

function estimateMax(price: string): string {
  const num = parseFloat(price.replace(/[^\d]/g, ''));
  const { maxFactor } = getPriceEstimate();
  return isNaN(num) ? '—' : Math.round(num * maxFactor).toLocaleString('ru-RU');
}

function generateKeywords(product: string, niche: string): string[] {
  const words = new Set<string>();
  words.add(product.toLowerCase());
  words.add(niche.toLowerCase());

  product.toLowerCase().split(/\s+/).forEach(w => {
    const clean = w.replace(/[^\wа-яё]/gi, '');
    if (clean.length > 2) words.add(clean);
  });
  niche.toLowerCase().split(/\s+/).forEach(w => {
    const clean = w.replace(/[^\wа-яё]/gi, '');
    if (clean.length > 2) words.add(clean);
  });

  getKeywordExtras()
    .filter((word) => !['купить', 'продажа', 'бесплатно', 'акция'].includes(word))
    .forEach((word) => words.add(word));

  return Array.from(words).slice(0, 15);
}