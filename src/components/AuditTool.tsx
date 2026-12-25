import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, AlertCircle, ClipboardCheck, ChevronDown, ChevronUp, RotateCcw, Scale, Sparkles, Download, Copy, FileText, Loader2 } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { AuditInput, AuditSummary, buildImprovementPlan } from '../utils/auditLogic';
import { CompetitorComparison, parseCompetitorLines } from '../utils/competitorLogic';
import { AUDIT_PROMPT, askModel, parseModelJson } from '../utils/llm';

const AUDIT_HISTORY_KEY = 'avitolog-audit-history';

interface SavedAudit {
  id: string;
  savedAt: string;
  title: string;
  grade: string;
  gradeEmoji: string;
  gradeColor: string;
  input: AuditInput;
  result: AuditSummary;
}

interface AuditToolProps {
  onNavigateToGenerator?: () => void;
}

function loadAuditHistory(): SavedAudit[] {
  try {
    const raw = localStorage.getItem(AUDIT_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedAudit[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && item.id && item.result && item.input).slice(0, 10);
  } catch {
    return [];
  }
}

export default function AuditTool({ onNavigateToGenerator }: AuditToolProps) {
  const [input, setInput] = useState<AuditInput>({
    title: '',
    description: '',
    photoCount: 0,
    price: '',
    hasPriceJustification: false,
    hasUniquePhoto: false,
    hasCompetitorAnalysis: false,
  });

  const [result, setResult] = useState<AuditSummary | null>(null);
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());
  const [competitorsText, setCompetitorsText] = useState('');
  const [competitorResult, setCompetitorResult] = useState<CompetitorComparison | null>(null);
  const [competitorError, setCompetitorError] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedAudit[]>(loadAuditHistory);
  const [justSaved, setJustSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem('avitolog_audit_prefill');
      if (!raw) return;
      const parsed = JSON.parse(raw) as { description?: string };
      if (parsed.description) {
        setInput((prev) => ({ ...prev, description: parsed.description! }));
      }
      localStorage.removeItem('avitolog_audit_prefill');
    } catch {
      localStorage.removeItem('avitolog_audit_prefill');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAudit = async () => {
    if (!input.title.trim() && !input.description.trim()) {
      return;
    }
    setLoading(true);
    setApiError('');
    try {
      const text = await askModel(
        AUDIT_PROMPT,
        JSON.stringify({ listing: input, competitors: competitorsText }),
      );
      const data = parseModelJson<{
        grade?: string;
        summary?: string;
        results?: { criterion?: string; passed?: boolean; recommendation?: string; evidence?: string; source?: string; tip?: string }[];
        competitor?: { priceVerdict?: string; sharedWords?: string[]; missingKeywords?: string[]; recommendations?: string[] };
      }>(text);
      const results = (data.results ?? []).map((item) => ({
        criterion: item.criterion || 'Пункт',
        passed: Boolean(item.passed),
        score: item.passed ? 1 : 0,
        recommendation: item.recommendation || '',
        tip: item.tip || '',
        evidence: item.evidence,
        source: item.source,
      }));
      const grade = (data.grade || 'F').toUpperCase();
      const gradeColor = grade === 'A' ? 'text-emerald-600' : grade === 'B' ? 'text-blue-600' : grade === 'C' ? 'text-amber-600' : grade === 'D' ? 'text-orange-600' : 'text-red-600';
      const auditResult: AuditSummary = {
        results,
        totalScore: results.filter((item) => item.passed).length,
        maxScore: results.length || 1,
        grade,
        gradeColor,
        gradeEmoji: grade === 'A' ? '🏆' : grade === 'B' ? '👍' : grade === 'C' ? '⚠️' : grade === 'D' ? '🔻' : '❌',
        summary: data.summary || '',
      };
      setResult(auditResult);
      const failed = new Set<number>();
      auditResult.results.forEach((r, i) => {
        if (!r.passed) failed.add(i);
      });
      setExpandedItems(failed);
      if (data.competitor && competitorsText.trim()) {
        applyCompetitorAnswer(data.competitor);
      }
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Не удалось выполнить аудит.');
    } finally {
      setLoading(false);
    }
  };

  const applyCompetitorAnswer = (answer: { priceVerdict?: string; sharedWords?: string[]; missingKeywords?: string[]; recommendations?: string[] }) => {
    const parsed = parseCompetitorLines(competitorsText);
    const prices = parsed.offers.map((offer) => offer.price).sort((a, b) => a - b);
    const mid = Math.floor(prices.length / 2);
    const median = prices.length === 0 ? 0 : prices.length % 2 ? prices[mid] : (prices[mid - 1] + prices[mid]) / 2;
    const userPrice = Number(input.price.replace(/[^\d]/g, '')) || null;
    setCompetitorResult({
      offers: parsed.offers,
      skipped: parsed.skipped,
      median,
      userPrice,
      priceDeltaPercent: userPrice && median ? ((userPrice - median) / median) * 100 : null,
      priceVerdict: answer.priceVerdict || '',
      sharedWords: answer.sharedWords ?? [],
      missingKeywords: answer.missingKeywords ?? [],
      recommendations: answer.recommendations ?? [],
    });
  };

  const handleReset = () => {
    setInput({
      title: '',
      description: '',
      photoCount: 0,
      price: '',
      hasPriceJustification: false,
      hasUniquePhoto: false,
      hasCompetitorAnalysis: false,
    });
    setResult(null);
    setExpandedItems(new Set());
    setCompetitorsText('');
    setCompetitorResult(null);
    setCompetitorError(null);
  };

  const handleCompare = async () => {
    setLoading(true);
    setCompetitorError(null);
    setApiError('');
    try {
      const text = await askModel(
        AUDIT_PROMPT,
        JSON.stringify({ listing: input, competitors: competitorsText, task: 'compare' }),
      );
      const data = parseModelJson<{ competitor?: { priceVerdict?: string; sharedWords?: string[]; missingKeywords?: string[]; recommendations?: string[] }; summary?: string }>(text);
      applyCompetitorAnswer(data.competitor ?? { priceVerdict: data.summary, recommendations: data.summary ? [data.summary] : [] });
    } catch (error) {
      setCompetitorResult(null);
      setCompetitorError(error instanceof Error ? error.message : 'Не удалось сравнить с конкурентами.');
    } finally {
      setLoading(false);
    }
  };

  const persistHistory = (next: SavedAudit[]) => {
    const trimmed = next.slice(0, 10);
    setHistory(trimmed);
    localStorage.setItem(AUDIT_HISTORY_KEY, JSON.stringify(trimmed));
  };

  const handleSaveResult = () => {
    if (!result) return;
    const entry: SavedAudit = {
      id: crypto.randomUUID(),
      savedAt: new Date().toISOString(),
      title: input.title.trim() || 'Без заголовка',
      grade: result.grade,
      gradeEmoji: result.gradeEmoji,
      gradeColor: result.gradeColor,
      input: { ...input },
      result,
    };
    persistHistory([entry, ...history]);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2000);
  };

  const openSaved = (item: SavedAudit) => {
    setInput(item.input);
    setResult(item.result);
    const failed = new Set<number>();
    item.result.results.forEach((point, index) => {
      if (!point.passed) failed.add(index);
    });
    setExpandedItems(failed);
  };

  const deleteSaved = (id: string) => {
    persistHistory(history.filter((item) => item.id !== id));
  };

  const toggleExpand = (index: number) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedItems(newExpanded);
  };

  const expandAll = () => {
    if (!result) return;
    const all = new Set(result.results.map((_, i) => i));
    setExpandedItems(all);
  };

  const collapseAll = () => {
    setExpandedItems(new Set());
  };

  const handleGenerateListing = () => {
    const prefill = {
      product: input.title,
      price: input.price,
      utp: (input.description || '').slice(0, 100),
    };
    localStorage.setItem('avitolog_generator_prefill', JSON.stringify(prefill));
    onNavigateToGenerator?.();
  };

  const handleDownloadReport = () => {
    if (!result) return;

    const now = new Date();
    const dateRu = now.toLocaleDateString('ru-RU');
    const dateIso = now.toISOString().slice(0, 10);

    const lines: string[] = [];

    lines.push('АУДИТ ОБЪЯВЛЕНИЯ');
    lines.push(`Заголовок: ${input.title || '—'}`);
    lines.push(`Дата: ${dateRu}`);
    lines.push('');
    lines.push(
      `ОЦЕНКА: ${result.gradeEmoji} ${result.grade} — ${result.totalScore} / ${result.maxScore}`
    );
    lines.push('');
    lines.push('СВОДКА:');
    lines.push(result.summary || '');
    lines.push('');
    lines.push('ПУНКТЫ ЧЕК-ЛИСТА:');

    result.results.forEach((c, i) => {
      const status = c.passed ? '✓ Пройдено' : '✗ Не пройдено';
      lines.push(`${i + 1}. ${c.criterion} — ${status}`);
      if (c.recommendation) {
        lines.push(`   Рекомендация: ${c.recommendation}`);
      }
      if (c.tip) {
        lines.push(`   Совет: ${c.tip}`);
      }
    });

    if (competitorResult) {
      lines.push('');
      lines.push('СРАВНЕНИЕ С КОНКУРЕНТАМИ:');
      lines.push(`Медиана цен: ${Math.round(competitorResult.median)} ₽`);
      lines.push(
        `Ваша цена: ${
          competitorResult.userPrice == null ? '—' : `${competitorResult.userPrice} ₽`
        }`
      );
      if (competitorResult.priceVerdict) {
        lines.push(competitorResult.priceVerdict);
      }
      if (competitorResult.sharedWords?.length) {
        lines.push(`Общие слова: ${competitorResult.sharedWords.join(', ')}`);
      }
      if (competitorResult.missingKeywords?.length) {
        lines.push(
          `Есть у конкурентов, нет у вас: ${competitorResult.missingKeywords.join(', ')}`
        );
      }
      if (competitorResult.recommendations?.length) {
        lines.push('Рекомендации:');
        competitorResult.recommendations.forEach((rec, i) => {
          lines.push(`${i + 1}. ${rec}`);
        });
      }
    }

    const reportText = lines.join('\n');

    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-report-${dateIso}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPdf = () => {
    if (!result) return;

    const now = new Date();
    const dateRu = now.toLocaleDateString('ru-RU');
    const dateIso = now.toISOString().slice(0, 10);

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const maxWidth = pageWidth - margin * 2;
    let cursorY = margin;

    const ensureSpace = (needed: number) => {
      if (cursorY + needed > pageHeight - margin) {
        doc.addPage();
        cursorY = margin;
      }
    };

    const writeLine = (
      text: string,
      options: { fontSize?: number; fontStyle?: 'normal' | 'bold' } = {}
    ) => {
      const { fontSize = 11, fontStyle = 'normal' } = options;
      doc.setFont('helvetica', fontStyle);
      doc.setFontSize(fontSize);
      const lines = doc.splitTextToSize(text, maxWidth) as string[];
      const lineHeight = fontSize * 0.45;
      for (const line of lines) {
        ensureSpace(lineHeight);
        doc.text(line, margin, cursorY);
        cursorY += lineHeight;
      }
    };

    const addSpacer = (height = 4) => {
      cursorY += height;
    };

    writeLine(`Аудит объявления — ${input.title || '—'}`, { fontSize: 16, fontStyle: 'bold' });
    addSpacer(2);
    writeLine(`Дата: ${dateRu}`, { fontSize: 10 });
    addSpacer(4);

    writeLine(
      `Оценка: ${result.grade} — ${result.totalScore} / ${result.maxScore}`,
      { fontSize: 13, fontStyle: 'bold' }
    );
    addSpacer(3);

    writeLine('Сводка:', { fontSize: 12, fontStyle: 'bold' });
    writeLine(result.summary || '', { fontSize: 10 });
    addSpacer(4);

    writeLine('Пункты чек-листа:', { fontSize: 12, fontStyle: 'bold' });
    result.results.forEach((item, index) => {
      const status = item.passed ? 'Пройдено' : 'Не пройдено';
      writeLine(`${index + 1}. ${item.criterion} — ${status}`, {
        fontSize: 10,
        fontStyle: 'bold',
      });
      if (item.recommendation) {
        writeLine(`   Рекомендация: ${item.recommendation}`, { fontSize: 9 });
      }
      if (item.tip) {
        writeLine(`   Совет: ${item.tip}`, { fontSize: 9 });
      }
      addSpacer(2);
    });

    if (competitorResult) {
      addSpacer(2);
      writeLine('Сравнение с конкурентами:', { fontSize: 12, fontStyle: 'bold' });
      writeLine(`Медиана цен: ${Math.round(competitorResult.median)} ₽`, { fontSize: 10 });
      writeLine(
        `Ваша цена: ${
          competitorResult.userPrice == null ? '—' : `${competitorResult.userPrice} ₽`
        }`,
        { fontSize: 10 }
      );
      if (competitorResult.priceVerdict) {
        writeLine(competitorResult.priceVerdict, { fontSize: 10 });
      }
      if (competitorResult.sharedWords?.length) {
        writeLine(`Общие слова: ${competitorResult.sharedWords.join(', ')}`, { fontSize: 10 });
      }
      if (competitorResult.missingKeywords?.length) {
        writeLine(
          `Есть у конкурентов, нет у вас: ${competitorResult.missingKeywords.join(', ')}`,
          { fontSize: 10 }
        );
      }
      if (competitorResult.recommendations?.length) {
        writeLine('Рекомендации:', { fontSize: 10, fontStyle: 'bold' });
        competitorResult.recommendations.forEach((rec, i) => {
          writeLine(`${i + 1}. ${rec}`, { fontSize: 10 });
        });
      }
    }

    doc.save(`audit-report-${dateIso}.pdf`);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <ClipboardCheck className="w-7 h-7 text-indigo-600" />
          Аудит объявления
        </h2>
        <p className="text-gray-600 mt-1">
          Вставьте заголовок и описание объявления, заполните параметры — получите оценку и рекомендации по 9 пунктам
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1" title="Оптимально 15–60 символов: модель, характеристика, отличие от конкурентов">
              Заголовок объявления
            </label>
            <input
              type="text"
              value={input.title}
              onChange={(e) => setInput({ ...input, title: e.target.value })}
              placeholder="Например: iPhone 15 Pro Max 256GB — новый, запечатанный"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
            />
            <p className="text-xs text-gray-400 mt-1">{input.title.length} символов</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1" title="Проверяем длину, ключи, CTA, выгоды и копирайтинг: вопрос в конце, история, страх потери, простые фразы">
              Описание объявления
              <span className={`ml-2 ${input.description.length > 3000 ? 'text-red-500' : 'text-gray-400'}`}>
                ({input.description.length} / 3000 знаков)
              </span>
            </label>
            <textarea
              value={input.description}
              onChange={(e) => setInput({ ...input, description: e.target.value })}
              placeholder="Вставьте полное описание объявления..."
              rows={6}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors resize-y"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Количество загруженных фотографий
            </label>
            <input
              type="number"
              min="0"
              max="20"
              value={input.photoCount || ''}
              onChange={(e) => setInput({ ...input, photoCount: parseInt(e.target.value) || 0 })}
              placeholder="Например: 5"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
            />
            <p className="text-xs text-gray-400 mt-1">Оптимально: 5-8 фотографий</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1" title="Каждая строка: Заголовок — Цена. По ним считается медиана и пропущенные слова.">
              Заголовки и цены конкурентов (по одному в строке, формат: Заголовок — Цена)
            </label>
            <textarea
              value={competitorsText}
              onChange={(e) => setCompetitorsText(e.target.value)}
              placeholder={'iPhone 15 Pro 256GB титан — 89000\niPhone 15 Pro Max 256 — 102000'}
              rows={4}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors resize-y"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Указанная цена (₽)
            </label>
            <input
              type="text"
              value={input.price}
              onChange={(e) => setInput({ ...input, price: e.target.value })}
              placeholder="Например: 15000"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-gray-100">
            <p className="text-sm font-medium text-gray-600 mb-2">Дополнительные параметры:</p>

            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={input.hasCompetitorAnalysis}
                onChange={(e) => setInput({ ...input, hasCompetitorAnalysis: e.target.checked })}
                className="mt-0.5 w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700 group-hover:text-gray-900 transition-colors">
                Заголовок составлен с учётом анализа конкурентов (отличается от типичных)
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={input.hasUniquePhoto}
                onChange={(e) => setInput({ ...input, hasUniquePhoto: e.target.checked })}
                className="mt-0.5 w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700 group-hover:text-gray-900 transition-colors">
                Главное фото выделяется на фоне конкурентов (яркое, контрастное, качественное)
              </span>
            </label>

            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={input.hasPriceJustification}
                onChange={(e) => setInput({ ...input, hasPriceJustification: e.target.checked })}
                className="mt-0.5 w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700 group-hover:text-gray-900 transition-colors">
                В описании есть обоснование цены (почему стоит своих денег)
              </span>
            </label>
          </div>

          <div className="flex flex-wrap gap-3 pt-4">
            <button
              onClick={handleAudit}
              disabled={loading || (!input.title.trim() && !input.description.trim())}
              className="px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardCheck className="w-4 h-4" />}
              {loading ? 'Ждём ответ нейросети…' : 'Проверить объявление'}
            </button>
            <button
              onClick={handleReset}
              className="px-6 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Сбросить
            </button>
            <button
              onClick={handleCompare}
              disabled={loading || !competitorsText.trim()}
              className="px-6 py-2.5 bg-white text-indigo-700 font-medium rounded-lg border border-indigo-200 hover:bg-indigo-50 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Scale className="w-4 h-4" />
              Сравнить с конкурентами
            </button>
          </div>
        </div>
      </div>

      {apiError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 text-sm">{apiError}</div>
      )}

      {!result && (
        <div className="bg-white rounded-xl shadow-sm border border-dashed border-gray-300 p-6 mb-6 text-sm text-gray-500">
          Заполните заголовок или описание и нажмите «Проверить объявление» — здесь появятся оценка A–F, чек-лист из 9 пунктов и план улучшений.
        </div>
      )}

      {result && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Результат аудита</h3>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleGenerateListing}
                  className="px-3 py-1.5 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  Сгенерировать объявление
                </button>
                <button
                  type="button"
                  onClick={handleSaveResult}
                  className="px-3 py-1.5 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
                >
                  {justSaved ? 'Сохранено' : 'Сохранить результат'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  disabled={!result}
                  className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Download className="w-4 h-4" />
                  Скачать TXT
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={!result}
                  className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FileText className="w-4 h-4" />
                  Скачать PDF
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{result.gradeEmoji}</span>
                  <span className={`text-xl font-bold ${result.gradeColor}`}>
                    {result.grade}
                  </span>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <div className="flex justify-between text-sm text-gray-600 mb-1.5">
                <span>Общая оценка</span>
                <span className="font-medium">{result.totalScore} / {result.maxScore}</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
                <div
                  className="h-4 rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${(result.totalScore / result.maxScore) * 100}%`,
                    backgroundColor: result.totalScore >= 7 ? '#059669' : result.totalScore >= 5 ? '#d97706' : '#dc2626'
                  }}
                />
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>0%</span>
                <span>{Math.round((result.totalScore / result.maxScore) * 100)}%</span>
                <span>100%</span>
              </div>
            </div>

            <div className={`p-3 rounded-lg border ${
              result.totalScore >= 7
                ? 'bg-emerald-50 border-emerald-200'
                : result.totalScore >= 5
                  ? 'bg-amber-50 border-amber-200'
                  : 'bg-red-50 border-red-200'
            }`}>
              <p className={`text-sm ${
                result.totalScore >= 7
                  ? 'text-emerald-800'
                  : result.totalScore >= 5
                    ? 'text-amber-800'
                    : 'text-red-800'
              }`}>
                {result.summary}
              </p>
            </div>

            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-gray-500">
                Пройдено {result.totalScore} из {result.maxScore} пунктов чек-листа
              </p>
              <div className="flex gap-2">
                <button
                  onClick={expandAll}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  Развернуть все
                </button>
                <span className="text-gray-300">|</span>
                <button
                  onClick={collapseAll}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  Свернуть все
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Подробности по каждому пункту</h3>
            <div className="space-y-3">
              {result.results.map((item, index) => (
                <div
                  key={index}
                  className={`rounded-lg border transition-all ${
                    item.passed
                      ? 'border-green-200 bg-green-50/50'
                      : 'border-red-200 bg-red-50/50'
                  }`}
                >
                  <button
                    onClick={() => toggleExpand(index)}
                    className="w-full p-4 flex items-center gap-3 text-left"
                  >
                    {item.passed ? (
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                    )}
                    <span className={`font-medium flex-1 ${item.passed ? 'text-green-800' : 'text-red-800'}`}>
                      {item.criterion}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${
                      item.passed
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {item.passed ? '✓ Пройдено' : '✗ Не пройдено'}
                    </span>
                    {expandedItems.has(index) ? (
                      <ChevronUp className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    )}
                  </button>

                  {expandedItems.has(index) && (
                    <div className="px-4 pb-4 pt-0 animate-fade-in">
                      <div className="ml-8 space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
                          <p className="text-sm text-gray-700">{item.recommendation}</p>
                        </div>
                        {item.evidence && <p className="text-xs text-gray-500">На чём основан вывод: {item.evidence}</p>}
                        {item.source && <p className="text-xs text-indigo-700">База знаний: {item.source}</p>}
                        <div className="bg-white/80 rounded-md p-2.5 border border-gray-100">
                          <p className="text-xs text-gray-600">{item.tip}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {result && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold">
                  Что исправить, чтобы поднять оценку
                </h3>
                {result.totalScore < result.maxScore && (
                  <button
                    type="button"
                    onClick={() => {
                      const plan = buildImprovementPlan(result);
                      navigator.clipboard?.writeText(plan.join('\n')).catch(() => {});
                    }}
                    className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors flex items-center gap-1.5"
                  >
                    <Copy className="w-4 h-4" />
                    Скопировать план
                  </button>
                )}
              </div>

              {result.totalScore === result.maxScore ? (
                <div className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">
                  Отличное объявление! Все пункты чек-листа пройдены.
                </div>
              ) : (
                <ul className="space-y-2">
                  {buildImprovementPlan(result).map((text, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2 text-sm text-gray-800"
                    >
                      <AlertCircle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      <span>
                        <span className="font-medium">{index + 1}.</span> {text}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {(competitorResult || competitorError) && (
        <div className="mt-6 bg-white rounded-xl shadow-sm border border-indigo-200 p-6 animate-fade-in">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-4">
            <Scale className="w-5 h-5 text-indigo-600" />
            Сравнение с конкурентами
          </h3>

          {competitorError && (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{competitorError}</p>
          )}

          {competitorResult && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <p className="text-xs text-gray-500">Медиана цен</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(Math.round(competitorResult.median))} ₽
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <p className="text-xs text-gray-500">Ваша цена</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {competitorResult.userPrice == null
                      ? '—'
                      : `${new Intl.NumberFormat('ru-RU').format(competitorResult.userPrice)} ₽`}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <p className="text-xs text-gray-500">Разобрано строк</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {competitorResult.offers.length}
                    {competitorResult.skipped > 0 ? ` · пропущено ${competitorResult.skipped}` : ''}
                  </p>
                </div>
              </div>

              <p className="text-sm text-indigo-900 bg-indigo-50 border border-indigo-100 rounded-lg p-3">
                {competitorResult.priceVerdict}
              </p>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Общие слова с конкурентами</p>
                {competitorResult.sharedWords.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {competitorResult.sharedWords.map((word) => (
                      <span key={word} className="px-2.5 py-1 text-xs rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {word}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Общих слов в заголовках нет.</p>
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Есть у конкурентов, нет у вас</p>
                {competitorResult.missingKeywords.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {competitorResult.missingKeywords.map((word) => (
                      <span key={word} className="px-2.5 py-1 text-xs rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        {word}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Пропущенных частых слов не найдено.</p>
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Рекомендации</p>
                <ol className="space-y-2">
                  {competitorResult.recommendations.map((item, index) => (
                    <li key={index} className="flex gap-2 text-sm text-gray-800">
                      <span className="text-indigo-600 font-semibold">{index + 1}.</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-6 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">История аудитов</h3>
        {history.length === 0 ? (
          <p className="text-sm text-gray-500">Сохранённых аудитов пока нет. После проверки нажмите «Сохранить результат».</p>
        ) : (
          <ul className="space-y-3">
            {history.map((item) => (
              <li
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-gray-100 rounded-lg p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{item.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    <span className={item.gradeColor}>{item.gradeEmoji} {item.grade}</span>
                    {' · '}
                    {new Date(item.savedAt).toLocaleString('ru-RU')}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openSaved(item)}
                    className="px-3 py-1.5 text-sm font-medium rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors"
                  >
                    Открыть
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSaved(item.id)}
                    className="px-3 py-1.5 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                  >
                    Удалить
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}