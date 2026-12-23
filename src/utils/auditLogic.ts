export interface AuditInput {
  title: string;
  description: string;
  photoCount: number;
  price: string;
  hasPriceJustification: boolean;
  hasUniquePhoto: boolean;
  hasCompetitorAnalysis: boolean;
}

export interface AuditResult {
  criterion: string;
  passed: boolean;
  score: number; // 0 or 1
  recommendation: string;
  tip: string;
}

export interface AuditSummary {
  results: AuditResult[];
  totalScore: number;
  maxScore: number;
  grade: string;
  gradeColor: string;
  gradeEmoji: string;
  summary: string;
}

export interface ImprovementPlanItem {
  priority: number;
  text: string;
}

const CTA_PHRASES = [
  'звоните', 'пишите', 'звоните сейчас', 'пишите сейчас',
  'свяжитесь', 'обращайтесь', 'заказывайте', 'покупайте',
  'приезжайте', 'успейте', 'не упустите', 'ждём вас',
  'ждём', 'добавьте в избранное', 'сохраните', 'позвоните',
  'напишите', 'оставьте заявку', 'бронируйте', 'закажите',
  'торг', 'скидка', 'акция', 'бесплатная доставка',
  'подарок', 'сюрприз', 'спешите', 'количество ограничено',
  'не откладывайте', 'действуйте', 'решайтесь', 'оформляйте',
  'переходите', 'выбирайте', 'забирайте', 'приходите',
  'звоните прямо сейчас', 'пишите в любое время',
];

const BUYER_BENEFIT_PHRASES = [
  'вы получите', 'вы сэкономите', 'для вас', 'ваш',
  'вам подойдёт', 'идеально для', 'вы сможете', 'вы будете',
  'поможет вам', 'облегчит', 'упростит', 'ускорит',
  'надёжный', 'качественный', 'долговечный', 'экономия',
  'выгода', 'преимущество', 'комфорт', 'удобство',
  'безопасн', 'гаранти', 'сертифицирован',
  'вы можете', 'ваш выбор', 'вы оцените', 'вы заметите',
  'для вашей', 'решит вашу', 'подходит вам',
];

const PRICE_ARG_PHRASES = [
  'потому что', 'так как', 'включает', 'в стоимость',
  'в цену', 'состоит из', 'обусловлен', 'объясняется',
  'материал', 'качество', 'бренд', 'оригинал',
  'гарантия', 'сервис', 'доставка', 'установка',
  'сборка', 'монтаж', 'настройка', 'обучение',
  'новое', 'не б/у', 'запечатан', 'с завода',
  'в комплекте', 'включено', 'дополнительно',
];

const COMMON_TITLE_PATTERNS = [
  /^продам\s/i,
  /^купить\s/i,
  /^новый\s/i,
  /^срочно\s/i,
  /^дёшево\s/i,
  /^недорого\s/i,
];

const KEYWORD_INDICATORS = [
  'б/у', 'новый', 'оригинал', 'аналог', 'премиум',
  'профессиональный', 'универсальный', 'компактный',
  'большой', 'маленький', 'лёгкий', 'мощный',
];

/* ---------- Копирайтинг (отдельный блок, не входит в results) ---------- */

const STORY_MARKERS = [
  'однажды', 'история', 'пришёл', 'пришел', 'продавец', 'клиент', 'кейс', 'было дело', 'пришла',
];
const FEAR_MARKERS = [
  'потеря', 'теря', 'если не', 'не исправ', 'лишитесь', 'не сделаете', 'упустите', 'без этого',
];

export interface CopywritingCheck {
  rule: string;
  passed: boolean;
  detail: string;
}

