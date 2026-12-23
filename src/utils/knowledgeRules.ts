import knowledgeBase from '../data/knowledgeBase.json';

export interface CopywritingRule {
  id: string;
  title: string;
  description: string;
  example: string;
}

export interface KnowledgeBaseData {
  sections: { id: string; title: string; items: { id: string; title: string; content: string; source?: string }[] }[];
  rules: Record<string, unknown>;
  copywriting?: { rules: CopywritingRule[] };
}

/** Читает правила копирайтинга из knowledgeBase.copywriting.rules */
export function getCopywritingRules(): CopywritingRule[] {
  const kb = knowledgeBase as KnowledgeBaseData;
  return kb.copywriting?.rules ?? [];
}

/** Возвращает пример правила по id (например 'enter-dialog', 'story-not-direct') */
export function getCopywritingRuleExample(id: string): string {
  const rule = getCopywritingRules().find((r) => r.id === id);
  return rule?.example ?? '';
}