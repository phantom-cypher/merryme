import React from 'react';
import type { EmblemId } from '../types/greeting';

interface EmblemArtworkProps {
  emblem: EmblemId;
  color: string;
  size?: number;
  className?: string;
}

export const EmblemArtwork: React.FC<EmblemArtworkProps> = ({
  emblem,
  color,
  size = 56,
  className = '',
}) => {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 64 64',
    fill: 'none',
    className,
    'aria-hidden': true as const,
  };

  switch (emblem) {
    case 'tree':
      return (
        <svg {...common}>
          <path d="M32 9L34.2 14.5H40L35.2 18L37 23.5L32 20L27 23.5L28.8 18L24 14.5H29.8L32 9Z" fill={color} />
          <path
            d="M32 18L20 31H26L16 42H24L13 51H51L40 42H48L38 31H44L32 18Z"
            stroke={color}
            strokeWidth="2"
            fill={color}
            fillOpacity="0.14"
            strokeLinejoin="round"
          />
          <rect x="29" y="51" width="6" height="6" rx="1" fill={color} />
          <circle cx="28" cy="36" r="1.8" fill={color} />
          <circle cx="37" cy="40" r="1.8" fill={color} />
          <circle cx="24" cy="46" r="1.8" fill={color} />
          <circle cx="39" cy="47" r="1.8" fill={color} />
        </svg>
      );

    case 'wreath':
      return (
        <svg {...common}>
          <circle cx="32" cy="34" r="19" stroke={color} strokeWidth="2.2" strokeDasharray="3 3" />
          <circle cx="32" cy="34" r="15" stroke={color} strokeWidth="1.6" strokeOpacity="0.65" />
          <path
            d="M25 14C28 18 36 18 39 14M28 14L32 10L36 14"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="21" cy="23" r="2.1" fill={color} />
          <circle cx="43" cy="23" r="2.1" fill={color} />
          <circle cx="17" cy="37" r="2.1" fill={color} />
          <circle cx="47" cy="37" r="2.1" fill={color} />
          <circle cx="32" cy="52" r="2.3" fill={color} />
          <path d="M32 25L34 30H39L35 33L36.5 38L32 35L27.5 38L29 33L25 30H30L32 25Z" fill={color} fillOpacity="0.88" />
        </svg>
      );

    case 'snowflake':
      return (
        <svg {...common}>
          <g stroke={color} strokeWidth="2" strokeLinecap="round">
            <line x1="32" y1="8" x2="32" y2="56" />
            <line x1="11.2" y1="20" x2="52.8" y2="44" />
            <line x1="52.8" y1="20" x2="11.2" y2="44" />
            <path d="M27 14L32 19L37 14" />
            <path d="M27 50L32 45L37 50" />
            <path d="M16 17L19 24L12 25" />
            <path d="M48 47L45 40L52 39" />
            <path d="M48 17L45 24L52 25" />
            <path d="M16 47L19 40L12 39" />
          </g>
          <circle cx="32" cy="32" r="4" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1.6" />
        </svg>
      );

    case 'champagne':
      return (
        <svg {...common}>
          <path
            d="M19 14H29L27 30C26.5 34 22 36 22 36C22 36 17.5 34 17 30L19 14Z"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M35 16H45L47 32C46.5 36 42 38 42 38C42 38 37.5 36 37 32L35 16Z"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="22" y1="36" x2="22" y2="50" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <line x1="42" y1="38" x2="42" y2="50" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <line x1="16" y1="50" x2="28" y2="50" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <line x1="36" y1="50" x2="48" y2="50" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="11" r="1.8" fill={color} />
          <circle cx="28" cy="8" r="1.3" fill={color} />
          <circle cx="37" cy="9" r="1.4" fill={color} />
        </svg>
      );

    case 'cake':
      return (
        <svg {...common}>
          <rect x="14" y="34" width="36" height="16" rx="4" stroke={color} strokeWidth="2" />
          <rect x="20" y="24" width="24" height="10" rx="3" stroke={color} strokeWidth="2" />
          <path d="M14 41C18 44 22 44 26 41C30 38 34 38 38 41C42 44 46 44 50 41" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="32" y1="16" x2="32" y2="24" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M32 9C34.5 12 34.5 15 32 16C29.5 15 29.5 12 32 9Z" fill={color} />
          <line x1="11" y1="53" x2="53" y2="53" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'heart':
      return (
        <svg {...common}>
          <path
            d="M32 51C32 51 12 39 12 24.5C12 18 17 13 23 13C27 13 30.3 15.2 32 18.4C33.7 15.2 37 13 41 13C47 13 52 18 52 24.5C52 39 32 51 32 51Z"
            stroke={color}
            strokeWidth="2.1"
            fill={color}
            fillOpacity="0.14"
            strokeLinejoin="round"
          />
          <path
            d="M24 23C25.5 21 28 20.5 30 22"
            stroke={color}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'menorah':
      return (
        <svg {...common}>
          <line x1="32" y1="14" x2="32" y2="50" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="22" y1="50" x2="42" y2="50" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M14 22V28C14 35 22 39 32 39C42 39 50 35 50 28V22" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M20 22V28C20 32.5 25 35.5 32 35.5C39 35.5 44 32.5 44 28V22" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M26 22V27C26 30 28.5 32 32 32C35.5 32 38 30 38 27V22" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
          {[14, 20, 26, 32, 38, 44, 50].map((x, idx) => (
            <circle key={x} cx={x} cy={idx === 3 ? 11 : 19} r="1.7" fill={color} />
          ))}
        </svg>
      );

    case 'lantern':
      return (
        <svg {...common}>
          <line x1="32" y1="8" x2="32" y2="15" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M24 18H40L44 25V43L38 49H26L20 43V25L24 18Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
          <path d="M32 27C35 31 35 36 32 39C29 36 29 31 32 27Z" fill={color} fillOpacity="0.85" />
          <line x1="24" y1="49" x2="40" y2="49" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <line x1="32" y1="49" x2="32" y2="55" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'starburst':
      return (
        <svg {...common}>
          <path
            d="M32 8L35.8 26.2L54 30L35.8 33.8L32 52L28.2 33.8L10 30L28.2 26.2L32 8Z"
            stroke={color}
            strokeWidth="2"
            fill={color}
            fillOpacity="0.16"
            strokeLinejoin="round"
          />
          <circle cx="17" cy="16" r="1.8" fill={color} />
          <circle cx="48" cy="17" r="1.5" fill={color} />
          <circle cx="47" cy="46" r="1.8" fill={color} />
        </svg>
      );

    case 'gift':
      return (
        <svg {...common}>
          <rect x="14" y="24" width="36" height="27" rx="3" stroke={color} strokeWidth="2" />
          <rect x="12" y="19" width="40" height="7" rx="2" stroke={color} strokeWidth="2" />
          <line x1="32" y1="19" x2="32" y2="51" stroke={color} strokeWidth="2" />
          <path d="M32 19C27 19 22 16 22 12.5C22 10 24.5 9 27 10.5C29.5 12 31.2 15.8 32 19Z" stroke={color} strokeWidth="1.9" />
          <path d="M32 19C37 19 42 16 42 12.5C42 10 39.5 9 37 10.5C34.5 12 32.8 15.8 32 19Z" stroke={color} strokeWidth="1.9" />
        </svg>
      );

    case 'dove':
      return (
        <svg {...common}>
          <path
            d="M47 22C41 22 37 25 34 29C31 20 24 14 15 14C17 21 20 26 26 29C20 31 15 35 13 42C20 42 26 39 30 36C33 41 39 45 47 45C44 41 43 37 44 33C48 31 51 27 52 23C50 22.3 48.5 22 47 22Z"
            stroke={color}
            strokeWidth="2"
            fill={color}
            fillOpacity="0.14"
            strokeLinejoin="round"
          />
          <path d="M47 26L54 24" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
};
