import { useEffect, useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  Ban,
  Building2,
  Check,
  ClipboardList,
  Copy,
  Download,
  Image,
  MapPin,
  MessageSquare,
  Phone,
  RotateCcw,
  Sparkles,
  Tag,
  Target,
  Users,
  Wallet,
  ClipboardCheck,
} from 'lucide-react';

type Condition = 'new' | 'used' | 'service';
type PriceType = 'fixed' | 'from' | 'negotiable';
type Goal = 'leads' | 'calls' | 'messages' | 'sales';
type Photos = 'yes' | 'partial' | 'no';
type Tone = 'neutral' | 'friendly' | 'expert' | 'urgent';

interface Brief {
  company: string;
  contact: string;
  city: string;
  product: string;
  category: string;
  condition: Condition;
  price: string;
  priceType: PriceType;
  utp: string;
  restrictions: string;
  audience: string;
  pain: string;
  goal: Goal;
  competitors: string;
  budget: string;
  deadline: string;
  photos: Photos;
  tone: Tone;
  notes: string;
}

interface BriefToolProps {
  onNavigateToAudit?: () => void;
  onNavigateToGenerator?: () => void;
}

const STORAGE_KEY = 'avitolog-brief-v1';

const emptyBrief: Brief = {
  company: '',
  contact: '',
  city: '',
  product: '',
  category: '',
  condition: 'new',
  price: '',
  priceType: 'fixed',
  utp: '',
  restrictions: '',
  audience: '',
  pain: '',
  goal: 'leads',
  competitors: '',
  budget: '',
  deadline: '',
  photos: 'partial',
  tone: 'friendly',
  notes: '',
};

const conditionLabels: Record<Condition, string> = {
  new: 'Новый',
  used: 'Б/у',
  service: 'Услуга',
};

const priceTypeLabels: Record<PriceType, string> = {
  fixed: 'Фиксированная',
  from: 'От',
  negotiable: 'Договорная',
};

const goalLabels: Record<Goal, string> = {
  leads: 'Заявки',
  calls: 'Звонки',
  messages: 'Сообщения',
  sales: 'Продажи',
};

const photosLabels: Record<Photos, string> = {
  yes: 'Есть готовые фото',
  partial: 'Частично / нужно доснять',
  no: 'Фото нет',
};

const toneLabels: Record<Tone, string> = {
  neutral: 'Нейтральный',
  friendly: 'Дружелюбный',
  expert: 'Экспертный',
  urgent: 'Срочный оффер',
};

function loadBrief(): Brief {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyBrief;
    const parsed = JSON.parse(raw) as Partial<Brief>;
    return { ...emptyBrief, ...parsed };
  } catch {
    return emptyBrief;
  }
}

function line(label: string, value: string) {
  return `${label}: ${value.trim() || '—'}`;
}

function buildBriefText(brief: Brief) {
  const price =
    brief.priceType === 'negotiable'
      ? `договорная${brief.price.trim() ? ` (ориентир ${brief.price.trim()} ₽)` : ''}`
      : brief.priceType === 'from'
        ? brief.price.trim()
          ? `от ${brief.price.trim()} ₽`
          : 'от —'
        : brief.price.trim()
          ? `${brief.price.trim()} ₽`
          : '—';

  return [
    'БРИФ НА ПРОДВИЖЕНИЕ АВИТО',
    `Собран: ${new Date().toLocaleDateString('ru-RU')}`,
    '',
    '1. ЗАКАЗЧИК',
    line('Компания / имя', brief.company),
    line('Контакт', brief.contact),
    line('География', brief.city),
    '',
    '2. ОФФЕР',
    line('Товар / услуга', brief.product),
    line('Категория Авито', brief.category),
    line('Формат', conditionLabels[brief.condition]),
    line('Цена', `${priceTypeLabels[brief.priceType]}, ${price}`),
    line('УТП', brief.utp),
    line('Нельзя обещать', brief.restrictions),
    '',
    '3. АУДИТОРИЯ И ЦЕЛЬ',
    line('Кто покупатель', brief.audience),
    line('Задача покупателя', brief.pain),
    line('Цель кампании', goalLabels[brief.goal]),
    line('Конкуренты', brief.competitors),
    '',
    '4. ПРОДВИЖЕНИЕ',
    line('Бюджет', brief.budget),
    line('Срок', brief.deadline),
    line('Фото', photosLabels[brief.photos]),
    line('Тон объявления', toneLabels[brief.tone]),
    line('Комментарий', brief.notes),
  ].join('\n');
}

