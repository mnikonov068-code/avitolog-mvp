export interface GeneratorInput {
  product: string;
  niche: string;
  utp: string;
  price: string;
  targetAudience: string;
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

function generateDescription(input: GeneratorInput): string {
  const { product, niche, utp, price, targetAudience } = input;

  const parts: string[] = [];
  const hasUtp = utp.trim().length > 0;
  const hasAudience = targetAudience.trim().length > 0;
  const hasPrice = price.trim().length > 0;

  // Крючок — привлекаем внимание
  parts.push(`🔥 Ищете ${product.toLowerCase()}? Вы по адресу!`);
  parts.push('');

  // Выгода для покупателя
  if (hasAudience) {
    parts.push(`Отличное предложение для ${targetAudience.toLowerCase()}!`);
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
  parts.push(`• Состояние: новое, в оригинальной упаковке`);
  if (hasAudience) {
    parts.push(`• Идеально подходит для: ${targetAudience}`);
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
  if (hasPrice) {
    parts.push(`⚡ Успейте забрать по выгодной цене — количество ограничено!`);
  }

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
  const hasPrice = price.trim().length > 0;
  const hasUtp = utp.trim().length > 0;

  if (!hasPrice) {
    parts.push(`💡 Рекомендация по ценообразованию:`);
    parts.push('');
    parts.push(`Для товара «${product}» в категории «${niche}» рекомендуется:`);
    parts.push(`• Изучите 10-15 аналогичных объявлений конкурентов`);
    parts.push(`• Установите цену в среднем диапазоне рынка`);
    parts.push(`• Если есть УТП — можно ставить выше среднего на 10-15%`);
    parts.push(`• Используйте психологические цены (990, 9990, 49990)`);
    return parts.join('\n');
  }

  const priceNum = parseFloat(price.replace(/[^\d]/g, ''));
  const minPrice = isNaN(priceNum) ? '—' : Math.round(priceNum * 0.75).toLocaleString('ru-RU');
  const maxPrice = isNaN(priceNum) ? '—' : Math.round(priceNum * 1.35).toLocaleString('ru-RU');
  const avgPrice = isNaN(priceNum) ? '—' : Math.round(priceNum * 1.05).toLocaleString('ru-RU');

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
