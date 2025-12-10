import React from 'react';
import clsx from 'clsx';

import { colors, fonts, radii, spacing } from './theme';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
type ButtonSize = 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'lg',
  fullWidth,
  className,
  style,
  children,
  ...rest
}) => {
  const paddingY = size === 'lg' ? spacing.sm : spacing.xs;
  const paddingX = size === 'lg' ? spacing.lg : spacing.md;

  let background = colors.primary;
  let border = colors.primary;
  let color = '#ffffff';

  if (variant === 'secondary') {
    background = colors.surface;
    border = colors.borderSubtle;
    color = colors.textPrimary;
  }
  if (variant === 'ghost') {
    background = 'transparent';
    border = 'transparent';
    color = colors.textPrimary;
  }

  return (
    <button
      {...rest}
      className={clsx(className)}
      style={{
        fontFamily: fonts.sans,
        fontSize: 13,
        fontWeight: 500,
        borderRadius: radii.md,
        border: `1px solid ${border}`,
        background,
        color,
        padding: `${paddingY}px ${paddingX}px`,
        width: fullWidth ? '100%' : undefined,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        cursor: rest.disabled ? 'not-allowed' : 'pointer',
        boxShadow: variant === 'primary' ? '0 10px 30px rgba(37,99,235,0.25)' : 'none',
        transition: 'background 120ms ease-out, box-shadow 120ms ease-out, transform 120ms ease-out',
        ...style,
      }}
      onMouseDown={(e) => {
        rest.onMouseDown?.(e);
      }}
    >
      {children}
    </button>
  );
};


