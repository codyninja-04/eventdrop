import type { Category } from './types'

export interface CategoryMeta {
  id: Category
  label: string
  emoji: string
  // Tailwind text/bg/border tokens map to the cat_* colors in tailwind.config.ts
  text: string
  bg: string
  // Raw hex for places Tailwind classes cannot reach (Mapbox pins, inline svg).
  hex: string
}

export const CATEGORIES: CategoryMeta[] = [
  { id: 'arts_culture', label: 'Arts & Culture', emoji: '🎨', text: 'text-cat_arts', bg: 'bg-cat_arts', hex: '#DB2777' },
  { id: 'food_drink', label: 'Food & Drink', emoji: '🍜', text: 'text-cat_food', bg: 'bg-cat_food', hex: '#F97316' },
  { id: 'fitness', label: 'Fitness', emoji: '🏃', text: 'text-cat_fitness', bg: 'bg-cat_fitness', hex: '#16A34A' },
  { id: 'community', label: 'Community', emoji: '🤝', text: 'text-cat_community', bg: 'bg-cat_community', hex: '#2563EB' },
  { id: 'education', label: 'Education', emoji: '📚', text: 'text-cat_education', bg: 'bg-cat_education', hex: '#7C3AED' },
  { id: 'music', label: 'Music', emoji: '🎵', text: 'text-cat_music', bg: 'bg-cat_music', hex: '#DC2626' },
  { id: 'outdoor', label: 'Outdoor', emoji: '🌳', text: 'text-cat_outdoor', bg: 'bg-cat_outdoor', hex: '#059669' },
  { id: 'family', label: 'Family', emoji: '👨‍👩‍👧', text: 'text-cat_family', bg: 'bg-cat_family', hex: '#EC4899' },
  { id: 'tech', label: 'Tech', emoji: '💻', text: 'text-cat_tech', bg: 'bg-cat_tech', hex: '#0891B2' },
  { id: 'markets', label: 'Markets', emoji: '🛍️', text: 'text-cat_markets', bg: 'bg-cat_markets', hex: '#CA8A04' },
  { id: 'heritage', label: 'Heritage', emoji: '🏛️', text: 'text-cat_heritage', bg: 'bg-cat_heritage', hex: '#92400E' },
]

const BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]))

export function categoryMeta(id: string): CategoryMeta {
  return (
    BY_ID.get(id as Category) ?? {
      id: 'community',
      label: 'Event',
      emoji: '📍',
      text: 'text-muted',
      bg: 'bg-paid',
      hex: '#6B7280',
    }
  )
}

export const CATEGORY_IDS: Category[] = CATEGORIES.map((c) => c.id)
