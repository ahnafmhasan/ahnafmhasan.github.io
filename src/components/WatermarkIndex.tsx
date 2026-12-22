import React from 'react';

interface WatermarkIndexProps {
  index: number;
  variant?: 'tile' | 'compact';
  className?: string;
  style?: React.CSSProperties;
}

export function WatermarkIndex({
  index,
  variant = 'tile',
  className = 'text-[var(--min-primary)] opacity-[0.22]',
  style,
}: WatermarkIndexProps) {
  const formatted = String(index).padStart(2, '0');

  return (
    <span
      aria-hidden="true"
      className={`watermark-numeral-box ${
        variant === 'compact' ? 'watermark-numeral-box--compact' : ''
      }`}
    >
      <span className={`watermark-numeral-glyph ${className}`} style={style}>
        {formatted}
      </span>
    </span>
  );
}
