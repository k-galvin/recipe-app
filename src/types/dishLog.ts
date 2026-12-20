export type DishCourse = 'main' | 'pastry' | 'coffee_tea' | 'starter' | 'dessert' | 'drink';

export interface FieldGuideSpotSummary {
  id: string;
  name: string;
  city: string;
  neighborhood: string;
  category: string;
  status: string;
}

export interface RestaurantDish {
  id: string;
  spotId?: string | null;
  spotName: string;
  city: string;
  neighborhood: string;
  dishName: string;
  course: DishCourse;
  mustReorder: boolean;
  rating: number; // 1–5
  imageUrl?: string | null;
  notes: string;
  recipeId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const DISH_COURSES: { key: DishCourse; label: string }[] = [
  { key: 'main', label: 'Main' },
  { key: 'pastry', label: 'Pastry' },
  { key: 'coffee_tea', label: 'Coffee & Tea' },
  { key: 'starter', label: 'Starter / Side' },
  { key: 'dessert', label: 'Dessert' },
  { key: 'drink', label: 'Drink' },
];
