import knowledgeBase from '../data/knowledgeBase.json';

export { getKnowledgeItem, knowledgeQuote } from './knowledgeBrain';

export interface AuditCriterion {
  id: string;
  title: string;
  description: string;
  recommendation: string;
  tip: string;
  priority: number;
}

export interface AuditMatchers {
  ctaPhrases: string[];
  buyerBenefitPhrases: string[];
  priceArgPhrases: string[];
  commonTitlePatterns: string[];
  keywordIndicators: string[];
  storyMarkers: string[];
  fearMarkers: string[];
  reliefMarkers: string[];
}

export interface AuditThresholds {
  titleMin: number;
  titleMax: number;
  photoMin: number;
  photoMax: number;
  photoIdealMin: number;
  photoIdealMax: number;
  descMin: number;
  descMax: number;
  descIdealMin: number;
  descIdealMax: number;
  descShort: number;
  titleKeywordMinWords: number;
  descKeywordMinWords: number;
  keywordWordMinLength: number;
  priceArgMinPhrases: number;
  benefitMinPhrases: number;
  priceRoundModulo: number;
  reliefMaxSentenceLength: number;
}

export interface AuditGradeRule {
  minPercent: number;
  grade: string;
  gradeColor: string;
  gradeEmoji: string;
  summary: string;
}

export interface DescriptionTemplate {
  id: string;
  title: string;
  content: string;
}

export interface GeneratorToneRule {
  question: string;
  cta: string;
  offer: string;
}

export interface ToneReplacement {
  pattern: string;
  replace: string;
}

export interface ClientToneAction {
  mode: 'identity' | 'replace' | 'prefix';
  replacements?: ToneReplacement[];
  prefix?: string;
  lowerFirst?: boolean;
}

export interface ClientToneRule {
  open: ClientToneAction;
  offer: ClientToneAction;
}

export interface NicheTemplate {
  label: string;
  core: string;
  offer: string;
  fallback?: string;
  fallbackExtra?: string;
}

export interface ToneRules {
  generator: Record<string, GeneratorToneRule>;
  clientSearch: Record<string, ClientToneRule>;
}

export interface CopywritingRule {
  id: string;
  title: string;
  description: string;
  example: string;
}

export interface ClientCopyTemplates {
  entry: string;
  story: string;
  benefits: string;
  fear: string;
  relief: string;
  question: string;
}

export interface HypnoticTemplates {
  entry: string;
  story: string;
  benefitsHeader: string;
  fear: string;
  relief: string;
  question: string;
}

export interface CompetitorRules {
  stopWords: string[];
  priceDeltaPercent: number;
  keywordMinCount: number;
  maxKeywords: number;
  titleShorterBy: number;
  minOffersForMedian: number;
  maxRecommendations: number;
  texts: Record<string, string>;
}

export interface ParserRules {
  minWordLength: number;
  sharedMinCount: number;
  sharedMinRatio: number;
  maxSharedWords: number;
  maxMissingInTip: number;
  maxSharedInTip: number;
  maxRecommendations: number;
  errors: Record<string, string>;
  texts: Record<string, string>;
}

interface KnowledgeRules {
  audit: {
    criteria: AuditCriterion[];
    matchers?: AuditMatchers;
    thresholds?: AuditThresholds;
    grades?: AuditGradeRule[];
    copywritingHints?: Record<string, string>;
  };
  generator: {
    templates: DescriptionTemplate[];
    bannedPhrases: string[];
    toneRules: Record<string, GeneratorToneRule>;
    titleTemplates?: string[];
    keywordExtras?: string[];
    priceEstimate?: { minFactor: number; maxFactor: number };
    hypnoticTemplates?: HypnoticTemplates;
  };
  clientSearch: {
    nicheTemplates: Record<string, NicheTemplate>;
    toneRules: Record<string, ClientToneRule>;
    limits?: { avito: number; messenger: number };
    copyTemplates?: ClientCopyTemplates;
  };
  competitors?: CompetitorRules;
  parser?: ParserRules;
}

const kb = knowledgeBase as {
  rules: KnowledgeRules;
  copywriting?: { rules: CopywritingRule[] };
};

const rules = kb.rules;

const DEFAULT_MATCHERS: AuditMatchers = {
  ctaPhrases: [],
  buyerBenefitPhrases: [],
  priceArgPhrases: [],
  commonTitlePatterns: [],
  keywordIndicators: [],
  storyMarkers: [],
  fearMarkers: [],
  reliefMarkers: [],
};

