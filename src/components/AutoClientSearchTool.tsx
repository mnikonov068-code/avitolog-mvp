import { useState } from 'react';
import { ExternalLink, Loader2, Search, Copy } from 'lucide-react';
import { parseCompetitors, isError, CompetitorItem } from '../utils/parserLogic';
import { AUTO_CLIENT_PROMPT, askModel, parseModelJson } from '../utils/llm';

const LAST_JSON_KEY = 'avitolog-last-parser-json';

type ClientKind = 'both' | 'business' | 'performer';

interface ReadyClient extends CompetitorItem {
  clientType: string;
  problems: string[];
  whyFit: string;
  message: string;
}

const KIND_OPTIONS: { value: ClientKind; label: string }[] = [
  { value: 'both', label: 'Крупный бизнес и исполнители' },
  { value: 'business', label: 'Только крупный бизнес' },
  { value: 'performer', label: 'Только исполнители' },
];

export default function AutoClientSearchTool() {
  const [jsonText, setJsonText] = useState('');
  const [niche, setNiche] = useState('');
  const [requirements, setRequirements] = useState('');
  const [kind, setKind] = useState<ClientKind>('both');
  const [clients, setClients] = useState<ReadyClient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const loadLastJson = () => {
    const saved = localStorage.getItem(LAST_JSON_KEY) ?? '';
    if (!saved.trim()) {
      setError('Сначала соберите объявления во вкладке «Парсинг» или вставьте JSON.');
      return;
    }
    setJsonText(saved);
    setError('');
  };

  const handleSearch = async () => {
    setError('');
    setClients([]);
    const parsed = parseCompetitors(jsonText);
    if (isError(parsed)) {
      setError(parsed.error);
      return;
    }

    setLoading(true);
    try {
      const text = await askModel(
        AUTO_CLIENT_PROMPT,
        JSON.stringify({
          niche,
          requirements,
          clientKind: kind,
          listings: parsed.items.map((item, index) => ({ index, ...item })),
        }),
      );
      const data = parseModelJson<{
        clients?: { index?: number; clientType?: string; problems?: string[]; whyFit?: string; message?: string }[];
      }>(text);
      const ready = (data.clients ?? [])
        .map((entry) => {
          const item = typeof entry.index === 'number' ? parsed.items[entry.index] : undefined;
          if (!item || !item.url) return null;
          return {
            ...item,
            clientType: entry.clientType?.trim() || 'клиент',
            problems: (entry.problems ?? []).map((problem) => problem.trim()).filter(Boolean),
            whyFit: entry.whyFit?.trim() || '',
            message: entry.message?.trim() || '',
          };
        })
        .filter((item): item is ReadyClient => item !== null);

      if (ready.length === 0) {
        setError('Нейросеть не нашла подходящих клиентов в этом списке. Соберите другую выдачу Авито или ослабьте требования.');
        return;
      }
      setClients(ready);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось найти клиентов.');
    } finally {
      setLoading(false);
    }
  };

  const copyMessage = async (index: number, message: string) => {
    if (!message.trim()) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="text-lg font-semibold mb-3">Как найти клиентов на Авито</h3>
        <ol className="list-decimal list-inside space-y-1 text-sm text-gray-700">
          <li>Откройте поиск Авито по нужной нише и городу.</li>
          <li>В расширении Avito Parser нажмите «Собрать объявления» и скопируйте JSON.</li>
          <li>Вставьте JSON сюда, укажите кого искать и нажмите «Найти клиентов».</li>
        </ol>
        <p className="mt-3 text-sm text-gray-500">
          Нейросеть отберёт крупный бизнес или исполнителей со слабым описанием и даст ссылку на объявление.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 space-y-4">
          <div>
            <label className="block text-sm text-gray-700 mb-1">Кого искать</label>
            <div className="space-y-2">
              {KIND_OPTIONS.map((option) => (
                <label key={option.value} className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="radio"
                    name="client-kind"
                    checked={kind === option.value}
                    onChange={() => setKind(option.value)}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-1">Ниша</label>
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Например: ремонт квартир, автосервис, мебель"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-1">Дополнительные требования</label>
            <textarea
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              rows={3}
              placeholder="Например: только Москва, описание короче 300 знаков, есть цена"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-1">JSON с объявлениями Авито</label>
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={10}
              placeholder='[{"title":"...","price":15000,"url":"https://www.avito.ru/...","description":"...","sellerType":"Компания"}]'
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSearch}
              disabled={loading || !jsonText.trim()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 inline-flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              {loading ? 'Ждём ответ нейросети…' : 'Найти клиентов'}
            </button>
            <button
              type="button"
              onClick={loadLastJson}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              Взять JSON из парсинга
            </button>
          </div>

          {error && <div className="rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm p-3">{error}</div>}
        </div>

        <div className="space-y-3">
          {clients.length === 0 ? (
            <div className="bg-white rounded-xl shadow-sm border border-dashed border-gray-300 p-5 text-sm text-gray-500">
              Здесь появятся готовые клиенты: тип продавца, проблемы описания, ссылка на объявление и текст первого сообщения.
            </div>
          ) : (
            clients.map((client, index) => (
              <div key={`${client.url}-${index}`} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-blue-700 mb-1">{client.clientType}</div>
                    <h3 className="font-semibold text-gray-900">{client.title || 'Без заголовка'}</h3>
                  </div>
                  <div className="text-sm whitespace-nowrap text-gray-700">
                    {client.price !== null ? `${client.price.toLocaleString('ru-RU')} ₽` : '—'}
                  </div>
                </div>
                {(client.seller || client.sellerType) && (
                  <p className="mt-1 text-xs text-gray-500">
                    {[client.seller, client.sellerType].filter(Boolean).join(' · ')}
                  </p>
                )}
                <p className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                  {client.description || 'Описание в объявлении пустое.'}
                </p>
                {client.whyFit && <p className="mt-2 text-sm text-gray-800">{client.whyFit}</p>}
                {client.problems.length > 0 && (
                  <ul className="mt-2 list-disc list-inside text-sm text-rose-800 space-y-1">
                    {client.problems.map((problem) => (
                      <li key={problem}>{problem}</li>
                    ))}
                  </ul>
                )}
                {client.message && (
                  <div className="mt-3 rounded-lg bg-gray-50 border border-gray-200 p-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-medium text-gray-500">Первое сообщение</span>
                      <button
                        type="button"
                        onClick={() => copyMessage(index, client.message)}
                        className="px-2.5 py-1 text-xs rounded-lg border border-blue-200 text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        {copiedIndex === index ? 'Скопировано' : 'Скопировать'}
                      </button>
                    </div>
                    <p className="text-sm text-gray-800 whitespace-pre-wrap">{client.message}</p>
                  </div>
                )}
                <a
                  href={client.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-sm text-blue-600 hover:underline"
                >
                  Открыть объявление и написать
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
