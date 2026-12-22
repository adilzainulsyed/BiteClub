import React from 'react';

interface AvatarProps {
  initials: string;
  tone: string;
  textColor?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-16 w-16 text-lg',
};

export const Avatar: React.FC<AvatarProps> = ({
  initials,
  tone,
  textColor = '#FFFFFF',
  size = 'md',
  className = '',
}) => {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold tracking-tight select-none ${SIZE_CLASSES[size]} ${className}`}
      style={{ backgroundColor: tone, color: textColor }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
};
