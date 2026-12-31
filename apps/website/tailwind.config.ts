import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Cream & Coffee palette (keeping legacy aliases mapped for clean consistency)
        coffee: {
          DEFAULT: '#2C1A12',
          deep: '#1F120C',
          medium: '#4A2E20',
          hover: '#3A2318',
          muted: '#73584A',
        },
        caramel: {
          DEFAULT: '#A65D37',
          hover: '#8E4D2B',
          soft: '#EEDCC9',
        },
        latte: {
          DEFAULT: '#C69C72',
          soft: '#EDE0D1',
          border: '#E4D5C5',
        },
        cream: {
          DEFAULT: '#FBF5EE',
          card: '#FFFDF9',
          muted: '#F3E9DD',
        },
        // Remap forest/sage aliases to coffee/latte so all subpages automatically match
        forest: {
          DEFAULT: '#4A2E20',
          hover: '#352016',
          light: '#A65D37',
        },
        sage: {
          DEFAULT: '#8C6B56',
          soft: '#EDE0D1',
          muted: '#A68A73',
        },
      },
    },
  },
  plugins: [],
};

export default config;
