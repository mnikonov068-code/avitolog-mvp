import { useState } from 'react';
import { ClipboardCheck, Sparkles, LayoutDashboard, Zap, ClipboardList, Search, BookOpen, BarChart3, Users } from 'lucide-react';
import AuditTool from './components/AuditTool';
import GeneratorTool from './components/GeneratorTool';
import BriefTool from './components/BriefTool';
import ClientSearchTool from './components/ClientSearchTool';
import AutoClientSearchTool from './components/AutoClientSearchTool';
import KnowledgeBase from './components/KnowledgeBase';
import ParserTool from './components/ParserTool';

type Tab = 'audit' | 'generator' | 'brief' | 'client-search' | 'auto-clients' | 'knowledge' | 'parser';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('audit');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200/60 shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-md shadow-indigo-200">
                <LayoutDashboard className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  Авитолог
                  <span className="text-xs font-medium px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded-full">MVP</span>
                </h1>
                <p className="text-xs text-gray-500">Инструменты для продвижения на Авито</p>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Быстрая проверка за 30 секунд</span>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white/60 backdrop-blur-sm border-b border-gray-200/60">
        <div className="max-w-6xl mx-auto px-4">
          <nav className="flex gap-1 overflow-x-auto">
            <button
              onClick={() => setActiveTab('audit')}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap shrink-0 ${
                activeTab === 'audit'
                  ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50'
              } rounded-t-lg`}
            >
              <ClipboardCheck className="w-4 h-4" />
              Аудит объявления
            </button>
            <button
              onClick={() => setActiveTab('generator')}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap shrink-0 ${
                activeTab === 'generator'
                  ? 'border-purple-600 text-purple-600 bg-purple-50/50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50'
              } rounded-t-lg`}
            >
              <Sparkles className="w-4 h-4" />
              Генератор объявлений
            </button>
            <button
              onClick={() => setActiveTab('brief')}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap shrink-0 ${
                activeTab === 'brief'
                  ? 'border-emerald-600 text-emerald-600 bg-emerald-50/50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50'
              } rounded-t-lg`}
            >
              <ClipboardList className="w-4 h-4" />
              Конструктор брифа
            </button>
            <button
              onClick={() => setActiveTab('client-search')}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap shrink-0 ${
                activeTab === 'client-search'
                  ? 'border-blue-600 text-blue-600 bg-blue-50/50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50'
              } rounded-t-lg`}
            >
              <Search className="w-4 h-4" />
              Поиск клиентов
            </button>
            <button
              onClick={() => setActiveTab('auto-clients')}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap shrink-0 ${
                activeTab === 'auto-clients'
                  ? 'border-sky-600 text-sky-600 bg-sky-50/50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50'
              } rounded-t-lg`}
            >
              <Users className="w-4 h-4" />
              Автопоиск клиентов
            </button>
            <button
              onClick={() => setActiveTab('knowledge')}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap shrink-0 ${
                activeTab === 'knowledge'
                  ? 'border-amber-600 text-amber-600 bg-amber-50/50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50'
              } rounded-t-lg`}
            >
              <BookOpen className="w-4 h-4" />
              База знаний
            </button>
            <button
              onClick={() => setActiveTab('parser')}
              className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap shrink-0 ${
                activeTab === 'parser'
                  ? 'border-teal-600 text-teal-600 bg-teal-50/50'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 hover:bg-gray-50'
              } rounded-t-lg`}
            >
              <BarChart3 className="w-4 h-4" />
              Парсинг
            </button>
          </nav>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {activeTab === 'audit' && (
          <AuditTool onNavigateToGenerator={() => setActiveTab('generator')} />
        )}
        {activeTab === 'generator' && <GeneratorTool />}
        {activeTab === 'brief' && (
          <BriefTool
            onNavigateToAudit={() => setActiveTab('audit')}
            onNavigateToGenerator={() => setActiveTab('generator')}
          />
        )}
        {activeTab === 'client-search' && (
          <ClientSearchTool onNavigateToAudit={() => setActiveTab('audit')} />
        )}
        {activeTab === 'auto-clients' && <AutoClientSearchTool />}
        {activeTab === 'knowledge' && (
          <KnowledgeBase
            onNavigateToAudit={() => setActiveTab('audit')}
            onNavigateToGenerator={() => setActiveTab('generator')}
            onNavigateToClientSearch={() => setActiveTab('client-search')}
          />
        )}
        {activeTab === 'parser' && <ParserTool />}
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200/60 bg-white/40 mt-12">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <p className="text-sm text-gray-500">
              Авитолог — инструменты для эффективного продвижения на Авито
            </p>
            <p className="text-xs text-gray-400">
              MVP v1.0 • Аудит + Генератор + Бриф + Поиск клиентов + Автопоиск + База знаний + Парсинг
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}