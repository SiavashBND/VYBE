import type { Config } from 'tailwindcss';
import vybePreset from '@vybe/ui/tailwind-preset';

const config: Config = {
  presets: [vybePreset as Config],
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
};

export default config;