const DEFAULT_THRESHOLDS: AuditThresholds = {
  titleMin: 15,
  titleMax: 60,
  photoMin: 3,
  photoMax: 10,
  photoIdealMin: 5,
  photoIdealMax: 8,
  descMin: 100,
  descMax: 3000,
  descIdealMin: 500,
  descIdealMax: 2500,
  descShort: 50,
  titleKeywordMinWords: 2,
  descKeywordMinWords: 5,
  keywordWordMinLength: 3,
  priceArgMinPhrases: 2,
  benefitMinPhrases: 2,
  priceRoundModulo: 1000,
  reliefMaxSentenceLength: 140,
};

export function getAuditCriteria(): AuditCriterion[] {
  return rules.audit.criteria;
}

export function getAuditMatchers(): AuditMatchers {
  return { ...DEFAULT_MATCHERS, ...rules.audit.matchers };
}

export function getAuditThresholds(): AuditThresholds {
  return { ...DEFAULT_THRESHOLDS, ...rules.audit.thresholds };
}

export function getAuditGrades(): AuditGradeRule[] {
  return rules.audit.grades ?? [];
}

export function getAuditCopywritingHints(): Record<string, string> {
  return rules.audit.copywritingHints ?? {};
}

export function getTemplates(): DescriptionTemplate[] {
  return rules.generator.templates;
}

export function getBannedPhrases(): string[] {
  return rules.generator.bannedPhrases;
}

export function getToneRules(): ToneRules {
  return {
    generator: rules.generator.toneRules,
    clientSearch: rules.clientSearch.toneRules,
  };
}

export function getTitleTemplates(): string[] {
  return rules.generator.titleTemplates ?? [];
}

export function getKeywordExtras(): string[] {
  return rules.generator.keywordExtras ?? [];
}

export function getPriceEstimate(): { minFactor: number; maxFactor: number } {
  return rules.generator.priceEstimate ?? { minFactor: 0.75, maxFactor: 1.35 };
}

export function getHypnoticTemplates(): HypnoticTemplates {
  return (
    rules.generator.hypnoticTemplates ?? {
      entry: 'Ищете {product}?',
      story: 'Однажды покупатель выбирал {product} и почти закрыл вкладку.',
      benefitsHeader: 'Что вы получите:',
      fear: 'Если описание останется общим — вы потеряете тех, кто уже готов купить.',
      relief: 'Читать удобно: короткие фразы, без сложных терминов.',
      question: 'Напишите «да» — пришлю детали?',
    }
  );
}

export function getNicheTemplates(): Record<string, NicheTemplate> {
  return rules.clientSearch.nicheTemplates;
}

export function getClientMessageLimits(): { avito: number; messenger: number } {
  return rules.clientSearch.limits ?? { avito: 500, messenger: 1000 };
}

export function getClientCopyTemplates(): ClientCopyTemplates {
  return (
    rules.clientSearch.copyTemplates ?? {
      entry: 'Здравствуйте! Я авитолог, заметил ваше объявление.',
      story: 'Однажды ко мне пришёл продавец с таким же объявлением.',
      benefits: 'Вы получите понятный разбор объявления.',
      fear: 'Если не исправить — потеряете просмотры.',
      relief: 'Это займёт 5 минут. Вам не нужно ничего делать — просто ответьте.',
      question: 'Ответьте «да» — пришлю разбор?',
    }
  );
}

export function getCompetitorRules(): CompetitorRules {
  return (
    rules.competitors ?? {
      stopWords: [],
      priceDeltaPercent: 10,
      keywordMinCount: 1,
      maxKeywords: 8,
      titleShorterBy: 12,
      minOffersForMedian: 3,
      maxRecommendations: 5,
      texts: {},
    }
  );
}

export function getParserRules(): ParserRules {
  return (
    rules.parser ?? {
      minWordLength: 3,
      sharedMinCount: 2,
      sharedMinRatio: 0.3,
      maxSharedWords: 15,
      maxMissingInTip: 8,
      maxSharedInTip: 5,
      maxRecommendations: 5,
      errors: {},
      texts: {},
    }
  );
}

/** Читает правила копирайтинга из knowledgeBase.copywriting.rules */
export function getCopywritingRules(): CopywritingRule[] {
  return kb.copywriting?.rules ?? [];
}

/** Возвращает пример правила по id (например 'enter-dialog', 'story-not-direct') */
export function getCopywritingRuleExample(id: string): string {
  const rule = getCopywritingRules().find((r) => r.id === id);
  return rule?.example ?? '';
}

export function fillRuleTemplate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(vars[key] ?? ''));
}
