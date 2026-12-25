// src/components/KnowledgeBase.tsx

import { useMemo, useState } from 'react';
import knowledgeBase from '../data/knowledgeBase.json';
import ApiKeyBar from './ApiKeyBar';

interface KnowledgeItem {
  id: string;
  title: string;
  content: string;
  source: string;
  tags?: string[];
  modules?: string[];
}

interface KnowledgeSection {
  id: string;
  title: string;
  items: KnowledgeItem[];
}

const sections = (knowledgeBase as { sections: KnowledgeSection[] }).sections;

const SECTION_FILTERS: { id: string; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'checklist', label: 'Чек-лист' },
  { id: 'lesson-2', label: 'Урок 2' },
  { id: 'lesson-3', label: 'Урок 3' },
  { id: 'lesson-4', label: 'Урок 4' },
  { id: 'lesson-6', label: 'Урок 6' },
  { id: 'ad-structure', label: 'Структура объявления' },
  { id: 'copywriting', label: 'Копирайтинг' },
];

const MODULE_BUTTONS: { id: string; label: string }[] = [
  { id: 'audit', label: 'Открыть аудит' },
  { id: 'generator', label: 'Открыть генератор' },
  { id: 'client-search', label: 'Открыть поиск клиентов' },
];

interface KnowledgeBaseProps {
  onNavigateToAudit?: () => void;
  onNavigateToGenerator?: () => void;
  onNavigateToClientSearch?: () => void;
}

function itemMatchesQuery(item: KnowledgeItem, normalizedQuery: string) {
  if (!normalizedQuery) return true;
  const haystack = `${item.title} ${item.content} ${item.source} ${(item.tags ?? []).join(' ')}`.toLowerCase();
  return haystack.includes(normalizedQuery);
}

export default function KnowledgeBase({
  onNavigateToAudit,
  onNavigateToGenerator,
  onNavigateToClientSearch,
}: KnowledgeBaseProps) {
  const [query, setQuery] = useState('');
  const [activeSection, setActiveSection] = useState<string>('all');
  const [activeTag, setActiveTag] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const allTags = useMemo(() => {
    const tags = new Set<string>();
    sections.forEach((section) => {
      section.items.forEach((item) => item.tags?.forEach((tag) => tags.add(tag)));
    });
    return Array.from(tags).sort((a, b) => a.localeCompare(b, 'ru'));
  }, []);

  const matchesItem = (item: KnowledgeItem) => {
    if (activeTag !== 'all' && !(item.tags ?? []).includes(activeTag)) return false;
    return itemMatchesQuery(item, normalizedQuery);
  };

  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    sections.forEach((section) => {
      counts[section.id] = section.items.filter((item) => matchesItem(item)).length;
    });
    return counts;
    // matchesItem depends on the filters below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalizedQuery, activeTag]);

  const totalCount = useMemo(
    () => sections.reduce((sum, s) => sum + s.items.length, 0),
    []
  );

  const foundCount = useMemo(
    () => Object.values(sectionCounts).reduce((sum, n) => sum + n, 0),
    [sectionCounts]
  );

  const filteredSections = useMemo(() => {
    const bySection =
      activeSection === 'all'
        ? sections
        : sections.filter((s) => s.id === activeSection);

    return bySection
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => matchesItem(item)),
      }))
      .filter((section) => section.items.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection, normalizedQuery, activeTag]);

  const openModule = (moduleId: string) => {
    if (moduleId === 'audit') onNavigateToAudit?.();
    if (moduleId === 'generator') onNavigateToGenerator?.();
    if (moduleId === 'client-search') onNavigateToClientSearch?.();
  };

  const handleCopy = async (item: KnowledgeItem) => {
    try {
      await navigator.clipboard.writeText(`${item.title}\n\n${item.content}`);
      setCopiedId(item.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <ApiKeyBar />
      {/* Поиск + фильтры */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <p className="text-sm text-gray-600 mb-4">
          Аудит, генератор, сравнение конкурентов, парсинг и поиск клиентов берут правила из этих карточек: чек-лист, структура из 6 блоков и копирайтинг.
        </p>
        <label className="block text-sm text-gray-700 mb-2">
          Поиск по базе знаний
        </label>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Например: заголовок, цена, фото, CTA..."
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="mt-4 flex flex-wrap gap-2">
          {SECTION_FILTERS.map((filter) => {
            const isActive = activeSection === filter.id;
            const count =
              filter.id === 'all'
                ? normalizedQuery
                  ? foundCount
                  : totalCount
                : sectionCounts[filter.id] ?? 0;
            return (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveSection(filter.id)}
                className={`px-3 py-1.5 text-sm rounded-lg border transition-colors flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                }`}
              >
                {filter.label}
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTag('all')}
            className={`px-2.5 py-1 text-xs rounded-full border ${
              activeTag === 'all'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
            }`}
          >
            Все теги
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setActiveTag(tag)}
              className={`px-2.5 py-1 text-xs rounded-full border ${
                activeTag === tag
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="mt-3 text-xs text-gray-500">
          {normalizedQuery || activeTag !== 'all'
            ? `Найдено материалов: ${foundCount}`
            : `Всего материалов: ${totalCount}`}
        </div>
      </div>

      {filteredSections.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center text-sm text-gray-500">
          {normalizedQuery
            ? `По запросу «${query}» ничего не найдено. Попробуйте изменить формулировку.`
            : 'В этом разделе пока нет материалов.'}
        </div>
      )}

      {filteredSections.map((section) => (
        <div key={section.id} className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-800">
            {section.title}
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({section.items.length})
            </span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {section.items.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex flex-col"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-base font-semibold text-gray-900">
                    {item.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="shrink-0 px-2.5 py-1 text-xs rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    {copiedId === item.id ? 'Скопировано' : 'Скопировать'}
                  </button>
                </div>
                <p className="text-sm text-gray-700 whitespace-pre-wrap flex-1">
                  {item.content}
                </p>
                {(item.modules ?? []).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {MODULE_BUTTONS.filter((action) => item.modules?.includes(action.id)).map((action) => (
                      <button
                        key={action.id}
                        type="button"
                        onClick={() => openModule(action.id)}
                        className="px-2.5 py-1 text-xs rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                )}
                {(item.tags ?? []).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.tags?.map((tag) => (
                      <span key={tag} className="px-2 py-0.5 text-[11px] rounded-full bg-gray-100 text-gray-600">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500">
                  Источник: {item.source}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}