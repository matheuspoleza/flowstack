import React from 'react';

import { colors, fonts, radii, shadows, spacing } from './theme';
import { Typography } from './Typography';

export interface StepCardProps extends React.HTMLAttributes<HTMLDivElement> {
  kindLabel?: string;
  title: string;
  accentColor?: string;
  subtle?: boolean;
}

export const StepCard: React.FC<StepCardProps> = ({
  kindLabel,
  title,
  accentColor,
  subtle,
  style,
  children,
  ...rest
}) => {
  const headerColor = accentColor ?? '#475569';

  return (
    <div
      {...rest}
      style={{
        fontFamily: fonts.sans,
        borderRadius: radii.lg,
        background: colors.surface,
        boxShadow: subtle ? shadows.card : shadows.cardStrong,
        overflow: 'hidden',
        minWidth: 220,
        ...style,
      }}
    >
      {kindLabel && (
        <div
          style={{
            padding: `${spacing.xs}px ${spacing.md}px`,
            background: headerColor,
            color: '#f9fafb',
            fontSize: 11,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: 0.04,
          }}
        >
          {kindLabel}
        </div>
      )}
      <div
        style={{
          padding: `${spacing.sm}px ${spacing.md}px ${spacing.md}px`,
          background: colors.surfaceMuted,
        }}
      >
        <Typography variant="titleSm" style={{ marginBottom: 4 }}>
          {title}
        </Typography>
        {children}
      </div>
    </div>
  );
};


