// src/components/ParserTool.tsx

import { useMemo, useState } from 'react';
import { parseCompetitors, isError, ParsedCompetitors } from '../utils/parserLogic';
import { BarChart3, ExternalLink, AlertCircle } from 'lucide-react';

export default function ParserTool() {
  const [jsonText, setJsonText] = useState('');
  const [userTitle, setUserTitle] = useState('');
  const [result, setResult] = useState<ParsedCompetitors | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleParse = () => {
    setError(null);
    setResult(null);

    const parsed = parseCompetitors(jsonText, userTitle);

    if (isError(parsed)) {
      setError(parsed.error);
      return;
    }
    setResult(parsed);
  };

  const handleClear = () => {
    setJsonText('');
    setUserTitle('');
    setResult(null);
    setError(null);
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
              placeholder='[{"title":"iPhone 15 Pro 256GB","price":89900,"url":"https://..."}]'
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

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleParse}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center gap-1.5"
            >
              <BarChart3 className="w-4 h-4" />
              Разобрать
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
            >
              Очистить
            </button>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm p-3 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Результат */}
        <div className="space-y-4">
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
                        <th className="py-2 pr-3 font-medium">Цена</th>
                        <th className="py-2 font-medium">Ссылка</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.items.map((item, i) => (
                        <tr key={i} className="border-b border-gray-100 last:border-0">
                          <td className="py-2 pr-3 text-gray-800">{item.title}</td>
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
              Пока нет данных. Вставьте JSON из расширения и нажмите «Разобрать» —
              появятся медиана цен, частые слова конкурентов и рекомендации для вашего заголовка.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}