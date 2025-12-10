import React from 'react';
import clsx from 'clsx';

import { colors, fonts } from './theme';

type Variant =
  | 'titleLg'
  | 'titleMd'
  | 'titleSm'
  | 'body'
  | 'bodySm'
  | 'label'
  | 'mono';

export interface TypographyProps extends React.HTMLAttributes<HTMLElement> {
  variant?: Variant;
  weight?: 400 | 500 | 600 | 700;
  as?: keyof JSX.IntrinsicElements;
  muted?: boolean;
}

const baseStyle: React.CSSProperties = {
  fontFamily: fonts.sans,
  color: colors.textPrimary,
};

const variantStyles: Record<Variant, React.CSSProperties> = {
  titleLg: { fontSize: 20, lineHeight: '28px', fontWeight: 600 },
  titleMd: { fontSize: 16, lineHeight: '24px', fontWeight: 600 },
  titleSm: { fontSize: 14, lineHeight: '20px', fontWeight: 600 },
  body: { fontSize: 13, lineHeight: '20px', fontWeight: 400 },
  bodySm: { fontSize: 12, lineHeight: '18px', fontWeight: 400 },
  label: { fontSize: 11, lineHeight: '16px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 },
  mono: { fontSize: 12, lineHeight: '18px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas' },
};

export const Typography: React.FC<TypographyProps> = ({
  variant = 'body',
  weight,
  as,
  muted,
  style,
  className,
  children,
  ...rest
}) => {
  if (!children) return null;

  const Tag = as ?? (variant.startsWith('title') ? 'h3' : 'p');
  const variantStyle = variantStyles[variant];

  return (
    <Tag
      {...rest}
      className={clsx(className)}
      style={{
        ...baseStyle,
        ...variantStyle,
        fontWeight: weight ?? variantStyle.fontWeight,
        color: muted ? colors.textSecondary : colors.textPrimary,
        margin: 0,
        ...style,
      }}
    >
      {children}
    </Tag>
  );
};


