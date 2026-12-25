// src/components/ClientSearchTool.tsx

import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  ClientCategory,
  ClientGoal,
  ClientProblem,
  ClientSearchInput,
  ContactChannel,
  NICHE_LABELS,
  NichePreset,
  TONE_LABELS,
  Tone,
} from '../utils/clientSearchLogic';
import { CLIENT_PROMPT, CLIENT_REPLY_PROMPT, askModel, parseModelJson } from '../utils/llm';

const STORAGE_KEY = 'avitolog_client_search_draft';
const HISTORY_KEY = 'avitolog_client_search_history';

interface SavedClientMessage {
  id: string;
  savedAt: string;
  channel: string;
  text: string;
}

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

const NICHE_OPTIONS: { value: NichePreset; label: string }[] = [
  { value: 'auto', label: 'Автозапчасти' },
  { value: 'realty', label: 'Недвижимость' },
  { value: 'services', label: 'Услуги' },
  { value: 'goods', label: 'Товары' },
  { value: 'other', label: 'Другое' },
];

const TONE_OPTIONS: { value: Tone; label: string }[] = [
  { value: 'friendly', label: 'Дружелюбный' },
  { value: 'expert', label: 'Экспертный' },
  { value: 'urgent', label: 'Срочный' },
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
  nichePreset: 'other',
  tone: 'friendly',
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

function loadHistory(): SavedClientMessage[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedClientMessage =>
          !!item &&
          typeof item.id === 'string' &&
          typeof item.savedAt === 'string' &&
          typeof item.channel === 'string' &&
          typeof item.text === 'string'
      )
      .slice(0, 10);
  } catch {
    return [];
  }
}

function channelLabel(channel: string) {
  return CHANNEL_OPTIONS.find((opt) => opt.value === channel)?.label ?? channel;
}

