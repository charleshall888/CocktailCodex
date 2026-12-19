import React from 'react';
import { FlavorProfile } from '../types';

interface FlavorRadarProps {
  balance: FlavorProfile;
  accentColor?: string;
}

const AXES: { key: keyof FlavorProfile; label: string }[] = [
  { key: 'strength', label: 'Strength' },
  { key: 'sweetness', label: 'Sweet' },
  { key: 'acidity', label: 'Acid' },
  { key: 'bitterSpice', label: 'Spice / Bitter' },
  { key: 'fruitBotanical', label: 'Botanical' },
];

export const FlavorRadar: React.FC<FlavorRadarProps> = ({ balance, accentColor = '#D4A253' }) => {
  const size = 210;
  const cx = size / 2;
  const cy = size / 2 + 4;
  const maxR = 68;

  const getPoint = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / AXES.length - Math.PI / 2;
    const r = (Math.max(0.6, Math.min(10, value)) / 10) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const rings = [2.5, 5, 7.5, 10];
  const dataPoints = AXES.map((axis, i) => getPoint(i, balance[axis.key]));
  const polygonPath = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        <defs>
          <radialGradient id="radarFill" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.42" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.12" />
          </radialGradient>
        </defs>

        {/* Concentric pentagon rings */}
        {rings.map((ring) => {
          const pts = AXES.map((_, i) => getPoint(i, ring))
            .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
            .join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke="rgba(243,235,224,0.1)"
              strokeWidth={ring === 10 ? 1 : 0.75}
            />
          );
        })}

        {/* Axis spokes */}
        {AXES.map((axis, i) => {
          const end = getPoint(i, 10);
          const labelPt = getPoint(i, 12.6);
          return (
            <g key={axis.key}>
              <line
                x1={cx}
                y1={cy}
                x2={end.x}
                y2={end.y}
                stroke="rgba(243,235,224,0.12)"
                strokeWidth="0.8"
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-[#B9AA96] text-[9.5px] font-medium tracking-wider uppercase"
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        {/* Active data polygon */}
        <polygon
          points={polygonPath}
          fill="url(#radarFill)"
          stroke={accentColor}
          strokeWidth="2"
          strokeLinejoin="round"
          className="transition-all duration-300"
        />

        {/* Vertex dots */}
        {dataPoints.map((pt, i) => (
          <circle
            key={i}
            cx={pt.x}
            cy={pt.y}
            r="3"
            fill="#0D0B09"
            stroke={accentColor}
            strokeWidth="2"
            className="transition-all duration-300"
          />
        ))}
      </svg>
    </div>
  );
};
