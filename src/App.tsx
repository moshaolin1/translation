/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Home as HomeIcon, 
  Grid, 
  Heart, 
  User, 
  ArrowLeft, 
  Copy, 
  Check, 
  Clock, 
  ChevronRight,
  TrendingUp,
  BookOpen,
  Filter,
  X,
  Globe,
  PlusCircle,
  Sparkles,
  Loader2,
  Trash2
} from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { AppState, ViewType, Category, Term, Corpus, DifficultyLevel } from './types';
import { TERMS, CORPORA } from './data/mockData';
import { 
  TermCard, 
  CorpusCard, 
  CategoryChip, 
  SectionHeader, 
  Card 
} from './components/SharedUI';

export default function App() {
  const [state, setState] = useState<AppState>({
    currentView: 'home',
    selectedId: null,
    selectedCategory: null,
    history: ['home'],
    searchQuery: '',
  });

  const [favorites, setFavorites] = useState<{ terms: string[]; corpus: string[] }>({
    terms: [],
    corpus: [],
  });

  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [userTerms, setUserTerms] = useState<Term[]>([]);

  // Initialize from LocalStorage
  useEffect(() => {
    const savedFavs = localStorage.getItem('ai_translation_favs');
    if (savedFavs) setFavorites(JSON.parse(savedFavs));
    
    const savedSearches = localStorage.getItem('ai_translation_recent');
    if (savedSearches) setRecentSearches(JSON.parse(savedSearches));

    const savedUserTerms = localStorage.getItem('ai_translation_user_terms');
    if (savedUserTerms) setUserTerms(JSON.parse(savedUserTerms));
  }, []);

  const allTerms = useMemo(() => [...TERMS, ...userTerms], [userTerms]);
  const allCorpora = CORPORA; // Can also add userCorpora later

  const saveFavorites = (newFavs: any) => {
    setFavorites(newFavs);
    localStorage.setItem('ai_translation_favs', JSON.stringify(newFavs));
  };

  const saveUserTerms = (newTerms: Term[]) => {
    setUserTerms(newTerms);
    localStorage.setItem('ai_translation_user_terms', JSON.stringify(newTerms));
  };

  const navigate = (view: ViewType, id: string | null = null, category: Category | null = null) => {
    setState(prev => ({
      ...prev,
      currentView: view,
      selectedId: id,
      selectedCategory: category,
      history: [...prev.history, view]
    }));
    window.scrollTo(0, 0);
  };

  const goBack = () => {
    if (state.history.length > 1) {
      const newHistory = [...state.history];
      newHistory.pop();
      const prevView = newHistory[newHistory.length - 1];
      setState(prev => ({
        ...prev,
        currentView: prevView as ViewType,
        history: newHistory
      }));
    } else {
      navigate('home');
    }
  };

  const toggleFavorite = (type: 'term' | 'corpus', id: string) => {
    const newFavs = { ...favorites };
    const list = type === 'term' ? newFavs.terms : newFavs.corpus;
    if (list.includes(id)) {
      if (type === 'term') newFavs.terms = list.filter(i => i !== id);
      else newFavs.corpus = list.filter(i => i !== id);
    } else {
      list.push(id);
    }
    saveFavorites(newFavs);
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const [isOracleGenerating, setIsOracleGenerating] = useState(false);

  const askOracle = async (query: string) => {
    if (!query) return;
    setIsOracleGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const prompt = `Please act as a professional AI translator. For the AI term "${query}", provide a JSON object with: 
      {
        "chineseTerm": string (Simplified Chinese, Mainland China style),
        "englishTerm": string,
        "chineseDefinition": string (professional and concise, Simplified Chinese),
        "englishDefinition": string (professional and concise),
        "category": one of [${Object.values(Category).join(', ')}]
      }
      Return ONLY valid JSON. Keep the translation formal and technical for the AI industry in Mainland China.`;

      const result = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt
      });
      
      const text = result.text.replace(/```json|```/g, '').trim();
      const data = JSON.parse(text);
      
      const newTerm: Term = {
        id: `oracle-${Date.now()}`,
        chineseTerm: data.chineseTerm,
        englishTerm: data.englishTerm,
        category: data.category || Category.LLM,
        chineseDefinition: data.chineseDefinition,
        englishDefinition: data.englishDefinition,
        scenarios: ['AI 灵犀生成'],
        commonMistranslations: [],
        relatedTerms: [],
        tags: ['AI 生成', '万词库'],
        difficultyLevel: DifficultyLevel.ADVANCED,
        source: 'AI 灵犀',
        updatedAt: new Date().toISOString().split('T')[0],
      };

      saveUserTerms([...userTerms, newTerm]);
      navigate('termDetail', newTerm.id);
    } catch (error) {
      console.error('Oracle failed:', error);
      alert('靈犀感應失敗，請稍後再試。');
    } finally {
      setIsOracleGenerating(false);
    }
  };

  // Search Logic
  const filteredResults = useMemo(() => {
    if (!state.searchQuery.trim()) return { terms: [], corpus: [] };
    const query = state.searchQuery.toLowerCase();
    return {
      terms: allTerms.filter(t => 
        t.chineseTerm.toLowerCase().includes(query) || 
        t.englishTerm.toLowerCase().includes(query) || 
        t.abbreviation?.toLowerCase().includes(query) ||
        t.tags.some(tag => tag.toLowerCase().includes(query))
      ),
      corpus: allCorpora.filter(c => 
        c.chineseText.toLowerCase().includes(query) || 
        c.englishText.toLowerCase().includes(query) ||
        c.keywords.some(k => k.toLowerCase().includes(query))
      )
    };
  }, [state.searchQuery, allTerms, allCorpora]);

  // Views
  const renderHome = () => (
    <div className="space-y-8 pb-32">
      {/* Hero Search */}
      <div className="bg-[#EEEAE3] border-b border-[#2C2C2C]/10 px-8 pt-20 pb-16 relative overflow-hidden">
        {/* Ink Wash effect */}
        <div className="absolute top-0 right-0 w-full h-full opacity-10 pointer-events-none">
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-[#2C2C2C] rounded-full blur-[100px]"></div>
          <div className="absolute bottom-10 left-10 w-40 h-40 bg-[#A52A2A] rounded-full blur-[80px]"></div>
        </div>
        
        <div className="relative z-10 text-center">
          <div className="mb-6 flex justify-center">
             <div className="w-16 h-16 border-2 border-[#2C2C2C] flex items-center justify-center rotate-45">
                <span className="text-2xl font-black -rotate-45 text-[#2C2C2C]">AI</span>
             </div>
          </div>
          <h1 className="text-3xl font-black text-[#2C2C2C] mb-3 tracking-[0.2em] font-sans">
            智能 · 译典
          </h1>
          <p className="text-gray-500 text-xs tracking-[0.4em] mb-10 flex items-center justify-center gap-2">
             <span className="w-8 h-[1px] bg-gray-300"></span>
             AI BILINGUAL CORPUS
             <span className="w-8 h-[1px] bg-gray-300"></span>
          </p>
          
          <div 
            onClick={() => navigate('search')}
            className="flex items-center gap-3 bg-white/60 backdrop-blur-sm border border-[#2C2C2C]/10 p-5 rounded-sm text-gray-400 cursor-pointer shadow-sm active:scale-[0.98] transition-all max-w-sm mx-auto"
          >
            <Search size={18} className="text-[#A52A2A]" />
            <span className="text-sm tracking-widest">搜术语、查定义...</span>
          </div>
        </div>
      </div>

      {/* Quick Acts */}
      <div className="px-8 -mt-8">
        <div className="bg-[#F5F2ED] border border-[#2C2C2C]/10 p-5 shadow-lg grid grid-cols-4 gap-4">
          {[
            { icon: Grid, label: '目录', view: 'categories' as const },
            { icon: Heart, label: '收藏', view: 'favorites' as const },
            { icon: PlusCircle, label: '新增', view: 'contribute' as const },
            { icon: TrendingUp, label: '热点', view: 'search' as const },
          ].map(item => (
            <button 
              key={item.label} 
              onClick={() => navigate(item.view)}
              className="flex flex-col items-center gap-2 group"
            >
              <div className="w-12 h-12 border border-[#2C2C2C]/10 bg-white flex items-center justify-center text-[#2C2C2C] group-active:border-[#A52A2A] group-active:text-[#A52A2A] transition-colors shadow-sm">
                <item.icon size={20} />
              </div>
              <span className="text-[10px] font-bold text-gray-500 tracking-tighter">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Category Hot List */}
      <section className="px-8">
        <SectionHeader title="章回分類" />
        <div className="flex gap-4 overflow-x-auto no-scrollbar pb-4 -mx-1 px-1">
          {Object.values(Category).slice(0, 6).map(cat => (
            <CategoryChip key={cat} category={cat} onClick={() => navigate('categoryDetail', null, cat)} />
          ))}
        </div>
      </section>

      {/* Recent or Recommendations */}
      <section className="px-8 flex gap-8">
        <div className="w-12 pt-16">
           <div className="vertical-rl text-xs font-black text-[#A52A2A]/40 tracking-[0.5em] h-full flex items-center">
              最近阅览 · RECENT READS
           </div>
        </div>
        <div className="flex-1 space-y-6">
          {allTerms.slice(0, 3).map(term => (
            <TermCard key={term.id} term={term} onClick={() => navigate('termDetail', term.id)} />
          ))}
        </div>
      </section>

      {/* Featured Corpus */}
      <section className="px-8 pt-10">
        <SectionHeader title="經典語料" icon={BookOpen} />
        <div className="space-y-6">
          {allCorpora.slice(0, 3).map(c => (
            <CorpusCard key={c.id} corpus={c} onClick={() => navigate('corpusDetail', c.id)} />
          ))}
        </div>
      </section>
    </div>
  );

  const renderSearch = () => (
    <div className="min-h-screen bg-[#F5F2ED] pb-32">
      <div className="bg-white px-8 pt-20 pb-6 sticky top-0 z-50 border-b border-[#2C2C2C]/10">
        <div className="flex items-center gap-5">
          <button onClick={goBack} className="text-[#2C2C2C] active:translate-x-[-2px] transition-transform">
            <ArrowLeft size={24} />
          </button>
          <div className="flex-1 relative">
            <input 
              autoFocus
              type="text"
              placeholder="關鍵詞搜索..."
              className="w-full h-12 bg-[#F5F2ED] border-b border-[#2C2C2C]/20 text-base focus:border-[#A52A2A] transition-all outline-none tracking-widest"
              value={state.searchQuery}
              onChange={(e) => setState(prev => ({ ...prev, searchQuery: e.target.value }))}
            />
          </div>
        </div>
      </div>

      <div className="p-8 space-y-10">
        {!state.searchQuery ? (
          <>
            <div>
              <h3 className="text-[10px] font-bold text-[#A52A2A] uppercase tracking-[0.3em] mb-6 flex items-center gap-3">
                <span className="w-4 h-[1px] bg-[#A52A2A]"></span> 最近查詢
              </h3>
              <div className="flex flex-wrap gap-3">
                {recentSearches.length > 0 ? recentSearches.map(s => (
                  <span key={s} className="px-3 py-1.5 border border-[#2C2C2C]/10 bg-white text-xs text-[#2C2C2C]">
                    {s}
                  </span>
                )) : <p className="text-xs text-gray-400 italic">無紀錄</p>}
              </div>
            </div>
          </>
        ) : (
          <div className="space-y-10">
            {filteredResults.terms.length > 0 && (
              <div>
                <SectionHeader title={`獲取詞條 (${filteredResults.terms.length})`} />
                <div className="space-y-6">
                  {filteredResults.terms.map(t => (
                    <TermCard key={t.id} term={t} onClick={() => navigate('termDetail', t.id)} />
                  ))}
                </div>
              </div>
            )}
            
            {filteredResults.corpus.length > 0 && (
              <div>
                <SectionHeader title={`獲取語料 (${filteredResults.corpus.length})`} />
                <div className="space-y-6">
                  {filteredResults.corpus.map(c => (
                    <CorpusCard key={c.id} corpus={c} onClick={() => navigate('corpusDetail', c.id)} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {state.searchQuery && filteredResults.terms.length === 0 && filteredResults.corpus.length === 0 && (
          <div className="py-20 text-center space-y-8 flex flex-col items-center">
            <div className="w-20 h-20 border border-dashed border-[#2C2C2C]/20 flex items-center justify-center opacity-30">
               <Sparkles size={40} />
            </div>
            <div className="space-y-2">
              <p className="text-xs text-gray-400 font-bold tracking-[0.4em]">本地阁中未见此词</p>
              <p className="text-[10px] text-gray-300 tracking-[0.2em] font-serif italic">The archive does not contain this term locally.</p>
            </div>
            
            <button 
              onClick={() => askOracle(state.searchQuery)}
              disabled={isOracleGenerating}
              className="px-10 py-5 bg-[#A52A2A] text-white text-xs font-black tracking-[0.5em] shadow-[8px_8px_0px_rgba(165,42,42,0.1)] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all flex items-center gap-3 disabled:opacity-50"
            >
              {isOracleGenerating ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
              启动 · AI 灵犀新增
            </button>
            <p className="text-[8px] text-gray-300 max-w-[200px] mx-auto leading-relaxed">
              点击后将调度 Gemini 2.0 模型，依据万博知识实时考据并录入典籍。
            </p>
          </div>
        )}
      </div>
    </div>
  );

  const renderTermDetail = () => {
    const term = allTerms.find(t => t.id === state.selectedId);
    if (!term) return null;
    const isFav = favorites.terms.includes(term.id);
    const isUserTerm = userTerms.some(ut => ut.id === term.id);

    return (
      <div className="min-h-screen bg-[#F5F2ED] pb-32 relative paper-texture">
        <div className="px-8 pt-20 pb-12 bg-white/40 border-b border-[#2C2C2C]/10">
          <div className="flex justify-between items-center mb-10">
            <button onClick={goBack} className="text-[#2C2C2C]">
              <ArrowLeft size={24} />
            </button>
            <div className="flex gap-4">
              {isUserTerm && (
                <button 
                  onClick={() => {
                    const confirmDelete = window.confirm('確定刪除此貢獻嗎？');
                    if (confirmDelete) {
                      saveUserTerms(userTerms.filter(ut => ut.id !== term.id));
                      goBack();
                    }
                  }}
                  className="w-10 h-10 border border-[#A52A2A]/20 flex items-center justify-center bg-white text-[#A52A2A] active:bg-red-50"
                >
                  <Trash2 size={20} />
                </button>
              )}
              <button 
                onClick={() => toggleFavorite('term', term.id)}
                className={`w-10 h-10 border flex items-center justify-center bg-white transition-colors ${
                  isFav ? 'border-[#A52A2A] text-[#A52A2A] bg-[#A52A2A]/5' : 'border-[#2C2C2C]/10'
                }`}
              >
                <Heart size={20} fill={isFav ? "currentColor" : "none"} />
              </button>
              <button 
                onClick={() => handleCopy(`${term.chineseTerm} - ${term.englishTerm}`, term.id)}
                className="w-10 h-10 border border-[#2C2C2C]/10 flex items-center justify-center bg-white active:bg-gray-50"
              >
                {copiedId === term.id ? <Check size={20} className="text-green-600" /> : <Copy size={20} />}
              </button>
            </div>
          </div>

          <div className="flex gap-6 items-start">
            <div className="w-10 h-10 bg-[#A52A2A] flex items-center justify-center text-white shrink-0 shadow-lg">
               <span className="text-sm font-black">AI</span>
            </div>
            <div className="flex-1">
              <span className="text-[10px] font-bold text-[#A52A2A] tracking-[0.3em] mb-2 inline-block">
                 {term.category}
              </span>
              <h1 className="text-3xl font-black text-[#2C2C2C] mb-2 leading-tight">{term.chineseTerm}</h1>
              <p className="text-base font-serif italic text-gray-500 uppercase tracking-widest">{term.englishTerm}</p>
            </div>
          </div>
        </div>

        <div className="px-8 pt-12 space-y-12">
          {/* Definitions */}
          <div className="grid grid-cols-1 gap-10">
            <div className="space-y-4">
              <h3 className="text-[10px] font-bold text-[#Jade] uppercase tracking-[0.5em] flex items-center gap-3">
                <span className="w-3 h-3 border border-[# Jade] rotate-45"></span> 詞彙釋义
              </h3>
              <p className="text-[#2C2C2C] leading-loose text-lg">{term.chineseDefinition}</p>
            </div>
            <div className="space-y-4">
              <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.5em] flex items-center gap-3">
                <span className="w-3 h-3 border border-gray-300 rotate-45 text-xs text-center flex items-center justify-center">EN</span>
              </h3>
              <p className="text-gray-500 italic leading-loose text-lg font-serif">{term.englishDefinition}</p>
            </div>
          </div>

          {/* Scenarios */}
          <div className="p-6 border border-[#2C2C2C]/10 bg-white/30 rounded-lg">
            <h3 className="text-[10px] font-bold text-[#A52A2A] uppercase tracking-[0.3em] mb-4">場景考量</h3>
            <div className="flex flex-wrap gap-3">
              {term.scenarios.map(s => (
                <span key={s} className="text-sm font-bold text-[#2C2C2C] flex items-center gap-2">
                   <div className="w-1.5 h-1.5 bg-[#A52A2A]"></div> {s}
                </span>
              ))}
            </div>
          </div>

          {/* Related Terms */}
          <div>
            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.3em] mb-6 underline underline-offset-8">連鎖詞目</h3>
            <div className="grid grid-cols-1 gap-4">
              {term.relatedTerms.map(rt => (
                <div key={rt} className="flex items-center justify-between p-5 bg-white border-b border-[#2C2C2C]/10 group active:bg-[#F5F2ED]">
                  <span className="font-bold text-[#2C2C2C] tracking-widest">{rt}</span>
                  <ChevronRight size={16} className="text-gray-300 group-hover:text-[#A52A2A]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderCorpusDetail = () => {
    const corpus = allCorpora.find(c => c.id === state.selectedId);
    if (!corpus) return null;
    const isFav = favorites.corpus.includes(corpus.id);

    return (
      <div className="min-h-screen bg-[#F5F2ED] pb-32 relative paper-texture">
        <div className="bg-white/40 px-8 pt-20 pb-12 border-b border-[#2C2C2C]/10">
          <div className="flex justify-between items-center mb-10">
            <button onClick={goBack} className="text-[#2C2C2C]">
              <ArrowLeft size={24} />
            </button>
            <div className="flex gap-4">
              <button 
                onClick={() => toggleFavorite('corpus', corpus.id)}
                className={`w-10 h-10 border flex items-center justify-center bg-white transition-colors ${
                  isFav ? 'border-[#A52A2A] text-[#A52A2A] bg-[#A52A2A]/5' : 'border-[#2C2C2C]/10'
                }`}
              >
                <Heart size={20} fill={isFav ? "currentColor" : "none"} />
              </button>
            </div>
          </div>

          <div className="space-y-10">
             <div className="relative p-8 border-2 border-[#2C2C2C] bg-white shadow-[8px_8px_0px_rgba(44,44,44,0.05)]">
               <h3 className="text-[10px] font-black text-[#A52A2A] uppercase tracking-[0.5em] mb-4">中文原文 · SOURCE</h3>
               <p className="text-xl font-bold leading-loose text-[#2C2C2C]">{corpus.chineseText}</p>
               <button 
                onClick={() => handleCopy(corpus.chineseText, `cn-${corpus.id}`)}
                className="absolute top-4 right-4 text-gray-300 active:text-[#A52A2A]"
               >
                 {copiedId === `cn-${corpus.id}` ? <Check size={18} className="text-green-600" /> : <Copy size={18} />}
               </button>
             </div>

             <div className="relative p-8 border border-[#2C2C2C]/10 bg-[#EEEAE3]/30">
               <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.5em] mb-4">英譯對照 · TARGET</h3>
               <p className="text-xl font-serif italic leading-loose text-gray-600">{corpus.englishText}</p>
               <button 
                onClick={() => handleCopy(corpus.englishText, `en-${corpus.id}`)}
                className="absolute top-4 right-4 text-gray-300 active:text-[#A52A2A]"
               >
                 {copiedId === `en-${corpus.id}` ? <Check size={18} className="text-green-600" /> : <Copy size={18} />}
               </button>
             </div>
          </div>
        </div>

        <div className="px-8 pt-12 space-y-12">
          <div className="grid grid-cols-2 gap-5">
            <div className="p-5 border border-[#2C2C2C]/10 bg-white">
              <span className="text-[10px] font-bold text-gray-400 uppercase block mb-2 tracking-tighter">语料类型</span>
              <span className="text-sm font-black text-[#2C2C2C]">{corpus.corpusType}</span>
            </div>
            <div className="p-5 border border-[#2C2C2C]/10 bg-white">
              <span className="text-[10px] font-bold text-gray-400 uppercase block mb-2 tracking-tighter">难度等级</span>
              <span className="text-sm font-black text-[#2C2C2C]">{corpus.difficultyLevel}</span>
            </div>
          </div>

          <div>
            <h3 className="text-[10px] font-bold text-[#Jade] uppercase tracking-[0.4em] mb-4">使用場景</h3>
            <p className="text-[#2C2C2C]/70 leading-loose border-l-2 border-[#2C2C2C]/5 pl-6">{corpus.scenario}</p>
          </div>

          <div>
            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.4em] mb-6 underline decoration-dotted">關鍵詞目</h3>
            <div className="flex flex-wrap gap-3">
              {corpus.keywords.map(k => (
                <span key={k} className="px-3 py-1.5 border border-[#2C2C2C]/10 text-[11px] font-bold text-[#2C2C2C]/60 bg-white">
                  {k}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderCategoryDetail = () => {
    const cat = state.selectedCategory;
    const catTerms = allTerms.filter(t => t.category === cat);

    return (
      <div className="min-h-screen bg-[#F5F2ED] pb-32 paper-texture">
        <div className="bg-white/60 px-8 pt-20 pb-10 border-b border-[#2C2C2C]/10 overflow-hidden relative">
           <div className="absolute top-0 right-0 opacity-5 pointer-events-none transform translate-x-1/4 -translate-y-1/4">
              <div className="w-64 h-64 border-[40px] border-[#A52A2A] rounded-full"></div>
           </div>
          
          <button onClick={goBack} className="text-[#2C2C2C] mb-8 active:translate-x-[-2px] transition-transform flex items-center gap-2">
            <ArrowLeft size={18} />
            <span className="text-[10px] font-bold tracking-[0.3em] uppercase">返回目次</span>
          </button>
          <h1 className="text-4xl font-black text-[#2C2C2C] tracking-[0.1em]">{cat}</h1>
          <p className="text-xs text-gray-400 mt-4 tracking-widest leading-relaxed">
            此領域共輯錄 <span className="text-[#A52A2A] font-bold mx-1">{catTerms.length}</span> 則 AI 專業術語。
          </p>
        </div>

        <div className="p-8 space-y-12">
           <div>
             <SectionHeader title="精選詞目" />
             <div className="space-y-6">
               {catTerms.map(t => (
                 <TermCard key={t.id} term={t} onClick={() => navigate('termDetail', t.id)} />
               ))}
             </div>
           </div>

           <div>
             <SectionHeader title="相關語料" />
             <div className="space-y-6">
               {allCorpora.slice(0, 5).map(c => (
                 <CorpusCard key={c.id} corpus={c} onClick={() => navigate('corpusDetail', c.id)} />
               ))}
             </div>
           </div>
        </div>
      </div>
    );
  };

  const renderCategories = () => (
    <div className="min-h-screen bg-[#F5F2ED] pb-32">
      <div className="bg-white px-8 pt-20 pb-8 border-b border-[#2C2C2C]/10 paper-texture">
        <h1 className="text-2xl font-black text-[#2C2C2C] tracking-[0.3em]">章回 · 目次</h1>
        <p className="text-xs text-gray-400 mt-2 tracking-widest uppercase">Select a domain of knowledge</p>
      </div>
      <div className="p-6 grid grid-cols-1 gap-4">
        {Object.values(Category).map((cat, idx) => (
          <motion.div
            key={cat}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('categoryDetail', null, cat)}
            className="bg-white p-6 border border-[#2C2C2C]/10 shadow-sm flex items-center justify-between group active:bg-[#EEEAE3] transition-colors"
          >
            <div className="flex items-center gap-5">
              <div className="w-10 h-10 border border-[#2C2C2C]/10 flex items-center justify-center text-gray-300 group-hover:text-[#A52A2A] group-hover:border-[#A52A2A]/40 transition-colors">
                <span className="text-xs font-serif italic">{(idx + 1).toString().padStart(2, '0')}</span>
              </div>
              <span className="text-base font-bold text-[#2C2C2C] tracking-widest">{cat}</span>
            </div>
            <ChevronRight size={18} className="text-gray-200 group-hover:text-[#2C2C2C]" />
          </motion.div>
        ))}
      </div>
    </div>
  );

  const renderFavorites = () => (
    <div className="min-h-screen bg-[#F5F2ED] pb-32 paper-texture">
      <div className="bg-white/80 px-8 pt-20 pb-10 border-b border-[#2C2C2C]/10 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#2C2C2C] tracking-[0.3em]">我的收藏</h1>
          <p className="text-[10px] font-bold text-gray-400 mt-2 tracking-widest uppercase">Your curated bilingual collection</p>
        </div>
        <div className="w-12 h-12 border-2 border-[#A52A2A] flex items-center justify-center text-[#A52A2A] rotate-45 scale-75">
           <Heart size={20} fill="currentColor" className="-rotate-45" />
        </div>
      </div>
      
      <div className="p-8 space-y-16">
        <section>
          <SectionHeader title={`术语卷 (${favorites.terms.length})`} />
          <div className="space-y-6">
            {favorites.terms.length > 0 ? (
              favorites.terms.map(id => {
                const term = allTerms.find(t => t.id === id);
                return term ? <TermCard key={id} term={term} onClick={() => navigate('termDetail', id)} /> : null;
              })
            ) : (
              <div className="p-16 border border-[#2C2C2C]/10 bg-white/40 text-center">
                 <p className="text-xs text-gray-300 tracking-widest font-black italic">尚无收藏</p>
              </div>
            )}
          </div>
        </section>

        <section>
          <SectionHeader title={`语料卷 (${favorites.corpus.length})`} icon={BookOpen} />
          <div className="space-y-6">
            {favorites.corpus.length > 0 ? (
              favorites.corpus.map(id => {
                const corpus = allCorpora.find(c => c.id === id);
                return corpus ? <CorpusCard key={id} corpus={corpus} onClick={() => navigate('corpusDetail', id)} /> : null;
              })
            ) : (
              <div className="p-16 border border-[#2C2C2C]/10 bg-white/40 text-center">
                 <p className="text-xs text-gray-300 tracking-widest font-black italic">尚無收藏</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );

  const renderContribute = () => {
    const [formData, setFormData] = useState<Partial<Term>>({
      chineseTerm: '',
      englishTerm: '',
      category: Category.LLM,
      difficultyLevel: DifficultyLevel.INTERMEDIATE,
      chineseDefinition: '',
      englishDefinition: '',
    });
    const [isGenerating, setIsGenerating] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!formData.chineseTerm || !formData.englishTerm) return;
      
      const newTerm: Term = {
        id: `u-${Date.now()}`,
        chineseTerm: formData.chineseTerm || '',
        englishTerm: formData.englishTerm || '',
        category: formData.category || Category.LLM,
        chineseDefinition: formData.chineseDefinition || '用戶手動添加之定義。',
        englishDefinition: formData.englishDefinition || 'Definition added by user.',
        scenarios: ['用戶貢獻'],
        commonMistranslations: [],
        relatedTerms: [],
        tags: ['用戶貢獻'],
        difficultyLevel: formData.difficultyLevel || DifficultyLevel.INTERMEDIATE,
        source: '用戶貢獻',
        updatedAt: new Date().toISOString().split('T')[0],
      };

      saveUserTerms([...userTerms, newTerm]);
      navigate('home');
    };

    const handleAIGenerate = async () => {
      if (!formData.chineseTerm && !formData.englishTerm) return;
      setIsGenerating(true);
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
        
        const prompt = `Please act as a professional AI translator. For the AI term "${formData.chineseTerm || formData.englishTerm}", provide a JSON object with: 
        {
          "chineseTerm": string (Simplified Chinese),
          "englishTerm": string,
          "chineseDefinition": string (professional and concise, Simplified Chinese),
          "englishDefinition": string (professional and concise),
          "category": one of [${Object.values(Category).join(', ')}]
        }
        Return ONLY valid JSON. Use Mainland China terminology style.`;

        const result = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: prompt
        });
        
        const text = result.text.replace(/```json|```/g, '').trim();
        const data = JSON.parse(text);
        
        setFormData(prev => ({
          ...prev,
          ...data
        }));
      } catch (error) {
        console.error('AI Generation failed:', error);
        alert('AI 續典失敗，請檢查網絡或手動輸入。');
      } finally {
        setIsGenerating(false);
      }
    };

    return (
      <div className="min-h-screen bg-[#F5F2ED] pb-32 paper-texture">
        <div className="bg-white/80 px-8 pt-20 pb-10 border-b border-[#2C2C2C]/10 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-[#2C2C2C] tracking-[0.3em]">續典 · 貢獻</h1>
            <p className="text-[10px] font-bold text-gray-400 mt-2 tracking-widest uppercase">Expand the bilingual archive</p>
          </div>
          <div className="w-12 h-12 border-2 border-[#A52A2A] flex items-center justify-center text-[#A52A2A] rotate-45 scale-75">
             <PlusCircle size={24} className="-rotate-45" />
          </div>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-6 bg-white p-8 border border-[#2C2C2C]/10 shadow-sm relative">
              <div className="absolute top-0 right-0 w-8 h-8 bg-[#A52A2A] flex items-center justify-center text-white">
                 <span className="text-[10px] font-black underline">文</span>
              </div>
              
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 tracking-widest">中文詞目 (Chinese Term)</label>
                <input 
                  type="text" 
                  className="w-full border-b border-[#2C2C2C]/20 py-2 outline-none focus:border-[#A52A2A] transition-colors"
                  value={formData.chineseTerm}
                  onChange={e => setFormData({ ...formData, chineseTerm: e.target.value })}
                  placeholder="例：大語言模型"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 tracking-widest">英譯詞目 (English Term)</label>
                <input 
                  type="text" 
                  className="w-full border-b border-[#2C2C2C]/20 py-2 outline-none focus:border-[#A52A2A] transition-colors"
                  value={formData.englishTerm}
                  onChange={e => setFormData({ ...formData, englishTerm: e.target.value })}
                  placeholder="e.g. Large Language Model"
                />
              </div>

              <div className="flex gap-4">
                 <button 
                  type="button"
                  disabled={isGenerating || (!formData.chineseTerm && !formData.englishTerm)}
                  onClick={handleAIGenerate}
                  className="flex-1 h-12 border border-[#A52A2A] text-[#A52A2A] text-xs font-black tracking-widest flex items-center justify-center gap-2 active:bg-[#A52A2A]/5 disabled:opacity-30 transition-all"
                >
                  {isGenerating ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                  AI 輔助填寫
                </button>
              </div>
            </div>

            <div className="space-y-6 bg-white/40 p-8 border border-dashed border-[#2C2C2C]/20">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-gray-400 tracking-widest">譯文釋義 (Definitions)</label>
                <textarea 
                  className="w-full bg-transparent border-b border-[#2C2C2C]/10 py-2 outline-none focus:border-[#A52A2A] transition-colors min-h-[100px] text-sm"
                  value={formData.chineseDefinition}
                  onChange={e => setFormData({ ...formData, chineseDefinition: e.target.value })}
                  placeholder="輸入詞彙之中文釋義..."
                />
                <textarea 
                  className="w-full bg-transparent border-b border-[#2C2C2C]/10 py-2 outline-none focus:border-[#A52A2A] transition-colors min-h-[100px] text-sm italic font-serif"
                  value={formData.englishDefinition}
                  onChange={e => setFormData({ ...formData, englishDefinition: e.target.value })}
                  placeholder="Enter English definition..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 tracking-widest">分錄</label>
                    <select 
                      className="w-full bg-transparent border-b border-[#2C2C2C]/20 py-2 text-xs outline-none"
                      value={formData.category}
                      onChange={e => setFormData({ ...formData, category: e.target.value as Category })}
                    >
                      {Object.values(Category).map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 tracking-widest">難易</label>
                    <select 
                      className="w-full bg-transparent border-b border-[#2C2C2C]/20 py-2 text-xs outline-none"
                      value={formData.difficultyLevel}
                      onChange={e => setFormData({ ...formData, difficultyLevel: e.target.value as DifficultyLevel })}
                    >
                      {Object.values(DifficultyLevel).map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                 </div>
              </div>
            </div>

            <button 
              type="submit"
              disabled={!formData.chineseTerm || !formData.englishTerm}
              className="w-full h-16 bg-[#2C2C2C] text-white text-base font-black tracking-[0.5em] shadow-xl active:scale-[0.98] disabled:opacity-20 transition-all uppercase"
            >
              提交錄入
            </button>
          </form>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-[480px] mx-auto bg-[#F5F2ED] min-h-screen shadow-2xl font-sans text-[#2C2C2C] relative selection:bg-[#A52A2A] selection:text-white">
      <AnimatePresence mode="wait">
        <motion.div
          key={state.currentView + (state.selectedId || '') + (state.selectedCategory || '')}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          {state.currentView === 'home' && renderHome()}
          {state.currentView === 'search' && renderSearch()}
          {state.currentView === 'categories' && renderCategories()}
          {state.currentView === 'termDetail' && renderTermDetail()}
          {state.currentView === 'corpusDetail' && renderCorpusDetail()}
          {state.currentView === 'categoryDetail' && renderCategoryDetail()}
          {state.currentView === 'favorites' && renderFavorites()}
          {state.currentView === 'contribute' && renderContribute()}
        </motion.div>
      </AnimatePresence>

      {/* Bottom Nav - Traditional Aesthetic */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] h-20 bg-white/80 backdrop-blur-xl border-t border-[#2C2C2C]/10 flex items-center justify-around px-8 z-[9999]">
        {[
          { icon: HomeIcon, view: 'home' as const, label: '主贴' },
          { icon: Search, view: 'search' as const, label: '搜索' },
          { icon: PlusCircle, view: 'contribute' as const, label: '續典' },
          { icon: Grid, view: 'categories' as const, label: '目次' },
          { icon: Heart, view: 'favorites' as const, label: '珍藏' },
        ].map(item => {
          const isActive = state.currentView === item.view || 
            (item.view === 'home' && (state.currentView === 'termDetail' || state.currentView === 'corpusDetail')) ||
            (item.view === 'categories' && state.currentView === 'categoryDetail') ||
            (item.view === 'contribute' && state.currentView === 'contribute');
          
          return (
            <button
              key={item.label}
              onClick={() => navigate(item.view)}
              className="flex flex-col items-center gap-1 group"
            >
              <div className={`transition-all duration-500 pb-1 ${
                isActive ? 'text-[#A52A2A] scale-110' : 'text-gray-300'
              }`}>
                <item.icon size={22} />
              </div>
              <span className={`text-[9px] font-bold tracking-tighter ${isActive ? 'text-[#A52A2A]' : 'text-gray-300 opacity-0'} transition-opacity`}>
                {item.label}
              </span>
              {isActive && (
                <motion.div 
                  layoutId="activeTabUnderline"
                  className="w-4 h-[2px] bg-[#A52A2A] mt-1"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
