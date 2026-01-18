
export enum View {
  HOME = 'home',
  SEARCHING = 'searching',
  RESULTS = 'results',
  RECIPE = 'recipe',
  PRICING = 'pricing'
}

export interface Recipe {
  id: string;
  title: string;
  time: string;
  difficulty: 'Fácil' | 'Media' | 'Difícil';
  calories: string;
  description: string;
  ingredients: string[];
  steps: string[];
  image?: string;
  nutrients?: {
    protein: string;
    carbs: string;
    fat: string;
  };
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface UserState {
  isPro: boolean;
  generationsLeft: number;
  favorites: string[];
}
