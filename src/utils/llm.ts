import knowledgeBase from '../data/knowledgeBase.json';

const KEY_STORAGE = 'avitolog-llm-key';
const PROVIDER_STORAGE = 'avitolog-llm-provider';
const MODEL_STORAGE = 'avitolog-llm-model';

export const DEFAULT_LLM_MODEL = 'gemini-3.5-flash-lite';

export type LlmProvider = 'gemini' | 'openrouter';

export function getLlmKey(): string {
  return localStorage.getItem(KEY_STORAGE)?.trim() ?? '';
}

export function setLlmKey(value: string): void {
  localStorage.setItem(KEY_STORAGE, value.trim());
}

export function getLlmProvider(): LlmProvider {
  const saved = localStorage.getItem(PROVIDER_STORAGE);
  if (saved === 'gemini' || saved === 'openrouter') return saved;
  return getLlmKey().startsWith('sk-or-') ? 'openrouter' : 'gemini';
}

export function setLlmProvider(value: LlmProvider): void {
  localStorage.setItem(PROVIDER_STORAGE, value);
}

export function getLlmModel(): string {
  return localStorage.getItem(MODEL_STORAGE)?.trim() || DEFAULT_LLM_MODEL;
}

export function setLlmModel(value: string): void {
  localStorage.setItem(MODEL_STORAGE, value.trim() || DEFAULT_LLM_MODEL);
}

function geminiModelId(model: string): string {
  return model.replace(/^google\//, '');
}

function openRouterModelId(model: string): string {
  return model.startsWith('google/') ? model : `google/${model}`;
}

export function knowledgePrompt(): string {
  return JSON.stringify(knowledgeBase);
}

export class LlmError extends Error {}

function explainHttp(status: number, body: string): string {
  if (status === 401 || status === 403) return 'Ключ API неверный или доступ запрещён. Проверьте ключ во вкладке «База знаний».';
  if (status === 429) return 'Закончился лимит запросов. Подождите и повторите.';
  if (status === 400) return `Запрос отклонён API: ${body.slice(0, 180)}`;
  return `Ошибка API (${status}). ${body.slice(0, 180)}`;
}

export async function askModel(taskPrompt: string, userPayload: string): Promise<string> {
  const key = getLlmKey();
  if (!key) throw new LlmError('Введите API-ключ во вкладке «База знаний».');

  const system = `${taskPrompt}\n\nАктуальная база знаний приложения. Опирайся только на неё и на данные пользователя. Не выдумывай факты о товаре.\n${knowledgePrompt()}`;
  const provider = getLlmProvider();
  const model = getLlmModel();

  const response = provider === 'openrouter'
    ? await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: openRouterModelId(model),
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: userPayload },
          ],
          response_format: { type: 'json_object' },
        }),
      })
    : await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModelId(model))}:generateContent?key=${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: userPayload }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      });

  const raw = await response.text();
  if (!response.ok) throw new LlmError(explainHttp(response.status, raw));

  try {
    const data = JSON.parse(raw) as {
      choices?: { message?: { content?: string } }[];
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = provider === 'openrouter'
      ? data.choices?.[0]?.message?.content
      : data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('');
    if (!text?.trim()) throw new LlmError('Нейросеть вернула пустой ответ.');
    return text;
  } catch (error) {
    if (error instanceof LlmError) throw error;
    throw new LlmError('Не удалось разобрать ответ API.');
  }
}

export function parseModelJson<T>(text: string): T {
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new LlmError('Нейросеть вернула ответ не в формате JSON.');
  }
}

export const AUDIT_PROMPT = `Ты авитолог. Сравни объявление клиента с текстами конкурентов.
Найди конкретные пробелы в заголовке, оффере, структуре и призыве к действию.
Опирайся на правила базы знаний: чек-лист, структура из 6 блоков и копирайтинг.
Предложи уникальные правки именно для этого объявления, без общих фраз.
Верни JSON:
{"grade":"A|B|C|D|F","summary":"...","results":[{"criterion":"...","passed":true,"recommendation":"...","evidence":"...","source":"..."}],"competitor":{"priceVerdict":"...","sharedWords":["..."],"missingKeywords":["..."],"recommendations":["..."]}}
В results должно быть 9 пунктов чек-листа из базы знаний.`;

export const GENERATOR_PROMPT = `Ты авитолог. Собери уникальное продающее объявление под нишу, цену и УТП.
Используй формулы из базы знаний: структура из 6 блоков и правила копирайтинга.
Не используй шаблонные фразы вроде «лучшее предложение» и «для всех».
Верни JSON:
{"titles":["...","...","..."],"descriptions":["...","...","..."],"priceArgument":"...","keywords":["..."]}`;

export const CLIENT_PROMPT = `Ты авитолог. По тексту объявления клиента найди реальные слабые места.
Сгенерируй 3 разных сообщения: дерзкое, экспертное и короткое через боль.
Без шаблонных фраз и без выдуманных кейсов, если пользователь их не дал.
Соблюдай лимит канала: Авито до 500 знаков, мессенджер до 1000.
Верни JSON:
{"variants":[{"label":"Дерзкое","text":"..."},{"label":"Экспертное","text":"..."},{"label":"Короткое через боль","text":"..."}]}`;

export const PARSER_WORST_PROMPT = `Ты авитолог. Из списка конкурентов отбери худшие объявления.
Смотри заголовок и описание. Худшие — слабый или общий заголовок, пустое, короткое или шаблонное описание, нет выгод, нет понятной цены, нет призыва к действию.
Опирайся на правила базы знаний. Не выдумывай объявления и тексты, которых нет во входных данных.
Верни JSON:
{"worst":[{"index":0,"reason":"почему это объявление слабое","weakDescription":"какая именно слабость в описании или заголовке"}]}
Бери index из входного списка. Отбери до 8 самых слабых. Если объявлений меньше трёх, верни все слабые, которые реально есть.`;

export const AUTO_CLIENT_PROMPT = `Ты авитолог. Из объявлений Авито отбери готовых клиентов для услуг продвижения.
Подходят только продавцы из требований пользователя: крупный бизнес или исполнитель услуг.
У выбранного клиента должны быть проблемы с описанием или заголовком: пустой, короткий, шаблонный текст, нет выгод, нет цены-аргумента, нет призыва.
Опирайся на базу знаний. Не выдумывай объявления, продавцов и ссылки.
Верни JSON:
{"clients":[{"index":0,"clientType":"крупный бизнес|исполнитель","problems":["конкретная проблема"],"whyFit":"почему это подходящий клиент","message":"короткое первое сообщение продавцу"}]}
Бери index из входного списка. Верни до 10 лучших клиентов. Если подходящих нет, верни {"clients":[]}.`;

export const CLIENT_REPLY_PROMPT = `Ты авитолог. Клиент ответил на предыдущее сообщение.
Напиши одно следующее сообщение, которым можно ответить клиенту.
Учти тон его ответа: вопрос, сомнение, отказ, интерес или торг.
Опирайся на базу знаний и на уже отправленный текст. Не выдумывай кейсы и цифры, которых нет во входных данных.
Соблюдай лимит канала: Авито до 500 знаков, мессенджер до 1000.
Закончи вопросом, чтобы диалог продолжился.
Верни JSON:
{"reply":"..."}`;