/** Отдельный блок «Копирайтинг» — проверяет описание на правила копирайтинга. Не входит в results. */
export function auditCopywriting(description: string): CopywritingCheck[] {
  const lower = description.trim().toLowerCase();
  const endsWithQuestion = description.trim().endsWith('?');

  const checks: CopywritingCheck[] = [];

  checks.push({
    rule: 'Конец — вопрос',
    passed: endsWithQuestion,
    detail: endsWithQuestion
      ? 'Текст заканчивается вопросом — читатель вовлекается в диалог.'
      : 'Закончите текст вопросом («Ответьте "да" — пришлю разбор?»), чтобы подтолкнуть к ответу.',
  });

  const hasStory = STORY_MARKERS.some((m) => lower.includes(m));
  checks.push({
    rule: 'История вместо прямой речи',
    passed: hasStory,
    detail: hasStory
      ? 'В тексте есть история — она вовлекает и снижает сопротивление.'
      : 'Расскажите историю («Однажды ко мне пришёл продавец с таким же объявлением…») вместо прямой просьбы.',
  });

  const hasFear = FEAR_MARKERS.some((m) => lower.includes(m));
  checks.push({
    rule: 'Страх потери',
    passed: hasFear,
    detail: hasFear
      ? 'Есть страх потери — мотивирует сильнее, чем обещание выгоды.'
      : 'Добавьте страх потери: «Если не исправить — потеряете просмотры».',
  });

  return checks;
}

