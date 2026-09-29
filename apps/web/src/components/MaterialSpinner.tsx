import React from 'react';

export interface MaterialSpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  strokeWidth?: number;
  color?: string;
  className?: string;
}

const sizeMap: Record<string, number> = {
  xs: 14,
  sm: 18,
  md: 24,
  lg: 32,
  xl: 44,
};

export const MaterialSpinner: React.FC<MaterialSpinnerProps> = ({
  size = 'md',
  strokeWidth = 3.5,
  color,
  className = '',
}) => {
  const pixelSize = typeof size === 'number' ? size : sizeMap[size] || 24;

  return (
    <div
      role="status"
      aria-label="載入中"
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: pixelSize, height: pixelSize }}
    >
      <svg
        className="material-spinner w-full h-full"
        viewBox="25 25 50 50"
      >
        <circle
          className={`material-spinner-circle ${!color ? 'stroke-[#E6F040]' : ''}`}
          style={color ? { stroke: color } : undefined}
          cx="50"
          cy="50"
          r="20"
          fill="none"
          strokeWidth={strokeWidth}
          strokeMiterlimit="10"
        />
      </svg>
    </div>
  );
};
