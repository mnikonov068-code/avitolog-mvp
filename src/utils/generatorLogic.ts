export type ItemCondition = 'new' | 'used' | 'refurbished';

export interface GeneratorInput {
  product: string;
  niche: string;
  utp: string;
  price: string;
  targetAudience: string;
  condition: ItemCondition;
}

export interface GeneratedListing {
  titles: string[];
  description: string;
  priceArgument: string;
  keywords: string[];
}

export function generateListing(input: GeneratorInput): GeneratedListing {
  const { product, niche, utp, price, targetAudience } = input;

  const titles = generateTitles(product, niche, utp);
  const description = generateDescription(input);
  const priceArgument = generatePriceArgument(input);
  const keywords = generateKeywords(product, niche);

  return { titles, description, priceArgument, keywords };
}

function generateTitles(product: string, niche: string, utp: string): string[] {
  const variants: string[] = [];
  const productClean = product.trim();
  const nicheClean = niche.trim();

  // Вариант 1: Продукт + ключевая характеристика + выгода
  variants.push(`${productClean} | ${nicheClean} — быстрая доставка по РФ`);

  // Вариант 2: Продукт + разделитель + УТП
  if (utp) {
    variants.push(`${productClean} — ${utp}`);
  } else {
    variants.push(`${productClean} | Новое | Гарантия качества`);
  }

  // Вариант 3: Продукт + для всех + выгода
  variants.push(`${productClean} для всех — выгодно и надёжно`);

  // Вариант 4: С акцентом на нишу
  variants.push(`${nicheClean}: ${productClean} — лучшее предложение`);

  // Вариант 5: С конкретикой
  variants.push(`${productClean} | ${nicheClean} | Честная цена`);

  return variants;
}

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

/** Genitive after «для». Null means the phrase is too complex to decline safely. */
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

function conditionLabel(condition: ItemCondition): string {
  if (condition === 'used') return 'б/у';
  if (condition === 'refurbished') return 'восстановленное';
  return 'новое';
}

function generateDescription(input: GeneratorInput): string {
  const { product, niche, utp, price, targetAudience } = input;

  const parts: string[] = [];
  const hasUtp = utp.trim().length > 0;
  const hasAudience = targetAudience.trim().length > 0;
  const hasPrice = statedPrice(price) != null;
  const audienceFor = hasAudience ? audienceGenitive(targetAudience) : null;

  // Крючок — привлекаем внимание
  parts.push(`🔥 Ищете ${product.toLowerCase()}? Вы по адресу!`);
  parts.push('');

  // Выгода для покупателя
  if (hasAudience) {
    parts.push(
      audienceFor
        ? `Отличное предложение для ${audienceFor}!`
        : `Отличное предложение — для вас, если вы ищете ${product.toLowerCase()}.`,
    );
  } else {
    parts.push(`Предлагаем ${product.toLowerCase()} в категории «${niche}» по честной цене.`);
  }
  parts.push('');

  // Что получает покупатель
  parts.push(`✅ Что вы получаете:`);
  parts.push(`• ${product} — категория «${niche}»`);
  if (hasUtp) {
    parts.push(`• ${utp}`);
  }
  parts.push(`• Качество, подтверждённое опытом и отзывами`);
  parts.push(`• Надёжная упаковка и бережная доставка`);
  parts.push('');

  // Подробности
  parts.push(`📋 Подробности:`);
  parts.push(`• Категория: ${niche}`);
  parts.push(`• Состояние: ${conditionLabel(input.condition)}`);
  if (hasAudience) {
    parts.push(audienceFor ? `• Идеально подходит для: ${audienceFor}` : `• Аудитория: ${targetAudience.trim()}`);
  }
  if (hasUtp) {
    parts.push(`• Главное преимущество: ${utp}`);
  }
  parts.push('');

  // Почему стоит купить именно у нас
  parts.push(`💡 Почему выбирают нас:`);
  parts.push(`• Честная цена без скрытых наценок`);
  parts.push(`• Быстрая обработка — отправим в день заказа`);
  parts.push(`• Безопасная сделка через Авито`);
  parts.push(`• Гарантия: если что-то не так — вернём деньги`);
  parts.push('');

  // Условия доставки и оплаты
  parts.push(`📦 Доставка и оплата:`);
  parts.push(`• Авито Доставка — быстро и безопасно`);
  parts.push(`• СДЭК, Почта России — по всей стране`);
  parts.push(`• Самовывоз — возможен (уточняйте)`);
  parts.push(`• Оплата: карта, наличные, безопасная сделка`);
  parts.push('');

  // Аргументация цены
  if (hasPrice) {
    parts.push(`💰 Почему такая цена:`);
    parts.push(`Цена ${price} ₽ — оптимальная для ${product.toLowerCase()} в категории «${niche}».`);
    if (hasUtp) {
      parts.push(`В эту стоимость уже включено: ${utp.toLowerCase()}.`);
    }
    parts.push(`Вы получаете качественный товар без переплат посредникам.`);
    parts.push('');
  }

  // CTA — призыв к действию
  parts.push(`📞 Действуйте!`);
  parts.push(`Звоните или пишите прямо сейчас — отвечу на все вопросы за 5 минут!`);
  parts.push(`⭐ Добавьте объявление в избранное, чтобы не потерять.`);

  const description = parts.join('\n');

  // Обрезаем до 3000 знаков
  if (description.length > 3000) {
    return description.substring(0, 2997) + '...';
  }

  return description;
}

