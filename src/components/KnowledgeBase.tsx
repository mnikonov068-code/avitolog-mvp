// src/components/KnowledgeBase.tsx

import { useMemo, useState } from 'react';
import knowledgeBase from '../data/knowledgeBase.json';

interface KnowledgeItem {
  id: string;
  title: string;
  content: string;
  source: string;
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
];

export default function KnowledgeBase() {
  const [query, setQuery] = useState('');
  const [activeSection, setActiveSection] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  // Счётчики по разделам (с учётом текущего поиска)
  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    sections.forEach((section) => {
      if (!normalizedQuery) {
        counts[section.id] = section.items.length;
      } else {
        counts[section.id] = section.items.filter((item) => {
          const haystack = `${item.title} ${item.content} ${item.source}`.toLowerCase();
          return haystack.includes(normalizedQuery);
        }).length;
      }
    });
    return counts;
  }, [normalizedQuery]);

  const totalCount = useMemo(
    () => sections.reduce((sum, s) => sum + s.items.length, 0),
    []
  );

  const foundCount = useMemo(
    () => Object.values(sectionCounts).reduce((sum, n) => sum + n, 0),
    [sectionCounts]
  );

  // Фильтрация: сначала по разделу, затем по поиску
  const filteredSections = useMemo(() => {
    const bySection =
      activeSection === 'all'
        ? sections
        : sections.filter((s) => s.id === activeSection);

    if (!normalizedQuery) return bySection;

    return bySection
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          const haystack = `${item.title} ${item.content} ${item.source}`.toLowerCase();
          return haystack.includes(normalizedQuery);
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [activeSection, normalizedQuery]);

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
      {/* Поиск + фильтры */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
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

        <div className="mt-3 text-xs text-gray-500">
          {normalizedQuery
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