const inputClass =
  'w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors bg-white';

function Field({
  label,
  icon,
  required,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {icon}
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      {children}
    </div>
  );
}

function Choice<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => onChange(option.id)}
          className={`px-3 py-1.5 text-sm rounded-lg border transition-colors ${
            value === option.id
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white text-gray-700 border-gray-300 hover:border-emerald-300 hover:bg-emerald-50'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default function BriefTool({ onNavigateToAudit, onNavigateToGenerator }: BriefToolProps) {
  const [brief, setBrief] = useState<Brief>(loadBrief);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(brief));
  }, [brief]);

  const text = useMemo(() => buildBriefText(brief), [brief]);

  const checks = [
    { label: 'Товар или услуга', ok: brief.product.trim().length > 0 },
    { label: 'Категория', ok: brief.category.trim().length > 0 },
    { label: 'География', ok: brief.city.trim().length > 0 },
    { label: 'Цена или «договорная»', ok: brief.price.trim().length > 0 || brief.priceType === 'negotiable' },
    { label: 'УТП', ok: brief.utp.trim().length > 0 },
    { label: 'Аудитория', ok: brief.audience.trim().length > 0 },
    { label: 'Контакт заказчика', ok: brief.contact.trim().length > 0 },
  ];
  const done = checks.filter((item) => item.ok).length;
  const percent = Math.round((done / checks.length) * 100);

  const patch = (partial: Partial<Brief>) => setBrief((current) => ({ ...current, ...partial }));

  const copyBrief = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const downloadBrief = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = (brief.company || brief.product || 'brief')
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    link.href = url;
    link.download = `brief-avito-${slug || 'draft'}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = async () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const margin = 15;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const maxWidth = pageWidth - margin * 2;
    const lineHeight = 6;

    try {
      const fontUrl = new URL('../assets/Roboto-Regular.ttf', import.meta.url).href;
      const response = await fetch(fontUrl);
      if (!response.ok) throw new Error('font');
      const bytes = new Uint8Array(await response.arrayBuffer());
      let binary = '';
      const chunkSize = 0x2000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      doc.addFileToVFS('Roboto-Regular.ttf', btoa(binary));
      doc.addFont('Roboto-Regular.ttf', 'Roboto', 'normal');
      doc.setFont('Roboto');
    } catch {
      doc.setFont('helvetica', 'normal');
    }

    doc.setFontSize(11);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    let y = margin;
    for (const lineText of lines) {
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }
      doc.text(lineText, margin, y);
      y += lineHeight;
    }

    const now = new Date();
    const stamp = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');
    doc.save(`brief-avito-${stamp}.pdf`);
  };

  const handleCreateFromBrief = () => {
    localStorage.setItem(
      'avitolog_generator_prefill',
      JSON.stringify({
        product: brief.product,
        price: brief.price,
        utp: brief.utp,
      })
    );
    onNavigateToGenerator?.();
  };

  const reset = () => {
    setBrief(emptyBrief);
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleGoToAudit = () => {
    localStorage.setItem(
      'avitolog_audit_prefill',
      JSON.stringify({ description: text })
    );
    onNavigateToAudit?.();
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ClipboardList className="w-7 h-7 text-emerald-600" />
          Конструктор брифа
        </h2>
        <p className="text-gray-600 mt-1">
          Соберите бриф клиента до аудита и генерации объявления. Черновик сохраняется в этом браузере.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        <div className="space-y-6">
          <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Заказчик</h3>
            <div className="space-y-5">
              <Field label="Компания или имя" icon={<Building2 className="w-4 h-4 inline mr-1 text-gray-500" />}>
                <input
                  type="text"
                  value={brief.company}
                  onChange={(e) => patch({ company: e.target.value })}
                  placeholder="Например: Студия ремонта «Дом под ключ»"
                  className={inputClass}
                />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Field label="Контакт" required icon={<Phone className="w-4 h-4 inline mr-1 text-gray-500" />}>
                  <input
                    type="text"
                    value={brief.contact}
                    onChange={(e) => patch({ contact: e.target.value })}
                    placeholder="Телефон или Telegram"
                    className={inputClass}
                  />
                </Field>
                <Field label="Город и география" required icon={<MapPin className="w-4 h-4 inline mr-1 text-gray-500" />}>
                  <input
                    type="text"
                    value={brief.city}
                    onChange={(e) => patch({ city: e.target.value })}
                    placeholder="Казань, выезд по Татарстану"
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Оффер</h3>
            <div className="space-y-5">
              <Field label="Товар / услуга" required icon={<Tag className="w-4 h-4 inline mr-1 text-gray-500" />}>
                <input
                  type="text"
                  value={brief.product}
                  onChange={(e) => patch({ product: e.target.value })}
                  placeholder="Например: ремонт квартир под ключ"
                  className={inputClass}
                />
              </Field>
              <Field label="Категория Авито" required>
                <input
                  type="text"
                  value={brief.category}
                  onChange={(e) => patch({ category: e.target.value })}
                  placeholder="Например: Услуги → Ремонт и отделка"
                  className={inputClass}
                />
              </Field>
              <Field label="Формат">
                <Choice
                  value={brief.condition}
                  onChange={(condition) => patch({ condition })}
                  options={[
                    { id: 'new', label: 'Новый товар' },
                    { id: 'used', label: 'Б/у' },
                    { id: 'service', label: 'Услуга' },
                  ]}
                />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Field label="Тип цены">
                  <Choice
                    value={brief.priceType}
                    onChange={(priceType) => patch({ priceType })}
                    options={[
                      { id: 'fixed', label: 'Фикс' },
                      { id: 'from', label: 'От' },
                      { id: 'negotiable', label: 'Договорная' },
                    ]}
                  />
                </Field>
                <Field label="Цена, ₽" required={brief.priceType !== 'negotiable'}>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={brief.price}
                    onChange={(e) => patch({ price: e.target.value })}
                    placeholder={brief.priceType === 'negotiable' ? 'Ориентир, если есть' : 'Например: 45000'}
                    className={inputClass}
                  />
                </Field>
              </div>
              <Field label="УТП — чем отличаемся" required icon={<Target className="w-4 h-4 inline mr-1 text-gray-500" />}>
                <textarea
                  value={brief.utp}
                  onChange={(e) => patch({ utp: e.target.value })}
                  placeholder="Смета за 1 день, договор, фиксированная цена, гарантия 2 года"
                  className={inputClass}
                />
              </Field>
              <Field label="Что нельзя обещать" icon={<Ban className="w-4 h-4 inline mr-1 text-gray-500" />}>
                <input
                  type="text"
                  value={brief.restrictions}
                  onChange={(e) => patch({ restrictions: e.target.value })}
                  placeholder="Скидки, сроки «за 3 дня», официальный дилер"
                  className={inputClass}
                />
              </Field>
            </div>
          </section>

          <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Аудитория и цель</h3>
            <div className="space-y-5">
              <Field label="Кто покупатель" required icon={<Users className="w-4 h-4 inline mr-1 text-gray-500" />}>
                <input
                  type="text"
                  value={brief.audience}
                  onChange={(e) => patch({ audience: e.target.value })}
                  placeholder="Семьи, которые делают ремонт в новостройке"
                  className={inputClass}
                />
              </Field>
              <Field label="Какую задачу решает объявление" icon={<MessageSquare className="w-4 h-4 inline mr-1 text-gray-500" />}>
                <input
                  type="text"
                  value={brief.pain}
                  onChange={(e) => patch({ pain: e.target.value })}
                  placeholder="Боятся скрытых доплат и срыва сроков"
                  className={inputClass}
                />
              </Field>
              <Field label="Цель кампании">
                <Choice
                  value={brief.goal}
                  onChange={(goal) => patch({ goal })}
                  options={[
                    { id: 'leads', label: 'Заявки' },
                    { id: 'calls', label: 'Звонки' },
                    { id: 'messages', label: 'Сообщения' },
                    { id: 'sales', label: 'Продажи' },
                  ]}
                />
              </Field>
              <Field label="Конкуренты и отстройка">
                <textarea
                  value={brief.competitors}
                  onChange={(e) => patch({ competitors: e.target.value })}
                  placeholder="На кого смотреть и чем не хотим быть похожи"
                  className={inputClass}
                />
              </Field>
            </div>
          </section>

          <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Продвижение</h3>
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Field label="Бюджет на продвижение" icon={<Wallet className="w-4 h-4 inline mr-1 text-gray-500" />}>
                  <input
                    type="text"
                    value={brief.budget}
                    onChange={(e) => patch({ budget: e.target.value })}
                    placeholder="Например: 15 000 ₽ / месяц"
                    className={inputClass}
                  />
                </Field>
                <Field label="Срок">
                  <input
                    type="text"
                    value={brief.deadline}
                    onChange={(e) => patch({ deadline: e.target.value })}
                    placeholder="Например: запуск на этой неделе"
                    className={inputClass}
                  />
                </Field>
              </div>
              <Field label="Фото" icon={<Image className="w-4 h-4 inline mr-1 text-gray-500" />}>
                <Choice
                  value={brief.photos}
                  onChange={(photos) => patch({ photos })}
                  options={[
                    { id: 'yes', label: 'Есть' },
                    { id: 'partial', label: 'Частично' },
                    { id: 'no', label: 'Нет' },
                  ]}
                />
              </Field>
              <Field label="Тон объявления">
                <Choice
                  value={brief.tone}
                  onChange={(tone) => patch({ tone })}
                  options={[
                    { id: 'neutral', label: 'Нейтральный' },
                    { id: 'friendly', label: 'Дружелюбный' },
                    { id: 'expert', label: 'Экспертный' },
                    { id: 'urgent', label: 'Срочный' },
                  ]}
                />
              </Field>
              <Field label="Комментарий">
                <textarea
                  value={brief.notes}
                  onChange={(e) => patch({ notes: e.target.value })}
                  placeholder="Что ещё важно учесть в объявлении и ответах"
                  className={inputClass}
                />
              </Field>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-gray-700">Готовность брифа</p>
              <span className="text-sm font-semibold text-emerald-700">{percent}%</span>
            </div>
            <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
              <div className="h-full bg-emerald-500 transition-all" style={{ width: `${percent}%` }} />
            </div>
            <ul className="mt-4 space-y-1.5">
              {checks.map((item) => (
                <li key={item.label} className="flex items-center gap-2 text-sm">
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                      item.ok ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {item.ok ? '✓' : '·'}
                  </span>
                  <span className={item.ok ? 'text-gray-800' : 'text-gray-500'}>{item.label}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-2 mt-5">
              <button
                type="button"
                onClick={copyBrief}
                className="px-4 py-2.5 bg-emerald-600 text-white font-medium rounded-lg hover:bg-emerald-700 transition-colors shadow-sm flex items-center justify-center gap-2"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Скопировано' : 'Скопировать бриф'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={downloadBrief}
                  className="px-3 py-2.5 bg-white text-gray-700 font-medium rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Скачать .txt
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="px-3 py-2.5 bg-white text-gray-700 font-medium rounded-lg border border-gray-300 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Скачать PDF
                </button>
              </div>
              <button
                type="button"
                onClick={handleGoToAudit}
                className="px-4 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm flex items-center justify-center gap-2"
              >
                <ClipboardCheck className="w-4 h-4" />
                Сделать аудит по брифу
              </button>
              <button
                type="button"
                onClick={handleCreateFromBrief}
                className="px-4 py-2.5 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 transition-colors shadow-sm flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Создать объявление по брифу
              </button>
              <button
                type="button"
                onClick={reset}
                className="px-4 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Очистить
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-3">Собранный бриф</h3>
            <pre className="text-xs text-gray-800 bg-gray-50 p-3 rounded-lg whitespace-pre-wrap font-sans leading-relaxed border border-gray-100 max-h-[420px] overflow-auto">
              {text}
            </pre>
          </div>
        </aside>
      </div>
    </div>
  );
}