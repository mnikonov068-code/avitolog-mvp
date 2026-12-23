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

export default function KnowledgeBase() {
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    if (!normalizedQuery) return sections;
    return sections
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          const haystack = `${item.title} ${item.content} ${item.source}`.toLowerCase();
          return haystack.includes(normalizedQuery);
        }),
      }))
      .filter((section) => section.items.length > 0);
  }, [normalizedQuery]);

  const totalFound = filteredSections.reduce(
    (sum, section) => sum + section.items.length,
    0
  );

  const handleCopy = async (item: KnowledgeItem) => {
    try {
      await navigator.clipboard.writeText(`${item.title}\n\n${item.content}`);
      setCopiedId(item.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6">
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
        <div className="mt-2 text-xs text-gray-500">
          {normalizedQuery
            ? `Найдено материалов: ${totalFound}`
            : `Всего материалов: ${sections.reduce((s, sec) => s + sec.items.length, 0)}`}
        </div>
      </div>

      {filteredSections.length === 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center text-sm text-gray-500">
          По запросу «{query}» ничего не найдено. Попробуйте изменить формулировку.
        </div>
      )}

      {filteredSections.map((section) => (
        <div key={section.id} className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-800">{section.title}</h2>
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