function formatSavedAt(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

type ClientSearchToolProps = {
  onNavigateToAudit?: () => void;
};

export default function ClientSearchTool(_props: ClientSearchToolProps) {
  const [input, setInput] = useState<ClientSearchInput>(() => loadDraft());
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [history, setHistory] = useState<SavedClientMessage[]>(() => loadHistory());
  const [openedText, setOpenedText] = useState<string | null>(null);
  const [historySaved, setHistorySaved] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
    } catch {
      // ignore
    }
  }, [input]);

  const [result, setResult] = useState<{ text: string; variants: string[]; labels: string[]; warnings: string[] }>({
    text: '',
    variants: [],
    labels: [],
    warnings: [],
  });
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [clientReply, setClientReply] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyError, setReplyError] = useState('');
  const [replyCopied, setReplyCopied] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    setApiError('');
    try {
      const text = await askModel(CLIENT_PROMPT, JSON.stringify(input));
      const data = parseModelJson<{ variants?: { label?: string; text?: string }[] }>(text);
      const variants = (data.variants ?? []).map((item) => item.text ?? '').filter(Boolean);
      setResult({
        text: variants[0] ?? '',
        variants,
        labels: (data.variants ?? []).map((item) => item.label || 'Вариант'),
        warnings: [],
      });
      setSelectedVariantIndex(0);
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Не удалось сгенерировать сообщения.');
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async () => {
    if (!clientReply.trim()) return;
    setReplyLoading(true);
    setReplyError('');
    try {
      const text = await askModel(
        CLIENT_REPLY_PROMPT,
        JSON.stringify({
          profile: input,
          previousMessage: displayedText,
          clientReply: clientReply.trim(),
        }),
      );
      const data = parseModelJson<{ reply?: string }>(text);
      setReplyText(data.reply?.trim() || '');
      if (!data.reply?.trim()) setReplyError('Нейросеть вернула пустой ответ.');
    } catch (error) {
      setReplyError(error instanceof Error ? error.message : 'Не удалось собрать ответ клиенту.');
    } finally {
      setReplyLoading(false);
    }
  };

  // При изменении входных данных сбрасываем выбор на первый вариант
  useEffect(() => {
    setSelectedVariantIndex(0);
    setOpenedText(null);
  }, [
    input.channel,
    input.tone,
    input.nichePreset,
    input.problems,
    input.category,
    input.clientAdText,
    input.clientName,
    input.myName,
    input.experience,
    input.niche,
    input.cases,
    input.contacts,
    input.goal,
  ]);

  const safeIndex = Math.min(selectedVariantIndex, Math.max(result.variants.length - 1, 0));
  const selectedText = result.variants[safeIndex] ?? result.text;
  const displayedText = openedText ?? selectedText;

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
      await navigator.clipboard.writeText(displayedText);
    } catch {
      // ignore
    }
  };

  const handleCopyReply = async () => {
    if (!replyText.trim()) return;
    try {
      await navigator.clipboard.writeText(replyText);
      setReplyCopied(true);
      window.setTimeout(() => setReplyCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    const blob = new Blob([displayedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'client-message.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const persistHistory = (items: SavedClientMessage[]) => {
    const next = items.slice(0, 10);
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSaveToHistory = () => {
    const textToSave = displayedText;
    if (!textToSave.trim()) return;
    const entry: SavedClientMessage = {
      id: crypto.randomUUID(),
      savedAt: new Date().toISOString(),
      channel: input.channel,
      text: textToSave,
    };
    persistHistory([entry, ...history]);
    setHistorySaved(true);
    window.setTimeout(() => setHistorySaved(false), 2000);
  };

  const handleOpenHistory = (text: string) => {
    setOpenedText(text);
    window.requestAnimationFrame(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const handleDeleteHistory = (id: string) => {
    persistHistory(history.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-6">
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

        {/* Новый блок: Ниша клиента */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="text-lg font-semibold mb-4">Ниша клиента</h3>
          <select
            value={input.nichePreset}
            onChange={(e) => update('nichePreset', e.target.value as NichePreset)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {NICHE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-gray-500" title="Шаблоны ниш хранятся в базе знаний и подставляются в первое сообщение">
            Влияет на нишевые формулировки в сообщении. Текст строится так: вход → история → выгоды → страх потери → вопрос.
          </p>
        </div>

        {/* Новый блок: Тон сообщения */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="text-lg font-semibold mb-4">Тон сообщения</h3>
          <div className="space-y-2">
            {TONE_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex items-center gap-2 text-sm text-gray-700"
              >
                <input
                  type="radio"
                  name="tone"
                  checked={input.tone === opt.value}
                  onChange={() => update('tone', opt.value)}
                />
                {opt.label}
              </label>
            ))}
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
          <h3 className="text-lg font-semibold mb-3">Варианты сообщения</h3>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="mb-3 px-4 py-2 text-sm rounded-lg bg-blue-600 text-white disabled:opacity-50 inline-flex items-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {loading ? 'Ждём ответ нейросети…' : 'Сгенерировать 3 сообщения'}
          </button>
          {apiError && <p className="mb-3 text-sm text-rose-700">{apiError}</p>}

          {result.warnings.length > 0 && (
            <div className="mb-3 rounded-lg bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm p-3 space-y-1">
              {result.warnings.map((w, i) => (
                <div key={i}>{w}</div>
              ))}
            </div>
          )}

          {result.variants.length === 0 ? (
            <div className="text-sm text-gray-500">
              Нажмите «Сгенерировать 3 сообщения» — нейросеть разберёт объявление и напишет дерзкий, экспертный и короткий вариант.
            </div>
          ) : (
            <div className="space-y-3">
              {result.variants.map((variant, index) => {
                const isSelected = index === safeIndex;
                return (
                  <div
                    key={index}
                    className={`rounded-lg border p-4 ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-gray-500">
                        {result.labels[index] || `Вариант ${index + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenedText(null);
                          setSelectedVariantIndex(index);
                        }}
                        className={`px-2.5 py-1 text-xs rounded-lg border ${
                          isSelected
                            ? 'border-blue-500 text-blue-700 bg-white'
                            : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {isSelected ? 'Выбран' : 'Выбрать'}
                      </button>
                    </div>
                    <div className="whitespace-pre-wrap text-sm text-gray-800">
                      {variant}
                    </div>
                    <div className="mt-2 text-xs text-gray-500">
                      Длина: {variant.length} знаков
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div ref={resultRef} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-3 gap-3">
            <h3 className="text-lg font-semibold">Выбранный вариант</h3>
            <div className="flex gap-2 flex-wrap justify-end">
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Скопировать
              </button>
              <button
                type="button"
                onClick={handleSaveToHistory}
                className="px-3 py-1.5 text-sm rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50"
              >
                {historySaved ? 'Сохранено' : 'Сохранить в историю'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="px-3 py-1.5 text-sm rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Скачать .txt
              </button>
            </div>
          </div>
          {openedText !== null && (
            <p className="mb-2 text-xs text-blue-700">Показан текст из истории</p>
          )}
          <div className="whitespace-pre-wrap text-sm text-gray-800 bg-gray-50 rounded-lg border border-gray-200 p-4 min-h-[160px]">
            {displayedText || 'Нет выбранного варианта.'}
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Длина: {displayedText.length} знаков
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="text-lg font-semibold mb-2">Клиент ответил</h3>
          <p className="mb-3 text-sm text-gray-500">
            Вставьте ответ клиента — нейросеть напишет следующее сообщение, которым ему ответить.
          </p>
          <textarea
            value={clientReply}
            onChange={(e) => setClientReply(e.target.value)}
            rows={4}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Например: А сколько это стоит и что именно вы сделаете?"
          />
          <button
            type="button"
            onClick={handleReply}
            disabled={replyLoading || !clientReply.trim()}
            className="mt-3 px-4 py-2 text-sm rounded-lg bg-blue-600 text-white disabled:opacity-50 inline-flex items-center gap-2"
          >
            {replyLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {replyLoading ? 'Ждём ответ нейросети…' : 'Сгенерировать ответ'}
          </button>
          {replyError && <p className="mt-3 text-sm text-rose-700">{replyError}</p>}
          {replyText && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2 gap-3">
                <span className="text-sm font-medium text-gray-700">Ответ клиенту</span>
                <button
                  type="button"
                  onClick={handleCopyReply}
                  className="px-3 py-1.5 text-sm rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50"
                >
                  {replyCopied ? 'Скопировано' : 'Скопировать'}
                </button>
              </div>
              <div className="whitespace-pre-wrap text-sm text-gray-800 bg-gray-50 rounded-lg border border-gray-200 p-4">
                {replyText}
              </div>
              <div className="mt-2 text-xs text-gray-500">Длина: {replyText.length} знаков</div>
            </div>
          )}
        </div>
      </div>
    </div>

    <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
      <h3 className="text-lg font-semibold mb-3">История сообщений</h3>
      {history.length === 0 ? (
        <p className="text-sm text-gray-500">Сохранённых сообщений пока нет. Соберите текст справа и нажмите «Сохранить в историю».</p>
      ) : (
        <ul className="space-y-3">
          {history.map((item) => {
            const preview = item.text.replace(/\s+/g, ' ').trim();
            const short = preview.length > 140 ? `${preview.slice(0, 140)}…` : preview;
            return (
              <li
                key={item.id}
                className="rounded-lg border border-gray-200 p-3 flex flex-col sm:flex-row sm:items-start gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mb-1">
                    <span className="font-medium text-gray-700">{channelLabel(item.channel)}</span>
                    <span>{formatSavedAt(item.savedAt)}</span>
                  </div>
                  <p className="text-sm text-gray-800">{short}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleOpenHistory(item.text)}
                    className="px-2.5 py-1 text-xs rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                  >
                    Открыть
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteHistory(item.id)}
                    className="px-2.5 py-1 text-xs rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    Удалить
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
    </div>
  );
}