export function auditListing(input: AuditInput): AuditSummary {
  const results: AuditResult[] = [];
  const { title, description, photoCount, price, hasPriceJustification, hasUniquePhoto, hasCompetitorAnalysis } = input;

  const titleLower = title.toLowerCase().trim();
  const descLower = description.toLowerCase().trim();
  const fullText = titleLower + ' ' + descLower;

  // 1. Заголовок отличается от конкурентов
  const isGenericTitle = COMMON_TITLE_PATTERNS.some(p => p.test(titleLower));
  const titleLength = title.length;
  const titleHasSpecifics = titleLength > 15 && !isGenericTitle;
  const titleIsOptimal = titleLength >= 15 && titleLength <= 60;

  const titlePassed = hasCompetitorAnalysis && titleHasSpecifics;
  results.push({
    criterion: 'Заголовок отличается от конкурентов',
    passed: titlePassed,
    score: titlePassed ? 1 : 0,
    recommendation: titlePassed
      ? 'Отлично! Заголовок конкретный и выделяется среди конкурентов.'
      : hasCompetitorAnalysis
        ? titleIsOptimal
          ? 'Заголовок неплохой, но попробуйте добавить уникальные характеристики или выгоду. Используйте разделители (|, —) для структурирования.'
          : 'Сделайте заголовок более конкретным: добавьте характеристики, модель, размер. Оптимальная длина — 15-60 символов.'
        : 'Проанализируйте 5-10 объявлений конкурентов в вашей нише. Определите типичные шаблоны заголовков и сделайте свой уникальным — добавьте ключевые характеристики.',
    tip: '💡 Хороший заголовок: конкретный, содержит ключевые слова, отличается от шаблонов конкурентов. Пример: «iPhone 15 Pro 256GB | Титан | Чехол + стекло в подарок»',
  });

  // 2. Фото выделяется в списке
  results.push({
    criterion: 'Главное фото выделяется в списке',
    passed: hasUniquePhoto,
    score: hasUniquePhoto ? 1 : 0,
    recommendation: hasUniquePhoto
      ? 'Отлично! Ваше фото должно привлекать внимание в ленте.'
      : 'Главное фото — первый контакт с покупателем. Сделайте его ярким и контрастным на фоне серых объявлений конкурентов. Используйте белый или яркий фон, хорошее освещение, товар крупным планом.',
    tip: '💡 Совет: откройте Авито в режиме инкогнито и посмотрите, выделяется ли ваше фото среди соседних объявлений. Если нет — нужно менять.',
  });

  // 3. Цена привлекательная и честная
  const priceNum = parseFloat(price.replace(/[^\d.,]/g, '').replace(',', '.'));
  const hasPrice = !isNaN(priceNum) && priceNum > 0;
  const priceIsRound = hasPrice && priceNum % 1000 === 0;
  const priceEndsIn99 = hasPrice && (priceNum % 100 === 99 || priceNum % 1000 === 990 || priceNum % 1000 === 999);

  results.push({
    criterion: 'Цена привлекательная и честная',
    passed: hasPrice,
    score: hasPrice ? 1 : 0,
    recommendation: hasPrice
      ? priceEndsIn99
        ? `Цена ${priceNum.toLocaleString('ru-RU')} ₽ — хороший психологический приём (оканчивается на 99).`
        : priceIsRound
          ? `Цена ${priceNum.toLocaleString('ru-RU')} ₽ указана. Совет: рассмотрите цену вида ${Math.round(priceNum * 0.99).toLocaleString('ru-RU')} ₽ — психологически воспринимается как более выгодная.`
          : `Цена ${priceNum.toLocaleString('ru-RU')} ₽ указана. Сравните с конкурентами — ваша цена должна быть в рынке или обоснованно отличаться.`
      : 'Обязательно укажите конкретную цену! Объявления без цены получают на 40% меньше просмотров. Если цена договорная — укажите хотя бы диапазон или минимальную сумму.',
    tip: '💡 Психология цены: цена 9 990 ₽ воспринимается значительно дешевле, чем 10 000 ₽. Используйте этот приём.',
  });

  // 4. Загружено 3–10 изображений
  const photoCountOk = photoCount >= 3 && photoCount <= 10;
  const photoCountIdeal = photoCount >= 5 && photoCount <= 8;

  results.push({
    criterion: 'Загружено 3–10 изображений',
    passed: photoCountOk,
    score: photoCountOk ? 1 : 0,
    recommendation: photoCountOk
      ? photoCountIdeal
        ? `${photoCount} фото — идеально! Это оптимальное количество для максимального вовлечения.`
        : `${photoCount} фото — допустимо, но для лучшего эффекта добавьте ещё 1-2 снимка.`
      : photoCount === 0
        ? 'Фотографии не загружены! Это критическая ошибка. Объявления без фото практически не просматриваются.'
        : photoCount < 3
          ? `Загружено только ${photoCount} фото. Добавьте минимум 3-5 изображений: общий вид, детали крупным планом, товар в использовании, упаковка/комплектация.`
          : `Загружено ${photoCount} фото — слишком много. Покупатель устанет листать. Оставьте 5-8 лучших: общий план, детали, крупный план, товар в деле.`,
    tip: '💡 Статистика: объявления с 5+ фото получают на 30% больше откликов. Первое фото — самое важное, оно должно цеплять.',
  });

  // 5. Описание до 3000 знаков
  const descLength = description.length;
  const descLengthOk = descLength > 100 && descLength <= 3000;
  const descLengthIdeal = descLength >= 500 && descLength <= 2500;

  results.push({
    criterion: 'Описание до 3000 знаков',
    passed: descLengthOk,
    score: descLengthOk ? 1 : 0,
    recommendation: descLengthOk
      ? descLengthIdeal
        ? `Длина описания: ${descLength} знаков — оптимально! Достаточно информации, чтобы принять решение.`
        : `Длина описания: ${descLength} знаков — в пределах допустимого.`
      : descLength > 3000
        ? `Описание слишком длинное (${descLength} знаков). Лимит Авито — 3000 знаков. Сократите: уберите воду, повторы, оставьте только суть.`
        : descLength < 50
          ? 'Описание слишком короткое или пустое. Разверните текст: опишите товар, его преимущества, условия покупки и доставки.'
          : `Описание короткое (${descLength} знаков). Добавьте больше информации: характеристики, состояние, комплектацию, условия доставки, гарантии. Оптимально — 500-2000 знаков.`,
    tip: '💡 Структура идеального описания: крючок → что продаёте → характеристики → выгоды → условия → CTA.',
  });

  // 6. В заголовке и описании есть поисковые запросы
  const titleWords = titleLower.split(/\s+/).filter(w => w.length > 3);
  const descWords = descLower.split(/\s+/).filter(w => w.length > 3);
  const titleHasKeywords = titleWords.length >= 2;
  const descHasKeywords = descWords.length >= 5;
  const hasKeywordIndicators = KEYWORD_INDICATORS.some(k => fullText.includes(k));
  const hasBothKeywords = titleHasKeywords && descHasKeywords;

  results.push({
    criterion: 'В заголовке и описании есть поисковые запросы',
    passed: hasBothKeywords,
    score: hasBothKeywords ? 1 : 0,
    recommendation: hasBothKeywords
      ? hasKeywordIndicators
        ? 'Отлично! Ключевые слова присутствуют и в заголовке, и в описании. Хорошая SEO-оптимизация.'
        : 'Ключевые слова есть. Для усиления добавьте синонимы и связанные запросы в описание.'
      : !titleHasKeywords
        ? 'Заголовок слишком короткий или не содержит ключевых слов. Добавьте название товара, бренд, модель, основные характеристики — то, что люди вводят в поиск.'
        : 'В описании мало информативных слов. Добавьте ключевые фразы, синонимы, названия категорий — то, что покупатели вводят в поиск Авито.',
    tip: '💡 Используйте сервис подбора слов Авито или Яндекс.Вордстат, чтобы найти популярные запросы в вашей нише.',
  });

  // 7. Есть призыв к действию (CTA)
  const foundCTA = CTA_PHRASES.filter(phrase => fullText.includes(phrase));
  const hasCTA = foundCTA.length > 0;

  results.push({
    criterion: 'Есть призыв к действию (CTA)',
    passed: hasCTA,
    score: hasCTA ? 1 : 0,
    recommendation: hasCTA
      ? foundCTA.length >= 2
        ? `Отлично! Найдено ${foundCTA.length} призыва к действию. Покупатель знает, что делать дальше.`
        : 'Призыв к действию есть. Для усиления эффекта добавьте ещё один — например, «Добавьте в избранное».'
      : 'В объявлении нет призыва к действию! Это критический элемент. Покупатель прочитает и уйдёт, если не сказать ему, что делать. Добавьте в конец описания конкретное действие.',
    tip: '💡 Примеры CTA: «Звоните или пишите — отвечу за 5 минут!», «Добавьте в избранное ❤️», «Напишите — отправлю дополнительные фото».',
  });

  // 8. Цена аргументирована
  const foundPriceArg = PRICE_ARG_PHRASES.filter(phrase => descLower.includes(phrase));
  const hasPriceArg = hasPriceJustification || foundPriceArg.length >= 2;

  results.push({
    criterion: 'Цена аргументирована',
    passed: hasPriceArg,
    score: hasPriceArg ? 1 : 0,
    recommendation: hasPriceArg
      ? foundPriceArg.length >= 3
        ? 'Цена отлично обоснована! Покупатель понимает, за что платит.'
        : 'Цена обоснована. Для усиления добавьте конкретику: что входит в стоимость, какие преимущества получает покупатель.'
      : 'Цена не обоснована в описании. Покупатель видит цену и думает: «А почему так дорого?» Объясните: что входит в стоимость, какие преимущества, почему товар стоит этих денег.',
    tip: '💡 Формула аргументации: «Цена Х ₽, потому что вы получаете: [список включённых ценностей]. Аналогичные предложения стоят от Y до Z ₽».',
  });

  // 9. Говорится о выгодах покупателя
  const foundBenefits = BUYER_BENEFIT_PHRASES.filter(phrase => descLower.includes(phrase));
  const hasBuyerBenefits = foundBenefits.length >= 2;

  results.push({
    criterion: 'Говорится о выгодах покупателя, а не о себе',
    passed: hasBuyerBenefits,
    score: hasBuyerBenefits ? 1 : 0,
    recommendation: hasBuyerBenefits
      ? foundBenefits.length >= 4
        ? 'Отлично! Описание сфокусировано на выгодах покупателя. Это повышает конверсию.'
        : 'Описание ориентировано на покупателя. Добавьте ещё больше выгод: что конкретно получит человек, какую проблему решит товар.'
      : 'Описание написано «о себе» — «продаю, потому что...», «мне не нужен...». Переверните фокус! Пишите о покупателе: «Вы получите...», «Вам подойдёт...», «Идеально для...».',
    tip: '💡 Правило: на каждое «я/мне/мой» должно приходиться 3+ «вы/вам/ваш». Покупателю не важно, почему вы продаёте — ему важно, что он получит.',
  });

  const totalScore = results.reduce((sum, r) => sum + r.score, 0);
  const maxScore = results.length;
  const percentage = (totalScore / maxScore) * 100;

  let grade: string;
  let gradeColor: string;
  let gradeEmoji: string;
  let summary: string;

  if (percentage >= 90) {
    grade = 'A';
    gradeColor = 'text-emerald-600';
    gradeEmoji = '🏆';
    summary = 'Превосходное объявление! Оно оптимизировано по всем параметрам и должно показывать отличные результаты. Продолжайте в том же духе!';
  } else if (percentage >= 70) {
    grade = 'B';
    gradeColor = 'text-blue-600';
    gradeEmoji = '👍';
    summary = 'Хорошее объявление с потенциалом. Есть несколько пунктов, которые стоит доработать для максимальной эффективности.';
  } else if (percentage >= 50) {
    grade = 'C';
    gradeColor = 'text-amber-600';
    gradeEmoji = '⚠️';
    summary = 'Среднее объявление. Пройдено только половина чек-листа. Есть серьёзные недоработки, которые снижают конверсию.';
  } else if (percentage >= 30) {
    grade = 'D';
    gradeColor = 'text-orange-600';
    gradeEmoji = '🔻';
    summary = 'Слабое объявление. Большинство пунктов не пройдено. Рекомендуем серьёзно переработать текст и оформление.';
  } else {
    grade = 'F';
    gradeColor = 'text-red-600';
    gradeEmoji = '❌';
    summary = 'Объявление требует полной переработки. Критические ошибки практически не дают шансов на просмотры и отклики.';
  }

  return { results, totalScore, maxScore, grade, gradeColor, gradeEmoji, summary };
}

