import type { Config } from 'tailwindcss';

/**
 * LONG & SHORT TOOL design system.
 * Premium dark fintech theme. Mobile & tablet first.
 * Colors are exposed as semantic tokens so components never hardcode hex values.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Surfaces
        base: {
          DEFAULT: '#101820', // Main background
          soft: '#17232E', // Secondary background
          card: '#1C2A36', // Card background
          raised: '#22323F', // Elevated / hover surface
        },
        // Brand + status
        long: '#16A36A', // LONG indicator / primary green
        short: '#E04F5F', // SHORT indicator / bearish red
        premium: '#D6A84F', // Premium gold
        neutralSignal: '#8A99A8', // NEUTRAL / WAIT
        // Text
        content: {
          DEFAULT: '#F5F7FA', // Primary text
          secondary: '#AAB8C5', // Secondary text
          muted: '#71828F', // Disabled / hint
          inverse: '#0B1217',
        },
        // Lines
        line: {
          DEFAULT: '#344452', // Border
          soft: '#26343F',
        },
        // Feedback
        success: '#16A36A',
        danger: '#E04F5F',
        warning: '#D6A84F',
        info: '#4C8DF6',
      },
      borderColor: {
        DEFAULT: '#344452',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
      },
      spacing: {
        // Touch target baseline
        touch: '2.75rem', // 44px
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.02), 0 8px 24px -12px rgba(0,0,0,0.6)',
        glow: '0 0 0 1px rgba(22,163,106,0.35), 0 8px 30px -12px rgba(22,163,106,0.45)',
      },
      screens: {
        // Device-class breakpoints (see spec section 2)
        xs: '320px',
        sm: '375px',
        ml: '431px', // large mobile
        md: '768px', // tablet portrait
        lg: '1024px', // tablet landscape
        xl: '1366px', // max supported tablet
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 160ms ease-out',
        'slide-up': 'slide-up 200ms ease-out',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
};

export default config;
