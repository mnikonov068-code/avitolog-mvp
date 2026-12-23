export interface GeneratorInput {
  product: string;
  niche: string;
  utp: string;
  price: string;
  targetAudience: string;
  condition?: string; // "новое" | "б/у" | "восстановленное"
}

export interface GeneratedListing {
  titles: string[];
  description: string;
  priceArgument: string;
  keywords: string[];
}

export function generateListing(input: GeneratorInput): GeneratedListing {
  const titles = generateTitles(input);
  const description = generateDescription(input);
  const priceArgument = generatePriceArgument(input);
  const keywords = generateKeywords(input.product, input.niche);

  return { titles, description, priceArgument, keywords };
}

function generateTitles(input: GeneratorInput): string[] {
  const { product, niche, utp } = input;
  const p = product.trim();
  const n = niche.trim();

  const variants: string[] = [];

  // Вариант 1: продукт + ниша + выгода
  variants.push(`${p} | ${n} — быстрая доставка по РФ`);

  // Вариант 2: продукт + УТП (если есть)
  if (utp.trim()) {
    variants.push(`${p} — ${utp.trim()}`);
  } else {
    variants.push(`${p} | ${n} | Гарантия качества`);
  }

  // Вариант 3: продукт + для кого
  variants.push(`${p} для всех — выгодно и надёжно`);

  // Вариант 4: ниша + продукт
  variants.push(`${n}: ${p} — лучшее предложение`);

  // Вариант 5: продукт + ниша + честная цена
  variants.push(`${p} | ${n} | Честная цена`);

  // Убираем запрещённые начала (на всякий случай)
  return variants.map(v => v.replace(/^(Продам|Купить|Срочно|Дёшево)\s*/i, '').trim());
}

function generateDescription(input: GeneratorInput): string {
  const { product, niche, utp, price, targetAudience, condition } = input;
  const p = product.trim();
  const n = niche.trim();
  const hasUtp = utp.trim().length > 0;
  const hasAudience = targetAudience.trim().length > 0;
  const hasPrice = price.trim().length > 0;
  const cond = (condition || 'новое').toLowerCase();

  const parts: string[] = [];

  // БЛОК 1: ВОПРОС-БОЛЬ
  parts.push(`🔥 Ищете ${p.toLowerCase()}?`);
  if (hasAudience) {
    parts.push(`Отличное предложение для вас, если вы ищете ${targetAudience.toLowerCase()}.`);
  } else {
    parts.push(`Предлагаем ${p.toLowerCase()} в категории «${n}» по честной цене.`);
  }
  parts.push('');

  // БЛОК 2: ПРИЗЫВ К ДЕЙСТВИЮ (в начале, как в примере)
  parts.push(`📞 Звоните или пишите прямо сейчас — отвечу на все вопросы!`);
  parts.push('');

  // БЛОК 3: СУТЬ ПРЕДЛОЖЕНИЯ
  parts.push(`✅ Что вы получаете:`);
  parts.push(`• ${p} — категория «${n}»`);
  if (hasUtp) {
    parts.push(`• ${utp}`);
  }
  parts.push(`• Состояние: ${cond}`);
  parts.push(`• Надёжная упаковка и бережная доставка`);
  parts.push('');

  // БЛОК 4: ВЫГОДЫ ПОКУПАТЕЛЯ
  parts.push(`💡 Почему выбирают нас:`);
  parts.push(`• Честная цена без скрытых наценок`);
  parts.push(`• Быстрая обработка — отправим в день заказа`);
  parts.push(`• Безопасная сделка через Авито`);
  parts.push(`• Гарантия: если что-то не так — вернём деньги`);
  if (hasAudience) {
    parts.push(`• Идеально подходит для: ${targetAudience}`);
  }
  parts.push('');

  // БЛОК 5: АРГУМЕНТАЦИЯ ЦЕНЫ
  if (hasPrice) {
    parts.push(`💰 Почему такая цена:`);
    parts.push(`Цена ${price} ₽, потому что вы получаете: ${hasUtp ? utp.toLowerCase() : 'качественный товар без скрытых дефектов'}.`);
    parts.push(`Аналогичные предложения стоят в диапазоне от ${estimateMin(price)} до ${estimateMax(price)} ₽.`);
    parts.push('');
  } else {
    parts.push(`💰 Цена не указана.`);
    parts.push(`Укажите цену — объявления с ценой получают больше просмотров.`);
    parts.push('');
  }

  // БЛОК 6: БОНУС
  parts.push(`🎁 Бонус:`);
  parts.push(`• Добавьте объявление в избранное, чтобы не потерять.`);
  parts.push(`• Быстрая консультация по использованию — бесплатно.`);
  parts.push('');

  // Финальный CTA (повтор)
  parts.push(`📞 Звоните или пишите прямо сейчас — отвечу на все вопросы!`);

  const description = parts.join('\n');
  return description.length > 3000 ? description.substring(0, 2997) + '...' : description;
}

function generatePriceArgument(input: GeneratorInput): string {
  const { product, price, utp, niche } = input;
  const p = product.trim();
  const n = niche.trim();
  const hasPrice = price.trim().length > 0;
  const hasUtp = utp.trim().length > 0;

  if (!hasPrice) {
    return [
      `💡 Рекомендация по ценообразованию:`,
      ``,
      `Для «${p}» в категории «${n}» рекомендуется:`,
      `• Изучите 10–15 аналогичных объявлений конкурентов`,
      `• Установите цену в среднем диапазоне рынка`,
      `• Если есть УТП — можно ставить выше среднего на 10–15%`,
      `• Используйте психологические цены (990, 9990, 49990)`,
    ].join('\n');
  }

  const min = estimateMin(price);
  const max = estimateMax(price);

  return [
    `💰 Обоснование цены ${price} ₽:`,
    ``,
    `Цена X ₽, потому что вы получаете: ${hasUtp ? utp.toLowerCase() : 'качественный товар без скрытых дефектов'}.`,
    `Аналогичные предложения стоят от ${min} до ${max} ₽.`,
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
  return isNaN(num) ? '—' : Math.round(num * 0.75).toLocaleString('ru-RU');
}

function estimateMax(price: string): string {
  const num = parseFloat(price.replace(/[^\d]/g, ''));
  return isNaN(num) ? '—' : Math.round(num * 1.35).toLocaleString('ru-RU');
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

  const common = ['купить', 'продажа', 'доставка', 'новый', 'качественный', 'выгодно', 'оригинал', 'гарантия', 'бесплатно', 'акция'];
  common.forEach(k => words.add(k));

  return Array.from(words).slice(0, 15);
}