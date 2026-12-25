import knowledgeBase from '../data/knowledgeBase.json';
import { getAuditMatchers, getAuditThresholds } from './knowledgeRules';

interface KnowledgeItem {
  id: string;
  title: string;
  content: string;
  source?: string;
}

interface KnowledgeSection {
  id: string;
  title: string;
  items: KnowledgeItem[];
}

const sections = (knowledgeBase as { sections: KnowledgeSection[] }).sections;

const STOP = new Set(['для', 'это', 'как', 'что', 'или', 'при', 'без', 'над', 'под', 'про', 'ваш', 'ваша']);

export function getKnowledgeItem(sectionId: string, itemId: string): KnowledgeItem | undefined {
  return sections.find((section) => section.id === sectionId)?.items.find((item) => item.id === itemId);
}

export function knowledgeQuote(sectionId: string, itemId: string): string {
  const item = getKnowledgeItem(sectionId, itemId);
  if (!item) return '';
  return `${item.title}: ${item.content}`;
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .split(/[^a-zа-я0-9]+/i)
    .map((word) => word.trim())
    .filter((word) => word.length >= 3 && !STOP.has(word));
}

export function isGenericTitle(title: string): boolean {
  const lower = title.toLowerCase().trim();
  return getAuditMatchers().commonTitlePatterns.some((pattern) => new RegExp(pattern, 'i').test(lower));
}

export function titleHasSpecifics(title: string): boolean {
  const thresholds = getAuditThresholds();
  const tokens = tokenize(title);
  const hasMeasure = /\d/.test(title);
  return title.trim().length >= thresholds.titleMin && !isGenericTitle(title) && (hasMeasure || tokens.length >= 2);
}

export function sharedTitleTokens(title: string, description: string): string[] {
  const desc = new Set(tokenize(description));
  return [...new Set(tokenize(title))].filter((word) => desc.has(word));
}

export function countVoice(text: string): { you: number; me: number } {
  const lower = text.toLowerCase();
  const you = (lower.match(/\b(вы|вам|вас|ваш|ваша|ваше|ваши|вашего|вашей)\b/g) ?? []).length;
  const me = (lower.match(/\b(я|мне|меня|мой|моя|мое|мои|моего)\b/g) ?? []).length;
  return { you, me };
}

export function hasBuyerFocus(description: string): boolean {
  const { you, me } = countVoice(description);
  const lower = description.toLowerCase();
  const explicit = ['вы получите', 'вам подойдет', 'вам подойдёт', 'для вас', 'идеально для'].some((phrase) =>
    lower.includes(phrase.replace('ё', 'е')) || lower.includes(phrase),
  );
  return explicit || (you >= 3 && you >= me * 2);
}

export function hasPriceReason(description: string): boolean {
  const lower = description.toLowerCase();
  if (['в стоимость', 'в цену входит', 'что входит', 'цена включает'].some((phrase) => lower.includes(phrase))) return true;
  const talksAboutPrice = lower.includes('цен') || lower.includes('₽') || lower.includes('руб') || /\d/.test(lower);
  return lower.includes('потому что') && talksAboutPrice;
}

export function hasActionCta(text: string): boolean {
  const lower = text.toLowerCase();
  const actions = ['звоните', 'пишите', 'напишите', 'позвоните', 'свяжитесь', 'добавьте в избранное', 'оставьте заявку'];
  return actions.some((phrase) => lower.includes(phrase)) || text.trim().endsWith('?');
}

export interface StructureCheck {
  id: string;
  title: string;
  passed: boolean;
}

export function checkAdStructure(title: string, description: string): StructureCheck[] {
  const text = `${title}\n${description}`;
  const lower = text.toLowerCase();
  const blocks = [
    { id: 'block-1', passed: /[?]/.test(description.slice(0, 220)) || lower.includes('ищете') || lower.includes('боитесь') },
    { id: 'block-2', passed: hasActionCta(text) },
    { id: 'block-3', passed: sharedTitleTokens(title, description).length > 0 || description.trim().length >= 100 },
    { id: 'block-4', passed: hasBuyerFocus(description) },
    { id: 'block-5', passed: hasPriceReason(description) },
    { id: 'block-6', passed: ['бонус', 'подарок', 'бесплатн', 'в комплекте', 'избранное'].some((word) => lower.includes(word)) },
  ];
  return blocks.map((block) => ({
    ...block,
    title: getKnowledgeItem('ad-structure', block.id)?.title ?? block.id,
  }));
}

export function missingStructureTitles(title: string, description: string): string[] {
  return checkAdStructure(title, description).filter((block) => !block.passed).map((block) => block.title);
}
