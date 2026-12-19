import React from 'react';
import { LabState } from '../types';

interface GlassPreviewProps {
  lab: LabState;
}

function computeLiquidColor(lab: LabState): { top: string; bottom: string; glow: string } {
  const ids = [
    lab.coreSpiritId,
    lab.useSplitBase ? lab.splitSpiritId : '',
    lab.modifierId,
    lab.secondModifierId,
    lab.topperId,
  ];

  if (lab.templateId === 'flip') {
    return { top: '#E8C38B', bottom: '#B8783E', glow: 'rgba(232,195,139,0.24)' };
  }
  if (ids.includes('st-george-nola-coffee')) {
    return { top: '#5B3420', bottom: '#1F110A', glow: 'rgba(130,78,44,0.28)' };
  }
  if (ids.includes('creme-de-violette')) {
    return { top: '#A99FD4', bottom: '#5D528E', glow: 'rgba(142,130,204,0.28)' };
  }
  if (ids.includes('green-chartreuse')) {
    return { top: '#B6C96E', bottom: '#6C8436', glow: 'rgba(164,192,92,0.26)' };
  }
  if (ids.includes('campari')) {
    return { top: '#D93B3B', bottom: '#7A1618', glow: 'rgba(217,59,59,0.28)' };
  }
  if (ids.includes('cocchi-torino') || ids.includes('dolin-rouge') || ids.includes('carpano-antica')) {
    return { top: '#B94538', bottom: '#5E1A18', glow: 'rgba(185,69,56,0.25)' };
  }
  if (ids.includes('cardenal-mendoza') || ids.includes('appleton-12-rum')) {
    return { top: '#9B4B22', bottom: '#491F0D', glow: 'rgba(155,75,34,0.25)' };
  }
  if (
    ids.includes('rittenhouse-rye') ||
    ids.includes('eh-taylor-bourbon') ||
    ids.includes('pf-1840-cognac') ||
    ids.includes('pf-ambre-cognac') ||
    ids.includes('berneroy-calvados') ||
    ids.includes('busnel-calvados') ||
    ids.includes('lairds-bib') ||
    ids.includes('benedictine') ||
    ids.includes('pf-dry-curacao') ||
    ids.includes('grand-marnier')
  ) {
    if (lab.citrusOz > 0) {
      return { top: '#E8B75C', bottom: '#C07C2A', glow: 'rgba(232,183,92,0.25)' };
    }
    return { top: '#D4923A', bottom: '#7C4214', glow: 'rgba(212,146,58,0.24)' };
  }
  if (ids.includes('brut-champagne') || ids.includes('kirkland-prosecco')) {
    return { top: '#F3E7B8', bottom: '#D6BF73', glow: 'rgba(243,231,184,0.24)' };
  }
  if (lab.citrusOz > 0) {
    return { top: '#E9E4B0', bottom: '#B8B86A', glow: 'rgba(233,228,176,0.22)' };
  }
  return { top: '#E6ECEE', bottom: '#B4C4C9', glow: 'rgba(210,225,230,0.2)' };
}

export const GlassPreview: React.FC<GlassPreviewProps> = ({ lab }) => {
  const { top, bottom, glow } = computeLiquidColor(lab);
  const isRocks = lab.templateId === 'old-fashioned';
  const isHighball = lab.templateId === 'highball';

  return (
    <div className="relative flex items-center justify-center w-28 h-32 shrink-0">
      <div
        className="absolute inset-2 rounded-full blur-2xl transition-colors duration-500"
        style={{ background: glow }}
      />
      <svg width="104" height="122" viewBox="0 0 104 122" className="relative z-10">
        <defs>
          <linearGradient id="liquidGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={top} />
            <stop offset="100%" stopColor={bottom} />
          </linearGradient>
        </defs>

        {isRocks ? (
          /* Double Old-Fashioned Glass */
          <g>
            <path
              d="M20 34 L25 104 Q26 110 34 110 L70 110 Q78 110 79 104 L84 34 Z"
              fill="rgba(255,255,255,0.03)"
              stroke="rgba(243,235,224,0.38)"
              strokeWidth="1.5"
            />
            <path
              d="M22.5 58 L25.5 100 Q26.5 105 34 105 L70 105 Q77.5 105 78.5 100 L81.5 58 Z"
              fill="url(#liquidGrad)"
              opacity="0.9"
              className="transition-all duration-500"
            />
            {/* Big Ice Cube */}
            <rect
              x="36"
              y="55"
              width="32"
              height="32"
              rx="5"
              fill="rgba(255,255,255,0.18)"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="1"
              transform="rotate(-4 52 71)"
            />
            <ellipse cx="52" cy="34" rx="32" ry="4" fill="none" stroke="rgba(243,235,224,0.32)" strokeWidth="1.2" />
          </g>
        ) : isHighball ? (
          /* Tall Highball / Collins Glass */
          <g>
            <path
              d="M31 14 L34 108 Q34 113 40 113 L64 113 Q70 113 70 108 L73 14 Z"
              fill="rgba(255,255,255,0.03)"
              stroke="rgba(243,235,224,0.38)"
              strokeWidth="1.5"
            />
            <path
              d="M32.5 28 L34.5 106 Q35 110 40 110 L64 110 Q69 110 69.5 106 L71.5 28 Z"
              fill="url(#liquidGrad)"
              opacity="0.88"
              className="transition-all duration-500"
            />
            {/* Bubbles */}
            <circle cx="44" cy="46" r="1.5" fill="rgba(255,255,255,0.6)" />
            <circle cx="58" cy="58" r="1.8" fill="rgba(255,255,255,0.55)" />
            <circle cx="49" cy="74" r="1.3" fill="rgba(255,255,255,0.5)" />
            <circle cx="55" cy="38" r="1.4" fill="rgba(255,255,255,0.65)" />
            <ellipse cx="52" cy="14" rx="21" ry="3" fill="none" stroke="rgba(243,235,224,0.32)" strokeWidth="1.2" />
          </g>
        ) : (
          /* Chilled Coupe Glass */
          <g>
            <path
              d="M14 34 C14 58, 30 68, 52 68 C74 68, 90 58, 90 34 Z"
              fill="rgba(255,255,255,0.03)"
              stroke="rgba(243,235,224,0.38)"
              strokeWidth="1.5"
            />
            <path
              d="M17.5 41 C18.5 58, 32 65.5, 52 65.5 C72 65.5, 85.5 58, 86.5 41 Z"
              fill="url(#liquidGrad)"
              opacity="0.92"
              className="transition-all duration-500"
            />
            {lab.templateId === 'flip' && (
              <ellipse cx="52" cy="41" rx="34.5" ry="3.5" fill="#F6EAD5" opacity="0.85" />
            )}
            <ellipse cx="52" cy="34" rx="38" ry="4.5" fill="none" stroke="rgba(243,235,224,0.32)" strokeWidth="1.2" />
            {/* Stem & Base */}
            <line x1="52" y1="68" x2="52" y2="110" stroke="rgba(243,235,224,0.38)" strokeWidth="2.2" />
            <ellipse cx="52" cy="111" rx="22" ry="3.5" fill="none" stroke="rgba(243,235,224,0.38)" strokeWidth="1.5" />
          </g>
        )}
      </svg>
    </div>
  );
};
