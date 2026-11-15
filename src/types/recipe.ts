export interface Ingredient {
  id: string;
  name: string;
  amount?: number | null;
  unit?: string | null;
  originalText: string;
  section?: string | null;
}

export interface InstructionStep {
  id: string;
  stepNumber: number;
  instruction: string;
  timerMinutes?: number | null;
  section?: string | null;
}

export interface Recipe {
  id: string;
  title: string;
  summary?: string;
  source?: string;
  sourceUrl?: string;
  prepTimeMinutes?: number;
  cookTimeMinutes?: number;
  servings: number;
  tags: string[];
  imageUrl?: string;
  ingredients: Ingredient[];
  instructions: InstructionStep[];
  notes?: string;
  createdAt: string;
  favorite?: boolean;
}

export interface CookingState {
  recipeId: string;
  scaledServings: number;
  checkedIngredients: Record<string, boolean>;
  completedSteps: Record<string, boolean>;
  activeTimer?: {
    stepId: string;
    totalSeconds: number;
    remainingSeconds: number;
    isRunning: boolean;
  } | null;
}