/* ---------- План улучшений ---------- */

export function buildImprovementPlan(result: AuditSummary): string[] {
  const items = result.results ?? [];

  const getPriority = (criterion: string): number => {
    const c = criterion.toLowerCase();
    if (c.includes('заголов')) return 1;
    if (c.includes('цен')) return 2;
    if (c.includes('фото') || c.includes('изображен')) return 3;
    if (c.includes('описан')) return 4;
    if (c.includes('ключев') || c.includes('поисков')) return 5;
    if (c.includes('cta') || c.includes('призыв')) return 6;
    if (c.includes('выгод')) return 7;
    return 8;
  };

  const failed = items
    .filter((item) => !item.passed)
    .map((item) => ({
      priority: getPriority(item.criterion),
      text: buildRecommendationText(item),
    }))
    .sort((a, b) => a.priority - b.priority);

  return failed.slice(0, 6).map((f) => f.text);
}

function buildRecommendationText(item: {
  criterion: string;
  recommendation?: string;
  tip?: string;
}): string {
  const base = item.recommendation?.trim();
  const tip = item.tip?.trim();
  const criterion = item.criterion?.trim() || 'Пункт';

  if (base && tip) return `${criterion}: ${base} Совет: ${tip}`;
  if (base) return `${criterion}: ${base}`;
  if (tip) return `${criterion}: ${tip}`;
  return `${criterion}: доработайте этот пункт — он влияет на оценку объявления.`;
}