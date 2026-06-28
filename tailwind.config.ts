import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Warm, weekend-ish surface palette
        bg: '#FAFAF9',
        surface: '#FFFFFF',
        border: '#E7E5E4',
        text: '#1C1917',
        muted: '#78716C',
        primary: '#EA580C',
        free: '#16A34A',
        paid: '#6B7280',
        // Category accents — one per category
        cat_arts: '#DB2777',
        cat_food: '#F97316',
        cat_fitness: '#16A34A',
        cat_community: '#2563EB',
        cat_education: '#7C3AED',
        cat_music: '#DC2626',
        cat_outdoor: '#059669',
        cat_family: '#EC4899',
        cat_tech: '#0891B2',
        cat_markets: '#CA8A04',
        cat_heritage: '#92400E',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'fade-up': {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.35s ease-out',
      },
    },
  },
  plugins: [],
}

export default config
