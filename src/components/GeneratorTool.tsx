import { useEffect, useState } from 'react';
import { Sparkles, Copy, Check, Tag, FileText, DollarSign, Search, Lightbulb, Loader2 } from 'lucide-react';
import { GeneratorInput, GeneratedListing, ItemCondition, Tone } from '../utils/generatorLogic';
import { GENERATOR_PROMPT, askModel, parseModelJson } from '../utils/llm';

const TONE_OPTIONS: { value: Tone; label: string }[] = [
  { value: 'friendly', label: 'Дружелюбный' },
  { value: 'expert', label: 'Экспертный' },
  { value: 'urgent', label: 'Срочный' },
  { value: 'hypnotic', label: 'Гипнотическое письмо' },
];

export default function GeneratorTool() {
  const [input, setInput] = useState<GeneratorInput>({
    product: '',
    niche: '',
    utp: '',
    price: '',
    targetAudience: '',
    condition: 'new',
    tone: 'friendly',
  });

  const [result, setResult] = useState<GeneratedListing | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [selectedTitle, setSelectedTitle] = useState(0);
  const [selectedDesc, setSelectedDesc] = useState(0);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem('avitolog_generator_prefill');
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        product?: string;
        price?: string | number;
        utp?: string;
      };
      setInput((prev) => ({
        ...prev,
        product: parsed.product ?? prev.product,
        price: parsed.price !== undefined ? String(parsed.price) : prev.price,
        utp: parsed.utp ?? prev.utp,
      }));
      localStorage.removeItem('avitolog_generator_prefill');
    } catch {
      localStorage.removeItem('avitolog_generator_prefill');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = async () => {
    if (!input.product.trim() || !input.niche.trim()) {
      return;
    }
    setLoading(true);
    setApiError('');
    try {
      const text = await askModel(GENERATOR_PROMPT, JSON.stringify(input));
      const generated = parseModelJson<GeneratedListing>(text);
      setResult({
        titles: generated.titles ?? [],
        descriptions: generated.descriptions ?? [],
        priceArgument: generated.priceArgument ?? '',
        keywords: generated.keywords ?? [],
      });
      setSelectedTitle(0);
      setSelectedDesc(0);
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Не удалось сгенерировать объявление.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setInput({
      product: '',
      niche: '',
      utp: '',
      price: '',
      targetAudience: '',
      condition: 'new',
      tone: 'friendly',
    });
    setResult(null);
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const safeTitle = result ? Math.min(selectedTitle, result.titles.length - 1) : 0;
  const safeDesc = result ? Math.min(selectedDesc, result.descriptions.length - 1) : 0;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Sparkles className="w-7 h-7 text-purple-600" />
          Генератор объявлений
        </h2>
        <p className="text-gray-600 mt-1">
          Заполните данные о товаре — получите готовый заголовок, описание с CTA и аргументацию цены
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <Tag className="w-4 h-4 inline mr-1 text-gray-500" />
              Товар / Услуга <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={input.product}
              onChange={(e) => setInput({ ...input, product: e.target.value })}
              placeholder="Например: iPhone 15 Pro Max 256GB"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <Search className="w-4 h-4 inline mr-1 text-gray-500" />
              Ниша / Категория <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={input.niche}
              onChange={(e) => setInput({ ...input, niche: e.target.value })}
              placeholder="Например: Электроника, Смартфоны Apple"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <Lightbulb className="w-4 h-4 inline mr-1 text-gray-500" />
              Уникальное торговое предложение (УТП)
            </label>
            <input
              type="text"
              value={input.utp}
              onChange={(e) => setInput({ ...input, utp: e.target.value })}
              placeholder="Например: Гарантия 2 года, бесплатная гравировка, доставка за 1 день"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              <DollarSign className="w-4 h-4 inline mr-1 text-gray-500" />
              Цена (₽)
            </label>
            <input
              type="text"
              value={input.price}
              onChange={(e) => setInput({ ...input, price: e.target.value })}
              placeholder="Например: 120000"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Состояние товара
            </label>
            <div className="flex flex-wrap gap-2">
              {([
                ['new', 'Новое'],
                ['used', 'Б/у'],
                ['refurbished', 'Восстановленное'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setInput({ ...input, condition: id })}
                  className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                    input.condition === id
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-purple-300 hover:bg-purple-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Целевая аудитория
            </label>
            <input
              type="text"
              value={input.targetAudience}
              onChange={(e) => setInput({ ...input, targetAudience: e.target.value })}
              placeholder="Например: Молодые профессионалы 25-35 лет, ценящие статус и качество"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1" title="Гипнотическое письмо: вход → история → выгоды → страх потери → простой текст → вопрос в конце">
              Тон объявления
            </label>
            <div className="flex flex-wrap gap-2">
              {TONE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setInput({ ...input, tone: opt.value })}
                  className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                    input.tone === opt.value
                      ? 'bg-purple-600 text-white border-purple-600'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-purple-300 hover:bg-purple-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {input.tone === 'hypnotic' && (
              <p className="text-xs text-purple-700 mt-2">
                Гипнотический режим ведёт покупателя по шагам: зачем читать → история → выгоды → страх потери → вопрос в конце.
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-4">
            <button
              onClick={handleGenerate}
              disabled={loading || !input.product.trim() || !input.niche.trim()}
              className="px-6 py-2.5 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'Ждём ответ нейросети…' : 'Сгенерировать объявление'}
            </button>
            <button
              onClick={handleReset}
              className="px-6 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
            >
              Сбросить
            </button>
          </div>
          {apiError && <p className="text-sm text-rose-700">{apiError}</p>}
        </div>
      </div>

      {!result && (
        <div className="bg-white rounded-xl shadow-sm border border-dashed border-gray-300 p-6 text-sm text-gray-500">
          Укажите товар и нишу — генератор соберёт 5 заголовков, 3 описания, аргументацию цены и SEO-слова по правилам базы знаний.
        </div>
      )}

      {result && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Tag className="w-5 h-5 text-indigo-500" />
                Варианты заголовков
              </h3>
              <button
                onClick={() => copyToClipboard(result.titles[safeTitle], 'title')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                {copiedField === 'title' ? (
                  <><Check className="w-4 h-4 text-green-600" />Скопировано</>
                ) : (
                  <><Copy className="w-4 h-4" />Копировать</>
                )}
              </button>
            </div>

            <div className="space-y-2 mb-3">
              {result.titles.map((title, index) => (
                <div
                  key={index}
                  className={`w-full text-left p-3 rounded-lg border transition-all ${
                    safeTitle === index
                      ? 'border-purple-300 bg-purple-50 ring-1 ring-purple-200'
                      : 'border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      safeTitle === index ? 'bg-purple-200 text-purple-800' : 'bg-gray-200 text-gray-600'
                    }`}>
                      #{index + 1}
                    </span>
                    <span className="text-sm font-medium text-gray-800 flex-1">{title}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedTitle(index)}
                      className={`shrink-0 px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                        safeTitle === index
                          ? 'bg-purple-600 text-white'
                          : 'bg-white text-purple-700 border border-purple-200 hover:bg-purple-100'
                      }`}
                    >
                      Выбрать
                    </button>
                  </div>
                  <span className="text-xs text-gray-500 mt-1 ml-8 block">{title.length} символов</span>
                </div>
              ))}
            </div>

            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-purple-700 mb-1">Заголовок</p>
              <p className="text-sm font-medium text-purple-900">{result.titles[safeTitle]}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-green-500" />
                Варианты описания
              </h3>
              <button
                onClick={() => copyToClipboard(result.descriptions[safeDesc], 'description')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                {copiedField === 'description' ? (
                  <><Check className="w-4 h-4 text-green-600" />Скопировано</>
                ) : (
                  <><Copy className="w-4 h-4" />Копировать</>
                )}
              </button>
            </div>

            <div className="space-y-2 mb-3">
              {result.descriptions.map((desc, index) => (
                <div
                  key={index}
                  className={`w-full text-left p-3 rounded-lg border transition-all ${
                    safeDesc === index
                      ? 'border-green-300 bg-green-50 ring-1 ring-green-200'
                      : 'border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      safeDesc === index ? 'bg-green-200 text-green-800' : 'bg-gray-200 text-gray-600'
                    }`}>
                      Вариант {index + 1}
                    </span>
                    <span className="text-xs text-gray-500">{desc.length} знаков</span>
                    <button
                      type="button"
                      onClick={() => setSelectedDesc(index)}
                      className={`ml-auto shrink-0 px-3 py-1 text-xs font-medium rounded-lg transition-colors ${
                        safeDesc === index
                          ? 'bg-green-600 text-white'
                          : 'bg-white text-green-700 border border-green-200 hover:bg-green-100'
                      }`}
                    >
                      {safeDesc === index ? 'Выбран' : 'Выбрать'}
                    </button>
                  </div>
                  <pre className="text-xs text-gray-800 whitespace-pre-wrap font-sans leading-relaxed">
                    {desc}
                  </pre>
                </div>
              ))}
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-green-700 mb-1">Описание</p>
              <pre className="text-sm text-green-900 whitespace-pre-wrap font-sans leading-relaxed">
                {result.descriptions[safeDesc]}
              </pre>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-yellow-500" />
                Аргументация цены
              </h3>
              <button
                onClick={() => copyToClipboard(result.priceArgument, 'price')}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                {copiedField === 'price' ? (
                  <><Check className="w-4 h-4 text-green-600" />Скопировано</>
                ) : (
                  <><Copy className="w-4 h-4" />Копировать</>
                )}
              </button>
            </div>
            <pre className="text-sm text-gray-800 bg-gray-50 p-4 rounded-lg whitespace-pre-wrap font-sans leading-relaxed border border-gray-100">
              {result.priceArgument}
            </pre>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-3">
              <Search className="w-5 h-5 text-blue-500" />
              Ключевые слова для SEO
            </h3>
            <div className="flex flex-wrap gap-2">
              {result.keywords.map((keyword, index) => (
                <span
                  key={index}
                  className="px-3 py-1.5 bg-blue-50 text-blue-700 text-sm rounded-full border border-blue-200 hover:bg-blue-100 transition-colors cursor-default"
                >
                  {keyword}
                </span>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-3">
              💡 Используйте эти слова в заголовке и описании для лучшего ранжирования в поиске Авито
            </p>
          </div>
        </div>
      )}
    </div>
  );
}