/**
 * M2BrandEmblem Component
 * Default M2 Intelligence AI monogram inside a crisp circular ring
 * matching the signature chart-area blue-ash palette (#dfe4ec / #d0def2 / #7ca2d6).
 */

import React from 'react';

interface M2BrandEmblemProps {
  size?: 'sm' | 'md' | 'lg';
  animate?: boolean;
  className?: string;
}

export const M2BrandEmblem: React.FC<M2BrandEmblemProps> = ({
  size = 'sm',
  animate = false,
  className = '',
}) => {
  const dimensionClass =
    size === 'lg'
      ? 'w-14 h-14 text-lg'
      : size === 'md'
      ? 'w-10 h-10 text-sm'
      : 'w-7 h-7 text-[10px]';

  const ringWidthClass = size === 'lg' ? 'border-[2.5px]' : 'border-2';

  return (
    <span
      role="img"
      aria-label="M2 Intelligence AI"
      className={`m2-brand-emblem relative inline-flex items-center justify-center rounded-full shrink-0 select-none ${dimensionClass} ${ringWidthClass} border-[#7ca2d6] dark:border-[#6387b8] bg-[linear-gradient(135deg,#dfe4ec_0%,#d0def2_48%,#d4e1f4_100%)] dark:bg-[linear-gradient(135deg,#181c23_0%,#172336_50%,#1b2940_100%)] text-stone-950 dark:text-white font-black tracking-tight shadow-xs ${
        animate ? 'm2-emblem-research-ring' : ''
      } ${className}`}
    >
      {/* Inner concentric chart-area cycle ring */}
      <span
        aria-hidden="true"
        className="absolute inset-[2px] rounded-full border border-[#9cb7dc]/80 dark:border-[#496996]/80 pointer-events-none z-10"
      />
      <span className="relative z-20 leading-none">M2</span>
    </span>
  );
};
