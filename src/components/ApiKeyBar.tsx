import { useState } from 'react';
import { DEFAULT_LLM_MODEL, getLlmKey, getLlmModel, getLlmProvider, setLlmKey, setLlmModel, setLlmProvider, type LlmProvider } from '../utils/llm';

export default function ApiKeyBar() {
  const [key, setKey] = useState(getLlmKey);
  const [provider, setProvider] = useState<LlmProvider>(getLlmProvider);
  const [model, setModel] = useState(getLlmModel);
  const [saved, setSaved] = useState(false);

  const save = () => {
    setLlmKey(key);
    setLlmProvider(provider);
    setLlmModel(model);
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 space-y-3">
      <h2 className="text-lg font-semibold text-gray-900">Ключ нейросети</h2>
      <p className="text-sm text-gray-600">Ключ хранится только в этом браузере. Аудит, генератор, поиск клиентов, автопоиск клиентов и отбор худших конкурентов отправляют запросы в выбранную модель Gemini. Бесплатный ключ Gemini можно взять в Google AI Studio.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setProvider('gemini')} className={`px-3 py-1.5 text-sm rounded-lg border ${provider === 'gemini' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700'}`}>Google Gemini</button>
        <button type="button" onClick={() => setProvider('openrouter')} className={`px-3 py-1.5 text-sm rounded-lg border ${provider === 'openrouter' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-700'}`}>OpenRouter</button>
      </div>
      <input
        type="password"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        placeholder={provider === 'openrouter' ? 'sk-or-...' : 'Ключ Google Gemini'}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
      />
      <label className="block text-sm text-gray-700">
        Модель
        <input
          type="text"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          placeholder={DEFAULT_LLM_MODEL}
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
      </label>
      <button type="button" onClick={save} className="px-4 py-2 text-sm rounded-lg bg-indigo-600 text-white">
        {saved ? 'Сохранено' : 'Сохранить ключ'}
      </button>
    </div>
  );
}
