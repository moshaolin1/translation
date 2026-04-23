import React from 'react';
import { motion } from 'motion/react';
import { Copy, Heart, ChevronRight, Info, BookOpen, ExternalLink, Globe } from 'lucide-react';
import { Term, Corpus, CorpusType, Category } from '../types';

export const Card = ({ children, className = '', onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) => (
  <motion.div
    whileTap={onClick ? { scale: 0.98 } : undefined}
    onClick={onClick}
    className={`bg-white border-b-2 border-r-2 border-[#2C2C2C]/10 p-5 shadow-[4px_4px_0px_rgba(44,44,44,0.05)] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all paper-texture ${className}`}
  >
    {children}
  </motion.div>
);

export const TermCard = ({ term, onClick }: { term: Term; onClick: () => void; key?: React.Key }) => {
  return (
    <Card onClick={onClick} className="border-l-4 border-l-[#A52A2A] group">
      <div className="flex justify-between items-start mb-3">
        <span className="text-[10px] font-bold text-[#A52A2A] tracking-widest uppercase bg-[#A52A2A]/5 px-2 py-0.5 border border-[#A52A2A]/20">
          {term.category}
        </span>
        <ChevronRight size={14} className="text-gray-300 group-hover:text-[#A52A2A]" />
      </div>
      <h3 className="text-xl font-bold text-[#2C2C2C] mb-1">{term.chineseTerm}</h3>
      <p className="text-xs font-serif italic text-gray-500 mb-4">{term.englishTerm}</p>
      <div className="flex items-center gap-3">
        <div className="h-[1px] flex-1 bg-[#2C2C2C]/10"></div>
        <div className="flex gap-2">
          {term.tags.slice(0, 2).map(tag => (
            <span key={tag} className="text-[9px] text-gray-400 font-medium">· {tag}</span>
          ))}
        </div>
      </div>
    </Card>
  );
};

export const CorpusCard = ({ corpus, onClick }: { corpus: Corpus; onClick: () => void; key?: React.Key }) => {
  return (
    <Card onClick={onClick} className="border-l-4 border-l-[#5A5A40] group">
      <div className="flex justify-between items-start mb-3">
        <span className="text-[10px] font-bold text-[#5A5A40] tracking-widest uppercase bg-[#5A5A40]/5 px-2 py-0.5 border border-[#5A5A40]/20">
          {corpus.corpusType}
        </span>
        <ChevronRight size={14} className="text-gray-300 group-hover:text-[#5A5A40]" />
      </div>
      <div className="space-y-3">
        <p className="text-base text-[#2C2C2C] leading-loose">{corpus.chineseText}</p>
        <div className="h-[1px] w-8 bg-[#2C2C2C]/20"></div>
        <p className="text-sm font-serif italic text-gray-500 leading-relaxed">{corpus.englishText}</p>
      </div>
    </Card>
  );
};

export const CategoryChip = ({ category, active, onClick }: { category: Category; active?: boolean; onClick: () => void; key?: React.Key }) => (
  <button
    onClick={onClick}
    className={`px-5 py-2.5 rounded-sm text-sm font-bold tracking-widest transition-all ${
      active 
        ? 'bg-[#A52A2A] text-[#F5F2ED] shadow-lg scale-105' 
        : 'bg-white text-[#2C2C2C] border border-[#2C2C2C]/10 hover:border-[#A52A2A]/40'
    }`}
  >
    {category}
  </button>
);

export const SectionHeader = ({ title, onSeeAll, icon: Icon }: { title: string; onSeeAll?: () => void; icon?: any }) => (
  <div className="flex items-center justify-between px-1 mb-6 mt-4 border-l-2 border-[#2C2C2C] pl-4">
    <div className="flex items-center gap-3">
      {Icon && <Icon size={18} className="text-[#A52A2A]" />}
      <h2 className="text-lg font-bold text-[#2C2C2C] tracking-widest">{title}</h2>
    </div>
    {onSeeAll && (
      <button onClick={onSeeAll} className="text-xs font-bold text-[#A52A2A] tracking-tighter active:opacity-70">
        覽全 · VIEW ALL
      </button>
    )}
  </div>
);
