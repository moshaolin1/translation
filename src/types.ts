/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum DifficultyLevel {
  BEGINNER = 'Beginner',
  INTERMEDIATE = 'Intermediate',
  ADVANCED = 'Advanced',
  EXPERT = 'Expert'
}

export enum Category {
  LLM = 'LLM',
  ML = 'Machine Learning',
  DL = 'Deep Learning',
  NLP = 'NLP',
  CV = 'Computer Vision',
  MULTIMODAL = 'Multimodal',
  SPEECH = 'Speech Recognition',
  AGENT = 'Agent',
  RETRIEVAL = 'Retrieval & Search',
  VECTOR_DB = 'Vector Database',
  INFERENCE = 'Inference',
  TRAINING = 'Training',
  FINE_TUNING = 'Fine-tuning',
  EVALUATION = 'Evaluation',
  DATA_ANNOTATION = 'Data Annotation',
  AI_SAFETY = 'AI Safety',
  AI_PRODUCT = 'AI Product & Commercialization',
  ARCHITECTURE = 'Architecture',
  ALIGNMENT = 'Alignment',
  OPTIMIZATION = 'Optimization'
}

export enum CorpusType {
  TERM_EXPLAIN = 'Terminology Explanation',
  PRODUCT_INTRO = 'Product Introduction',
  TECH_DOC = 'Technical Documentation',
  ACADEMIC = 'Academic Expression',
  BUSINESS = 'Business Communication',
  TRAINING_MAT = 'Training Material',
  MEETING = 'Meeting Expression',
  MARKETING = 'Marketing Copy'
}

export interface Term {
  id: string;
  chineseTerm: string;
  englishTerm: string;
  abbreviation?: string;
  chineseDefinition: string;
  englishDefinition: string;
  category: Category;
  scenarios: string[];
  commonMistranslations: string[];
  relatedTerms: string[]; // IDs or names
  tags: string[];
  difficultyLevel: DifficultyLevel;
  source: string;
  updatedAt: string;
}

export interface Corpus {
  id: string;
  chineseText: string;
  englishText: string;
  corpusType: CorpusType;
  scenario: string;
  keywords: string[];
  linkedTerms: string[]; // IDs or names of related terms
  difficultyLevel: DifficultyLevel;
  source: string;
  isFavorite: boolean;
  updatedAt: string;
}

export type ViewType = 'home' | 'search' | 'categories' | 'favorites' | 'termDetail' | 'corpusDetail' | 'categoryDetail' | 'contribute';

export interface AppState {
  currentView: ViewType;
  selectedId: string | null;
  selectedCategory: Category | null;
  history: string[]; // stack of views for back navigation? Or just flat history.
  searchQuery: string;
}
