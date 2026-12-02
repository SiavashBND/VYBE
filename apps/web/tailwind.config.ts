import type { Config } from 'tailwindcss';
import vybePreset from '@vybe/ui/tailwind-preset';

const config: Config = {
  presets: [vybePreset as Config],
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      keyframes: {
        stamp: {
          '0%': { transform: 'scale(2.4) rotate(-25deg)', opacity: '0' },
          '60%': { transform: 'scale(0.92) rotate(-8deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(-10deg)', opacity: '1' },
        },
        rise: {
          '0%': { transform: 'translateY(12px)', opacity: '0' },
          '100%': { transform: 'none', opacity: '1' },
        },
      },
      animation: {
        stamp: 'stamp 450ms cubic-bezier(.2,.9,.3,1.2) both',
        rise: 'rise 250ms ease-out both',
      },
    },
  },
};

export default config;
