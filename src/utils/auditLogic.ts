import {
  getAuditCopywritingHints,
  getAuditCriteria,
  getAuditGrades,
  getAuditMatchers,
  getAuditThresholds,
  type AuditCriterion,
} from './knowledgeRules';
import {
  hasActionCta,
  hasBuyerFocus,
  hasPriceReason,
  isGenericTitle,
  knowledgeQuote,
  missingStructureTitles,
  sharedTitleTokens,
  titleHasSpecifics,
} from './knowledgeBrain';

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
  evidence?: string;
  source?: string;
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

/* Списки фраз и пороги читаются из knowledgeBase.rules.audit — правка правил без изменения кода. */

function titlePatterns(): RegExp[] {
  return getAuditMatchers().commonTitlePatterns.map((pattern) => new RegExp(pattern, 'i'));
}

function hasAnyMarker(text: string, markers: string[]): boolean {
  return markers.some((marker) => text.includes(marker.toLowerCase()));
}

function hasCognitiveRelief(description: string): boolean {
  const matchers = getAuditMatchers();
  const thresholds = getAuditThresholds();
  const lower = description.toLowerCase();
  if (hasAnyMarker(lower, matchers.reliefMarkers)) return true;
  const sentences = description.split(/[.!?]+/).map((part) => part.trim()).filter(Boolean);
  if (sentences.length === 0) return false;
  const avg = sentences.reduce((sum, sentence) => sum + sentence.length, 0) / sentences.length;
  return avg <= thresholds.reliefMaxSentenceLength;
}

function appendHint(base: string, hint: string | undefined, needed: boolean): string {
  if (!needed || !hint) return base;
  return `${base} ${hint}`.trim();
}

/* ---------- Копирайтинг: проверки встроены в существующие пункты чек-листа ---------- */

export interface CopywritingCheck {
  rule: string;
  passed: boolean;
  detail: string;
}

/** Отдельный блок «Копирайтинг» — проверяет описание на правила копирайтинга. Не входит в results. */
export function auditCopywriting(description: string): CopywritingCheck[] {
  const matchers = getAuditMatchers();
  const lower = description.trim().toLowerCase();
  const endsWithQuestion = description.trim().endsWith('?');
  const hasStory = hasAnyMarker(lower, matchers.storyMarkers);
  const hasFear = hasAnyMarker(lower, matchers.fearMarkers);
  const hasRelief = hasCognitiveRelief(description);

  return [
    {
      rule: 'Конец — вопрос',
      passed: endsWithQuestion,
      detail: endsWithQuestion
        ? 'Текст заканчивается вопросом — читатель вовлекается в диалог.'
        : 'Закончите текст вопросом («Ответьте "да" — пришлю разбор?»), чтобы подтолкнуть к ответу.',
    },
    {
      rule: 'История вместо прямой речи',
      passed: hasStory,
      detail: hasStory
        ? 'В тексте есть история — она вовлекает и снижает сопротивление.'
        : 'Расскажите историю («Однажды ко мне пришёл продавец с таким же объявлением…») вместо прямой просьбы.',
    },
    {
      rule: 'Страх потери',
      passed: hasFear,
      detail: hasFear
        ? 'Есть страх потери — мотивирует сильнее, чем обещание выгоды.'
        : 'Добавьте страх потери: «Если не исправить — потеряете просмотры».',
    },
    {
      rule: 'Снятие когнитивной нагрузки',
      passed: hasRelief,
      detail: hasRelief
        ? 'Текст читается легко: короткие фразы или явное снятие нагрузки.'
        : 'Снимите когнитивную нагрузку: короткие фразы, без сложных терминов.',
    },
  ];
}