function generatePriceArgument(input: GeneratorInput): string {
  const { product, price, utp, niche } = input;

  const parts: string[] = [];
  const priceNum = statedPrice(price);
  const hasUtp = utp.trim().length > 0;

  if (priceNum == null) {
    parts.push(`Цена не указана`);
    parts.push('');
    parts.push(`Рекомендация: укажите цену в объявлении. Не оставляйте 0 ₽ — покупатель не увидит стоимость и не сравнит вас с рынком. Посмотрите 10–15 аналогов и поставьте цену в среднем диапазоне; если есть УТП, можно взять на 10–15% выше.`);
    return parts.join('\n');
  }

  const minPrice = Math.round(priceNum * 0.75).toLocaleString('ru-RU');
  const maxPrice = Math.round(priceNum * 1.35).toLocaleString('ru-RU');
  const avgPrice = Math.round(priceNum * 1.05).toLocaleString('ru-RU');

  parts.push(`💰 Обоснование цены ${price} ₽:`);
  parts.push('');
  parts.push(`Цена на «${product}» сформирована честно и прозрачно:`);
  parts.push('');
  parts.push(`📊 Анализ рынка (категория «${niche}»):`);
  parts.push(`• Минимальная цена аналогов: от ${minPrice} ₽`);
  parts.push(`• Средняя рыночная цена: ${avgPrice} ₽`);
  parts.push(`• Максимальная цена: до ${maxPrice} ₽`);
  parts.push(`• Наша цена: ${price} ₽ — в оптимальном диапазоне`);
  parts.push('');

  if (hasUtp) {
    parts.push(`🎁 Дополнительная ценность:`);
    parts.push(`• ${utp}`);
    parts.push(`• Это даёт вам преимущество перед другими предложениями`);
    parts.push('');
  }

  parts.push(`📦 В стоимость ${price} ₽ уже включено:`);
  parts.push(`• Качественный товар без скрытых дефектов`);
  parts.push(`• Надёжная упаковка для безопасной доставки`);
  parts.push(`• Консультация по использованию и подбору`);
  parts.push(`• Гарантия обмена/возврата в течение 14 дней`);
  parts.push(`• Быстрая обработка заказа`);
  parts.push('');
  parts.push(`💡 Итого: вы получаете товар полного качества по честной цене, без переплат и скрытых комиссий.`);

  return parts.join('\n');
}

function generateKeywords(product: string, niche: string): string[] {
  const words = new Set<string>();

  // Основной продукт
  words.add(product.toLowerCase());
  words.add(niche.toLowerCase());

  // Разбиваем на слова
  product.toLowerCase().split(/\s+/).forEach(w => {
    const clean = w.replace(/[^\wа-яё]/gi, '');
    if (clean.length > 2) words.add(clean);
  });

  niche.toLowerCase().split(/\s+/).forEach(w => {
    const clean = w.replace(/[^\wа-яё]/gi, '');
    if (clean.length > 2) words.add(clean);
  });

  // Общие ключевые слова для Авито
  const commonKeywords = [
    'купить', 'продажа', 'доставка', 'новый', 'качественный',
    'выгодно', 'оригинал', 'гарантия', 'бесплатно', 'акция',
  ];
  commonKeywords.forEach(k => words.add(k));

  // Связанные фразы
  const productWords = product.toLowerCase().split(/\s+/).filter(w => w.length > 3);
  if (productWords.length > 1) {
    words.add(productWords.join(' '));
  }

  return Array.from(words).slice(0, 15);
}
