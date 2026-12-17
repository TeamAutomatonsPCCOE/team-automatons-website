'use client';

import { useRef } from 'react';

/**
 * A graphite panel with registration marks at its corners and a soft light
 * that follows the cursor across it.
 */
export function Panel({ children, className = '', as: Tag = 'div', glow = true, ...rest }) {
  const ref = useRef(null);
  const onMove = (event) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    el.style.setProperty('--my', `${event.clientY - rect.top}px`);
  };
  return (
    <Tag ref={ref} onPointerMove={glow ? onMove : undefined} className={`panel group/panel overflow-hidden ${className}`} {...rest}>
      <span aria-hidden className="corners pointer-events-none absolute inset-2 rounded-[0.6rem] opacity-60" />
      {glow && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/panel:opacity-100"
          style={{ background: 'radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), rgb(139 92 246 / 0.14), transparent 60%)' }}
        />
      )}
      <div className="relative">{children}</div>
    </Tag>
  );
}
