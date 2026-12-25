// src/components/ParserTool.tsx

import { useMemo, useState } from 'react';
import { parseCompetitors, isError, ParsedCompetitors, CompetitorItem } from '../utils/parserLogic';
import { PARSER_WORST_PROMPT, askModel, parseModelJson } from '../utils/llm';
import { BarChart3, ExternalLink, AlertCircle, Loader2 } from 'lucide-react';

interface WorstListing extends CompetitorItem {
  reason: string;
  weakDescription: string;
}

export default function ParserTool() {
  const [jsonText, setJsonText] = useState('');
  const [userTitle, setUserTitle] = useState('');
  const [result, setResult] = useState<ParsedCompetitors | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [worst, setWorst] = useState<WorstListing[]>([]);
  const [worstLoading, setWorstLoading] = useState(false);
  const [worstError, setWorstError] = useState('');

  const handleParse = () => {
    setError(null);
    setResult(null);
    setWorst([]);
    setWorstError('');

    const parsed = parseCompetitors(jsonText, userTitle);

    if (isError(parsed)) {
      setError(parsed.error);
      return;
    }
    setResult(parsed);
    try {
      localStorage.setItem('avitolog-last-parser-json', jsonText);
    } catch {
      // ignore
    }
  };

  const handlePickWorst = async () => {
    setError(null);
    setWorstError('');
    setWorst([]);

    const parsed = parseCompetitors(jsonText, userTitle);
    if (isError(parsed)) {
      setError(parsed.error);
      return;
    }
    setResult(parsed);
    try {
      localStorage.setItem('avitolog-last-parser-json', jsonText);
    } catch {
      // ignore
    }
    setWorstLoading(true);
    try {
      const text = await askModel(
        PARSER_WORST_PROMPT,
        JSON.stringify({
          competitors: parsed.items.map((item, index) => ({ index, ...item })),
        }),
      );
      const data = parseModelJson<{ worst?: { index?: number; reason?: string; weakDescription?: string }[] }>(text);
      const picked = (data.worst ?? [])
        .map((entry) => {
          const item = typeof entry.index === 'number' ? parsed.items[entry.index] : undefined;
          if (!item) return null;
          return {
            ...item,
            reason: entry.reason?.trim() || 'Слабое объявление по правилам базы знаний.',
            weakDescription: entry.weakDescription?.trim() || item.description || item.title,
          };
        })
        .filter((item): item is WorstListing => item !== null);
      if (picked.length === 0) {
        setWorstError('Нейросеть не отметила худшие объявления. Попробуйте ещё раз.');
        return;
      }
      setWorst(picked);
    } catch (err) {
      setWorstError(err instanceof Error ? err.message : 'Не удалось отобрать худшие объявления.');
    } finally {
      setWorstLoading(false);
    }
  };

  const handleClear = () => {
    setJsonText('');
    setUserTitle('');
    setResult(null);
    setError(null);
    setWorst([]);
    setWorstError('');
  };

  const stats = useMemo(() => {
    if (!result) return null;
    return {
      count: result.items.length,
      median: result.median,
      min: result.min,
      max: result.max,
    };
  }, [result]);

  return (
    <div className="space-y-6">
      {/* Инструкция */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="text-lg font-semibold mb-3">Как собрать данные конкурентов</h3>
        <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
          <li>Установите расширение Avito Parser.</li>
          <li>Откройте страницу поиска Авито.</li>
          <li>Нажмите иконку расширения → «Собрать объявления».</li>
          <li>Нажмите «Скопировать JSON».</li>
          <li>Вставьте JSON сюда.</li>
        </ol>
      </div>

      {/* Форма */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 space-y-4">
          <div>
            <label className="block text-sm text-gray-700 mb-1">
              Вставьте JSON с данными конкурентов
            </label>
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={10}
              placeholder='[{"title":"iPhone 15 Pro 256GB","price":89900,"url":"https://...","description":"Продам телефон"}]'
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-1">
              Ваш заголовок (для сравнения)
            </label>
            <input
              type="text"
              value={userTitle}
              onChange={(e) => setUserTitle(e.target.value)}
              placeholder="Например: iPhone 15 Pro 256GB | Титан"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleParse}
              disabled={worstLoading}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <BarChart3 className="w-4 h-4" />
              Разобрать
            </button>
            <button
              type="button"
              onClick={handlePickWorst}
              disabled={worstLoading || !jsonText.trim()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-rose-600 text-white hover:bg-rose-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              {worstLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {worstLoading ? 'Ждём ответ нейросети…' : 'Отобрать худшие'}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
            >
              Очистить
            </button>
          </div>
          <p className="text-xs text-gray-500">
            «Отобрать худшие» отправляет JSON в бесплатную модель Gemini и показывает объявления со слабым заголовком и описанием. Нужен ключ из вкладки «База знаний».
          </p>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
          {worstError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{worstError}</span>
            </div>
          )}
        </div>

        {/* Результат */}
        <div className="space-y-4">
          {worst.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-rose-200 p-5">
              <h3 className="text-lg font-semibold mb-3">Худшие объявления ({worst.length})</h3>
              <div className="space-y-3">
                {worst.map((item, index) => (
                  <div key={`${item.url}-${index}`} className="rounded-lg border border-rose-100 bg-rose-50/60 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="font-medium text-gray-900">{item.title || 'Без заголовка'}</div>
                      <div className="text-sm whitespace-nowrap text-gray-700">
                        {item.price !== null ? `${item.price.toLocaleString('ru-RU')} ₽` : '—'}
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                      {item.description || 'В JSON нет описания — нейросеть оценила заголовок.'}
                    </p>
                    <p className="mt-2 text-sm text-rose-800">{item.reason}</p>
                    <p className="mt-1 text-xs text-gray-600">{item.weakDescription}</p>
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 text-sm text-blue-600 hover:underline inline-flex items-center gap-1"
                      >
                        Открыть
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {result && stats && (
            <>
              {/* Сводка */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <h3 className="text-lg font-semibold mb-3">Сводка по конкурентам</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs text-gray-500">Найдено</div>
                    <div className="text-lg font-semibold">{stats.count}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs text-gray-500">Медиана цен</div>
                    <div className="text-lg font-semibold">
                      {stats.median.toLocaleString('ru-RU')} ₽
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs text-gray-500">Минимум</div>
                    <div className="text-lg font-semibold">
                      {stats.min.toLocaleString('ru-RU')} ₽
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-xs text-gray-500">Максимум</div>
                    <div className="text-lg font-semibold">
                      {stats.max.toLocaleString('ru-RU')} ₽
                    </div>
                  </div>
                </div>
              </div>

              {/* Общие / пропущенные слова */}
              {(result.sharedWords.length > 0 ||
                result.missingKeywords.length > 0) && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                  <h3 className="text-lg font-semibold mb-3">Ключевые слова</h3>

                  {result.sharedWords.length > 0 && (
                    <div className="mb-3">
                      <div className="text-xs text-gray-500 mb-1">
                        Общие слова у конкурентов
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {result.sharedWords.map((w) => (
                          <span
                            key={w}
                            className="px-2 py-0.5 text-xs rounded-full bg-blue-50 text-blue-700 border border-blue-200"
                          >
                            {w}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {result.missingKeywords.length > 0 && (
                    <div>
                      <div className="text-xs text-gray-500 mb-1">
                        Есть у конкурентов, нет в вашем заголовке
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {result.missingKeywords.map((w) => (
                          <span
                            key={w}
                            className="px-2 py-0.5 text-xs rounded-full bg-orange-50 text-orange-700 border border-orange-200"
                          >
                            {w}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Рекомендации */}
              {result.recommendations.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                  <h3 className="text-lg font-semibold mb-3">Рекомендации</h3>
                  <ul className="space-y-2">
                    {result.recommendations.map((rec, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-sm text-gray-800"
                      >
                        <span className="font-medium">{i + 1}.</span>
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Таблица конкурентов */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <h3 className="text-lg font-semibold mb-3">
                  Конкуренты ({result.items.length})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500 border-b border-gray-200">
                        <th className="py-2 pr-3 font-medium">Заголовок</th>
                        <th className="py-2 pr-3 font-medium">Описание</th>
                        <th className="py-2 pr-3 font-medium">Цена</th>
                        <th className="py-2 font-medium">Ссылка</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.items.map((item, i) => (
                        <tr key={i} className="border-b border-gray-100 last:border-0">
                          <td className="py-2 pr-3 text-gray-800">{item.title}</td>
                          <td className="py-2 pr-3 text-gray-600">{item.description || '—'}</td>
                          <td className="py-2 pr-3 whitespace-nowrap">
                            {item.price !== null
                              ? `${item.price.toLocaleString('ru-RU')} ₽`
                              : '—'}
                          </td>
                          <td className="py-2">
                            {item.url ? (
                              <a
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline inline-flex items-center gap-1"
                              >
                                Открыть
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {!result && !error && (
            <div className="bg-white rounded-xl shadow-sm border border-dashed border-gray-300 p-5 text-sm text-gray-500">
              Пока нет данных. Вставьте JSON из расширения и нажмите «Разобрать» или «Отобрать худшие» —
              появятся медиана цен, частые слова конкурентов и слабые объявления.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}