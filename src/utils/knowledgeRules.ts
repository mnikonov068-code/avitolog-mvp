import knowledgeBase from '../data/knowledgeBase.json';

export interface AuditCriterion {
  id: string;
  title: string;
  description: string;
  recommendation: string;
  tip: string;
  priority: number;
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

interface KnowledgeRules {
  audit: { criteria: AuditCriterion[] };
  generator: {
    templates: DescriptionTemplate[];
    bannedPhrases: string[];
    toneRules: Record<string, GeneratorToneRule>;
  };
  clientSearch: {
    nicheTemplates: Record<string, NicheTemplate>;
    toneRules: Record<string, ClientToneRule>;
  };
}

const rules = (knowledgeBase as { rules: KnowledgeRules }).rules;

export function getAuditCriteria(): AuditCriterion[] {
  return rules.audit.criteria;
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

export function getNicheTemplates(): Record<string, NicheTemplate> {
  return rules.clientSearch.nicheTemplates;
}

export interface CopywritingRule {
  id: string;
  title: string;
  description: string;
  example: string;
}

/** Читает правила копирайтинга из knowledgeBase.copywriting.rules */
export function getCopywritingRules(): CopywritingRule[] {
  const kb = knowledgeBase as { copywriting?: { rules: CopywritingRule[] } };
  return kb.copywriting?.rules ?? [];
}

/** Возвращает пример правила по id (например 'enter-dialog', 'story-not-direct') */
export function getCopywritingRuleExample(id: string): string {
  const rule = getCopywritingRules().find((r) => r.id === id);
  return rule?.example ?? '';
}
