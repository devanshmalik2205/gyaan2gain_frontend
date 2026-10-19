import './GlassButton.css';

// Ported from Uiverse.io "glass button" by shokat_2650. Selectors are scoped (the original styled every <button>),
// and the colours are has light and dark variants (see GlassButton.css). Use `full` for a full-width button.
export default function GlassButton({ children, className = '', full = false, type = 'button', ...props }) {
  return (
    <div className={`glass-btn-wrap ${full ? 'glass-btn-full' : ''} ${className}`}>
      <button type={type} className="glass-btn" {...props}><span>{children}</span></button>
      <div className="glass-btn-shadow" aria-hidden="true" />
    </div>
  );
}
