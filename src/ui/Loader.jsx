import { Ring } from '@uiball/loaders';
import { useTheme } from './theme.jsx';
export default function Loader({ size = 32, color }) {
  const { isDark } = useTheme();
  return <Ring size={size} lineWeight={5} speed={2} color={color ?? (isDark ? '#818cf8' : '#4f46e5')} />;
}
