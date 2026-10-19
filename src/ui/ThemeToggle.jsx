import { Sun, Moon } from 'lucide-react';
import { useTheme } from './theme.jsx';

/** Round light/dark switch. Drop it anywhere; pass className to position it. */
export default function ThemeToggle({ className = '' }) {
  const { isDark, toggle } = useTheme();
  return (
    <button type="button" onClick={toggle} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} title={isDark ? 'Light mode' : 'Dark mode'}
      className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur transition-colors cursor-pointer
        border-indigo-900/15 bg-white/80 text-indigo-700 hover:bg-white shadow-sm
        dark:border-white/15 dark:bg-white/[0.06] dark:text-indigo-200 dark:hover:bg-white/10 dark:shadow-none
        focus-visible:outline-2 focus-visible:outline-indigo-500 ${className}`}>
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
