// src/components/ClientSearchTool.tsx

import { useEffect, useMemo, useState } from 'react';
import {
  ClientCategory,
  ClientGoal,
  ClientProblem,
  ClientSearchInput,
  ContactChannel,
  generateClientMessage,
} from '../utils/clientSearchLogic';

const STORAGE_KEY = 'avitolog_client_search_draft';

const PROBLEM_OPTIONS: { value: ClientProblem; label: string }[] = [
  { value: 'bad-title', label: 'Плохой заголовок' },
  { value: 'no-photo', label: 'Нет фото' },
  { value: 'no-price', label: 'Нет цены' },
  { value: 'no-cta', label: 'Нет CTA' },
  { value: 'no-benefits', label: 'Нет выгод' },
  { value: 'no-price-argument', label: 'Нет аргументации цены' },
];

const CHANNEL_OPTIONS: { value: ContactChannel; label: string }[] = [
  { value: 'avito', label: 'Авито-сообщение' },
  { value: 'messenger', label: 'Telegram/WhatsApp' },
  { value: 'call', label: 'Звонок' },
];

const GOAL_OPTIONS: { value: ClientGoal; label: string }[] = [
  { value: 'free-audit', label: 'Бесплатный аудит' },
  { value: 'consultation', label: 'Консультация' },
  { value: 'promotion', label: 'Услуги продвижения' },
  { value: 'acquaintance', label: 'Знакомство' },
];

const DEFAULT_INPUT: ClientSearchInput = {
  myName: '',
  experience: 0,
  niche: '',
  cases: '',
  contacts: '',
  clientAdText: '',
  category: 'товар',
  problems: [],
  clientName: '',
  channel: 'avito',
  goal: 'free-audit',
};

function loadDraft(): ClientSearchInput {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_INPUT;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_INPUT, ...parsed };
  } catch {
    return DEFAULT_INPUT;
  }
}

interface ClientSearchToolProps {
  onNavigateToAudit?: () => void;
}

export default function ClientSearchTool({ onNavigateToAudit }: ClientSearchToolProps) {
  const [input, setInput] = useState<ClientSearchInput>(() => loadDraft());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
    } catch {
      // ignore storage errors
    }
  }, [input]);

  const result = useMemo(() => generateClientMessage(input), [input]);

  const update = <K extends keyof ClientSearchInput>(
    key: K,
    value: ClientSearchInput[K]
  ) => {
    setInput((prev) => ({ ...prev, [key]: value }));
  };

  const toggleProblem = (problem: ClientProblem) => {
    setInput((prev) => {
      const exists = prev.problems.includes(problem);
      return {
        ...prev,
        problems: exists
          ? prev.problems.filter((p) => p !== problem)
          : [...prev.problems, problem],
      };
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.text);
    } catch {
      // fallback: ignore
    }
  };

  const handleDownload = () => {
    const blob = new Blob([result.text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'client-message.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleGoToAudit = () => {
    localStorage.setItem(
      'avitolog_audit_prefill',
      JSON.stringify({ description: input.clientAdText })
    );
    onNavigateToAudit?.();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Левая колонка — форма */}
      <div className="space-y-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="text-lg font-semibold mb-4">О тебе (авитолог)</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm text-gray-700 mb-1">Имя</label>
              <input
                type="text"
                value={input.myName}
                onChange={(e) => update('myName', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Иван"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Опыт (лет)</label>
              <input
                type="number"
                min={0}
                value={input.experience}
                onChange={(e) => update('experience', Number(e.target.value))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="3"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                Специализация / ниша
              </label>
              <input
                type="text"
                value={input.niche}
                onChange={(e) => update('niche', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="автозапчасти"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                Кейсы (1–2 примера результатов)
              </label>
              <textarea
                value={input.cases}
                onChange={(e) => update('cases', e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Поднял просмотры в 3 раза на 2 недели"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                Контакты (телефон или Telegram)
              </label>
              <input
                type="text"
                value={input.contacts}
                onChange={(e) => update('contacts', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="@ivan или +7..."
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="text-lg font-semibold mb-4">О клиенте (продавец)</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                Текст объявления клиента
              </label>
              <textarea
                value={input.clientAdText}
                onChange={(e) => update('clientAdText', e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Вставьте текст объявления..."
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Категория</label>
              <select
                value={input.category}
                onChange={(e) => update('category', e.target.value as ClientCategory)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="товар">Товар</option>
                <option value="услуга">Услуга</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">
                Что не так с объявлением
              </label>
              <div className="space-y-1">
                {PROBLEM_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="flex items-center gap-2 text-sm text-gray-700"
                  >
                    <input
                      type="checkbox"
                      checked={input.problems.includes(opt.value)}
                      onChange={() => toggleProblem(opt.value)}
                      className="rounded border-gray-300"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">
                Имя клиента (необязательно)
              </label>
              <input
                type="text"
                value={input.clientName}
                onChange={(e) => update('clientName', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Алексей"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="text-lg font-semibold mb-4">Канал связи</h3>
          <div className="space-y-2">
            {CHANNEL_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex items-center gap-2 text-sm text-gray-700"
              >
                <input
                  type="radio"
                  name="channel"
                  checked={input.channel === opt.value}
                  onChange={() => update('channel', opt.value)}
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="text-lg font-semibold mb-4">Цель</h3>
          <div className="space-y-2">
            {GOAL_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex items-center gap-2 text-sm text-gray-700"
              >
                <input
                  type="radio"
                  name="goal"
                  checked={input.goal === opt.value}
                  onChange={() => update('goal', opt.value)}
                />
                {opt.label}
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Правая колонка — результат */}
      <div className="space-y-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-lg font-semibold">Готовый текст</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Скопировать
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Скачать .txt
              </button>
              <button
                type="button"
                onClick={handleGoToAudit}
                className="px-3 py-1.5 text-sm rounded-lg bg-green-600 text-white hover:bg-green-700"
              >
                Проверить объявление клиента
              </button>
            </div>
          </div>

          {result.warnings.length > 0 && (
            <div className="mb-3 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm p-3 space-y-1">
              {result.warnings.map((w, i) => (
                <div key={i}>{w}</div>
              ))}
            </div>
          )}

          <div className="whitespace-pre-wrap text-sm text-gray-800 bg-gray-50 rounded-lg border border-gray-200 p-4 min-h-[200px]">
            {result.text || 'Заполните форму — здесь появится готовый текст.'}
          </div>

          <div className="mt-2 text-xs text-gray-500">
            Длина: {result.text.length} знаков
          </div>
        </div>
      </div>
    </div>
  );
}