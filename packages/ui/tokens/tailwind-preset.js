/**
 * Tailwind preset that maps theme utilities to the CSS variables in tokens.css.
 * Apps must use these utilities, never raw hex colors.
 * @type {import('tailwindcss').Config}
 */
const rgb = (name) => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
  theme: {
    extend: {
      colors: {
        bg: rgb('bg'),
        surface: { DEFAULT: rgb('surface'), raised: rgb('surface-raised') },
        border: rgb('border'),
        text: { DEFAULT: rgb('text'), muted: rgb('text-muted') },
        accent: { from: rgb('accent-from'), to: rgb('accent-to'), on: rgb('on-accent') },
        success: rgb('success'),
      },
      backgroundImage: { accent: 'var(--accent-gradient)' },
      borderRadius: { card: 'var(--radius-card)', button: 'var(--radius-button)' },
      boxShadow: { soft: 'var(--shadow-soft)' },
      fontFamily: { sans: ['var(--font-sans)'] },
      transitionDuration: {
        fast: 'var(--motion-fast)',
        base: 'var(--motion-base)',
        slow: 'var(--motion-slow)',
      },
      minHeight: { touch: '44px' },
      minWidth: { touch: '44px' },
    },
  },
};