export function auditListing(input: AuditInput): AuditSummary {
  const results: AuditResult[] = [];
  const { title, description, photoCount, price, hasPriceJustification, hasUniquePhoto, hasCompetitorAnalysis } = input;
  const criteria = getAuditCriteria();
  const crit = (id: string): AuditCriterion =>
    criteria.find((item) => item.id === id) ?? {
      id,
      title: id,
      description: '',
      recommendation: '',
      tip: '',
      priority: 8,
    };

  const titleLower = title.toLowerCase().trim();
  const descLower = description.toLowerCase().trim();
  const fullText = titleLower + ' ' + descLower;
  const matchers = getAuditMatchers();
  const thresholds = getAuditThresholds();
  const copyHints = getAuditCopywritingHints();
  const copyChecks = auditCopywriting(description);
  const copyByRule = (name: string) => copyChecks.find((item) => item.rule === name);
  const endsWithQuestion = Boolean(copyByRule('Конец — вопрос')?.passed);
  const hasStory = Boolean(copyByRule('История вместо прямой речи')?.passed);
  const hasFear = Boolean(copyByRule('Страх потери')?.passed);
  const hasRelief = Boolean(copyByRule('Снятие когнитивной нагрузки')?.passed);

  // 1. Заголовок отличается от конкурентов
  const genericTitle = isGenericTitle(title) || titlePatterns().some(p => p.test(titleLower));
  const titleLength = title.length;
  const specificTitle = titleHasSpecifics(title);
  const titleIsOptimal = titleLength >= thresholds.titleMin && titleLength <= thresholds.titleMax;
  const titlePassed = specificTitle && titleIsOptimal && !genericTitle;
  const titleRule = crit('title-unique');
  results.push({
    criterion: titleRule.title,
    passed: titlePassed,
    score: titlePassed ? 1 : 0,
    recommendation: titlePassed
      ? hasCompetitorAnalysis
        ? 'Заголовок конкретный: есть характеристики, и вы уже сверили его с конкурентами.'
        : 'Заголовок конкретный. Следующий шаг из базы знаний: сравните его с 5–10 объявлениями конкурентов.'
      : genericTitle
        ? 'Заголовок начинается с общей фразы. Уберите «Продам», «Срочно», «Дёшево» и поставьте модель, размер или состояние.'
        : 'Сделайте заголовок конкретным: модель, размер, состояние или бренд. Оптимальная длина — 15–60 символов.',
    tip: titleRule.tip,
    evidence: `Длина ${titleLength}, конкретные признаки: ${specificTitle ? 'есть' : 'нет'}, сравнение с конкурентами: ${hasCompetitorAnalysis ? 'отмечено' : 'не отмечено'}.`,
    source: knowledgeQuote('checklist', 'title-unique'),
  });

  // 2. Фото выделяется в списке
  const photoRule = crit('photo-standout');
  results.push({
    criterion: photoRule.title,
    passed: hasUniquePhoto,
    score: hasUniquePhoto ? 1 : 0,
    recommendation: hasUniquePhoto
      ? 'Отлично! Ваше фото должно привлекать внимание в ленте.'
      : photoRule.recommendation,
    tip: photoRule.tip,
  });

  // 3. Цена привлекательная и честная
  const priceNum = parseFloat(price.replace(/[^\d.,]/g, '').replace(',', '.'));
  const hasPrice = !isNaN(priceNum) && priceNum > 0;
  const priceIsRound = hasPrice && priceNum % thresholds.priceRoundModulo === 0;
  const priceEndsIn99 = hasPrice && (priceNum % 100 === 99 || priceNum % thresholds.priceRoundModulo === 990 || priceNum % thresholds.priceRoundModulo === 999);

  const priceRule = crit('price-honest');
  results.push({
    criterion: priceRule.title,
    passed: hasPrice,
    score: hasPrice ? 1 : 0,
    recommendation: hasPrice
      ? priceEndsIn99
        ? `Цена ${priceNum.toLocaleString('ru-RU')} ₽ — хороший психологический приём (оканчивается на 99).`
        : priceIsRound
          ? `Цена ${priceNum.toLocaleString('ru-RU')} ₽ указана. Совет: рассмотрите цену вида ${Math.round(priceNum * 0.99).toLocaleString('ru-RU')} ₽ — психологически воспринимается как более выгодная.`
          : `Цена ${priceNum.toLocaleString('ru-RU')} ₽ указана. Сравните с конкурентами — ваша цена должна быть в рынке или обоснованно отличаться.`
      : priceRule.recommendation,
    tip: priceRule.tip,
  });

  // 4. Загружено 3–10 изображений
  const photoCountOk = photoCount >= thresholds.photoMin && photoCount <= thresholds.photoMax;
  const photoCountIdeal = photoCount >= thresholds.photoIdealMin && photoCount <= thresholds.photoIdealMax;

  const photoCountRule = crit('photo-count');
  results.push({
    criterion: photoCountRule.title,
    passed: photoCountOk,
    score: photoCountOk ? 1 : 0,
    recommendation: photoCountOk
      ? photoCountIdeal
        ? `${photoCount} фото — идеально! Это оптимальное количество для максимального вовлечения.`
        : `${photoCount} фото — допустимо, но для лучшего эффекта добавьте ещё 1-2 снимка.`
      : photoCount === 0
        ? photoCountRule.recommendation
        : photoCount < 3
          ? `Загружено только ${photoCount} фото. Добавьте минимум 3-5 изображений: общий вид, детали крупным планом, товар в использовании, упаковка/комплектация.`
          : `Загружено ${photoCount} фото — слишком много. Покупатель устанет листать. Оставьте 5-8 лучших: общий план, детали, крупный план, товар в деле.`,
    tip: photoCountRule.tip,
  });

  // 5. Описание до 3000 знаков
  const descLength = description.length;
  const descLengthOk = descLength > thresholds.descMin && descLength <= thresholds.descMax;
  const descLengthIdeal = descLength >= thresholds.descIdealMin && descLength <= thresholds.descIdealMax;

  const descriptionRule = crit('description-length');
  results.push({
    criterion: descriptionRule.title,
    passed: descLengthOk,
    score: descLengthOk ? 1 : 0,
    recommendation: appendHint(
      descLengthOk
        ? descLengthIdeal
          ? `Длина описания: ${descLength} знаков — оптимально! Достаточно информации, чтобы принять решение.`
          : `Длина описания: ${descLength} знаков — в пределах допустимого.`
        : descLength > thresholds.descMax
          ? `Описание слишком длинное (${descLength} знаков). Лимит Авито — ${thresholds.descMax} знаков. Сократите: уберите воду, повторы, оставьте только суть.`
          : descLength < thresholds.descShort
            ? descriptionRule.recommendation
            : `Описание короткое (${descLength} знаков). Добавьте больше информации: характеристики, состояние, комплектацию, условия доставки, гарантии. Оптимально — 500-2000 знаков.`,
      copyHints['description-length'],
      !hasRelief,
    ) + (missingStructureTitles(title, description).length
      ? ` Не хватает блоков структуры: ${missingStructureTitles(title, description).join('; ')}.`
      : ' Все 6 блоков структуры объявления на месте.'),
    tip: descriptionRule.tip,
    evidence: `Знаков: ${descLength}. Пропущено блоков: ${missingStructureTitles(title, description).length}.`,
    source: knowledgeQuote('ad-structure', 'block-4'),
  });

  // 6. В заголовке и описании есть поисковые запросы
  const sharedKeywords = sharedTitleTokens(title, description);
  const titleHasKeywords = sharedKeywords.length >= 1 || titleLower.split(/\s+/).filter(w => w.length > thresholds.keywordWordMinLength).length >= thresholds.titleKeywordMinWords;
  const descHasKeywords = sharedKeywords.length >= Math.min(2, thresholds.titleKeywordMinWords);
  const hasKeywordIndicators = matchers.keywordIndicators.some(k => fullText.includes(k));
  const hasBothKeywords = titleHasKeywords && descHasKeywords;

  const keywordRule = crit('keywords');
  results.push({
    criterion: keywordRule.title,
    passed: hasBothKeywords,
    score: hasBothKeywords ? 1 : 0,
    recommendation: hasBothKeywords
      ? `Слова из заголовка повторяются в описании: ${sharedKeywords.slice(0, 5).join(', ') || 'заголовок достаточно конкретный'}.`
      : 'Описание не повторяет поисковые слова заголовка. Перенесите в текст название товара, бренд и главную характеристику.',
    tip: keywordRule.tip,
    evidence: sharedKeywords.length ? `Совпали: ${sharedKeywords.join(', ')}.` : 'Общих значимых слов между заголовком и описанием нет.',
    source: knowledgeQuote('checklist', 'keywords'),
  });

  // 7. Есть призыв к действию (CTA)
  const foundCTA = matchers.ctaPhrases.filter(phrase => fullText.includes(phrase) && !['торг', 'скидка', 'акция', 'подарок', 'бесплатная доставка'].includes(phrase));
  const hasCTA = hasActionCta(title + ' ' + description) || foundCTA.length > 0;

  const ctaRule = crit('cta');
  results.push({
    criterion: ctaRule.title,
    passed: hasCTA,
    score: hasCTA ? 1 : 0,
    recommendation: appendHint(
      hasCTA
        ? foundCTA.length >= 2
          ? `Отлично! Найдено ${foundCTA.length} призыва к действию. Покупатель знает, что делать дальше.`
          : 'Призыв к действию есть. Для усиления эффекта добавьте ещё один — например, «Добавьте в избранное».'
        : ctaRule.recommendation,
      copyHints.cta,
      !endsWithQuestion || !hasFear,
    ),
    tip: ctaRule.tip,
  });

  // 8. Цена аргументирована
  const foundPriceArg = matchers.priceArgPhrases.filter(phrase => descLower.includes(phrase));
  const hasPriceArg = hasPriceJustification || hasPriceReason(description);

  const priceArgRule = crit('price-argument');
  results.push({
    criterion: priceArgRule.title,
    passed: hasPriceArg,
    score: hasPriceArg ? 1 : 0,
    recommendation: hasPriceArg
      ? foundPriceArg.length >= 3
        ? 'Цена отлично обоснована! Покупатель понимает, за что платит.'
        : 'Цена обоснована. Для усиления добавьте конкретику: что входит в стоимость, какие преимущества получает покупатель.'
      : priceArgRule.recommendation,
    tip: priceArgRule.tip,
    evidence: hasPriceReason(description) ? 'В тексте есть формула «цена, потому что…» или «в стоимость входит».' : 'Формулы аргументации цены в описании нет.',
    source: knowledgeQuote('checklist', 'price-argument'),
  });

  // 9. Говорится о выгодах покупателя
  const foundBenefits = matchers.buyerBenefitPhrases.filter(phrase => descLower.includes(phrase));
  const hasBuyerBenefits = hasBuyerFocus(description);

  const benefitRule = crit('buyer-benefits');
  results.push({
    criterion: benefitRule.title,
    passed: hasBuyerBenefits,
    score: hasBuyerBenefits ? 1 : 0,
    recommendation: appendHint(
      hasBuyerBenefits
        ? foundBenefits.length >= 4
          ? 'Отлично! Описание сфокусировано на выгодах покупателя. Это повышает конверсию.'
          : 'Описание ориентировано на покупателя. Добавьте ещё больше выгод: что конкретно получит человек, какую проблему решит товар.'
        : benefitRule.recommendation,
      copyHints['buyer-benefits'],
      !hasStory,
    ),
    tip: benefitRule.tip,
  });

  const totalScore = results.reduce((sum, r) => sum + r.score, 0);
  const maxScore = results.length;
  const percentage = (totalScore / maxScore) * 100;

  const grades = getAuditGrades();
  const matchedGrade = grades.find((item) => percentage >= item.minPercent) ?? grades[grades.length - 1];
  const grade = matchedGrade?.grade ?? 'F';
  const gradeColor = matchedGrade?.gradeColor ?? 'text-red-600';
  const gradeEmoji = matchedGrade?.gradeEmoji ?? '❌';
  const summary = matchedGrade?.summary ?? 'Объявление требует полной переработки.';

  return { results, totalScore, maxScore, grade, gradeColor, gradeEmoji, summary };
}

/* ---------- План улучшений ---------- */

export function buildImprovementPlan(result: AuditSummary): string[] {
  const items = result.results ?? [];

  const criteria = getAuditCriteria();
  const getPriority = (criterion: string): number => {
    const fromRules = criteria.find((item) => item.title === criterion);
    if (fromRules) return fromRules.priority;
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