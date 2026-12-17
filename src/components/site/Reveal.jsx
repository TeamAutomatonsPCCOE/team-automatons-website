'use client';

import { motion, useReducedMotion } from 'motion/react';

/**
 * Fades and lifts its children into place the first time they scroll into
 * view. `delay` staggers siblings; `as` picks the element.
 */
export function Reveal({ children, delay = 0, y = 28, as = 'div', className = '', ...rest }) {
  const reduced = useReducedMotion();
  const Tag = motion[as] ?? motion.div;
  if (reduced) {
    const Plain = as;
    return (
      <Plain className={className} {...rest}>
        {children}
      </Plain>
    );
  }
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
