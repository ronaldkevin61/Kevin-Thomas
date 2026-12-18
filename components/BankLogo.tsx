import React from 'react';
import { BankCode } from '../types';
import { Wallet, Landmark } from 'lucide-react';

interface BankLogoProps {
  bankCode?: BankCode;
  accountKind?: 'BANK' | 'CASH';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-6 h-6 rounded-md',
  sm: 'w-8 h-8 rounded-lg',
  md: 'w-10 h-10 rounded-xl',
  lg: 'w-12 h-12 rounded-2xl',
};

/**
 * Renders authentic Indian Bank vector brand marks (SBI keyhole, HDFC red/blue square,
 * ICICI crest, Federal Bank 'f' with gold bar, Indian Bank golden arrows, Axis 'A' triangle,
 * Canara triangles, Kotak infinity, Bank of Baroda sun, PNB crest, etc.).
 */
const BankLogo: React.FC<BankLogoProps> = ({
  bankCode = 'SBI',
  accountKind = 'BANK',
  size = 'md',
  className = '',
}) => {
  const containerClass = `${SIZE_CLASSES[size]} flex items-center justify-center shrink-0 overflow-hidden shadow-xs select-none ${className}`;

  if (accountKind === 'CASH' || bankCode === 'CASH') {
    return (
      <div className={`${containerClass} bg-emerald-600 text-white`}>
        <Wallet className={size === 'xs' ? 'w-3.5 h-3.5' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
      </div>
    );
  }

  switch (bankCode) {
    case 'SBI':
      // Official State Bank of India Blue Keyhole Circle
      return (
        <div
          className={`${containerClass} bg-white border border-blue-100 dark:border-neutral-700 p-1`}
          title="State Bank of India (SBI)"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <circle cx="20" cy="20" r="18" fill="#00A9E0" />
            <circle cx="20" cy="20" r="6.2" fill="#FFFFFF" />
            <rect x="18.1" y="20" width="3.8" height="18.5" fill="#FFFFFF" />
          </svg>
        </div>
      );

    case 'HDFC':
      // Official HDFC Bank Red Frame with White Crossbars & Center Blue Square
      return (
        <div
          className={`${containerClass} bg-white border border-indigo-100 dark:border-neutral-700 p-1`}
          title="HDFC Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect x="3" y="3" width="34" height="34" rx="2" fill="#ED232A" />
            <rect x="8.5" y="8.5" width="23" height="23" fill="#FFFFFF" />
            {/* White cross openings in red frame */}
            <rect x="17.2" y="2" width="5.6" height="36" fill="#FFFFFF" />
            <rect x="2" y="17.2" width="36" height="5.6" fill="#FFFFFF" />
            {/* Center Navy Square */}
            <rect x="13" y="13" width="14" height="14" fill="#004C8F" />
          </svg>
        </div>
      );

    case 'ICICI':
      // Official ICICI Bank Orange & Maroon Stylized 'i' Flame Emblem
      return (
        <div
          className={`${containerClass} bg-white border border-orange-100 dark:border-neutral-700 p-1`}
          title="ICICI Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <circle cx="20" cy="20" r="17.5" fill="#FFF7ED" stroke="#F58220" strokeWidth="2" />
            <circle cx="21" cy="10.5" r="3.2" fill="#F58220" />
            <path
              d="M15 29C15 22 18 16.5 23.5 15C21.5 19.5 21 24 23.5 29H15Z"
              fill="#B02A30"
            />
            <path
              d="M12.5 24.5C15.5 19.5 21 17 27.5 17.5C23 20.5 19.5 24 18 29.5L12.5 24.5Z"
              fill="#F58220"
            />
          </svg>
        </div>
      );

    case 'FEDERAL':
      // Official Federal Bank Blue Square with White Italic 'f' and Golden Yellow Bar
      return (
        <div
          className={`${containerClass} bg-[#004A8F] p-1`}
          title="Federal Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect x="2" y="2" width="36" height="36" rx="6" fill="#004A8F" />
            <rect x="6" y="29.5" width="28" height="4.5" rx="1.5" fill="#FDB913" />
            <path
              d="M24.5 9.5C20 9.5 17.5 12 16.8 16H13.5L12.8 19.5H16.1L14.5 27H19L20.6 19.5H24.5L25.2 16H21.3C21.7 13.8 22.8 13 25 13L25.6 9.5H24.5Z"
              fill="#FFFFFF"
            />
          </svg>
        </div>
      );

    case 'INDIAN':
      // Official Indian Bank Royal Blue Circle with Golden 3-Arrow Triangle Loop
      return (
        <div
          className={`${containerClass} bg-[#003399] p-1`}
          title="Indian Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <circle cx="20" cy="20" r="18" fill="#003399" />
            <polygon points="20,6 32,27 8,27" fill="none" stroke="#FFCC00" strokeWidth="3.6" strokeLinejoin="round" />
            <circle cx="20" cy="20.5" r="4.2" fill="#FFCC00" />
          </svg>
        </div>
      );

    case 'AXIS':
      // Official Axis Bank Burgundy 'A' Ribbon Triangle Mark
      return (
        <div
          className={`${containerClass} bg-white border border-rose-100 dark:border-neutral-700 p-1`}
          title="Axis Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <path d="M20 5L6 33H14.5L20 21.5L25.5 33H34L20 5Z" fill="#97144D" />
            <polygon points="20,14 15.5,24 24.5,24" fill="#FFFFFF" />
          </svg>
        </div>
      );

    case 'CANARA':
      // Official Canara Bank Blue & Gold Interlocking Triangles
      return (
        <div
          className={`${containerClass} bg-[#0091DA] p-1`}
          title="Canara Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect x="2" y="2" width="36" height="36" rx="6" fill="#0091DA" />
            <polygon
              points="20,7 32,29 8,29"
              fill="none"
              stroke="#FFC72C"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <polygon
              points="20,31 30,13 10,13"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );

    case 'KOTAK':
      // Official Kotak Mahindra Bank Navy & Red Infinity / Ka Mark
      return (
        <div
          className={`${containerClass} bg-[#003366] p-1`}
          title="Kotak Mahindra Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect x="2" y="2" width="36" height="36" rx="6" fill="#003366" />
            <circle cx="14" cy="20" r="6.5" fill="none" stroke="#ED1C24" strokeWidth="3.5" />
            <circle cx="26" cy="20" r="6.5" fill="none" stroke="#ED1C24" strokeWidth="3.5" />
            <line x1="20" y1="11" x2="20" y2="29" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'BOB':
      // Official Bank of Baroda Vermilion Sun Dual-B Emblem
      return (
        <div
          className={`${containerClass} bg-[#F26522] p-1`}
          title="Bank of Baroda"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect x="2" y="2" width="36" height="36" rx="6" fill="#F26522" />
            <circle cx="20" cy="20" r="11" fill="none" stroke="#FFFFFF" strokeWidth="3" />
            <path d="M16 12V28M24 12V28" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
            <circle cx="20" cy="20" r="3.5" fill="#FFFFFF" />
          </svg>
        </div>
      );

    case 'PNB':
      // Official Punjab National Bank Maroon & Gold Emblem
      return (
        <div
          className={`${containerClass} bg-[#A20A3A] p-1`}
          title="Punjab National Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <rect x="2" y="2" width="36" height="36" rx="6" fill="#A20A3A" />
            <circle cx="20" cy="20" r="11" fill="none" stroke="#FBAF17" strokeWidth="3.5" />
            <path d="M16 25V15H21.5C23.5 15 24.5 16.2 24.5 18C24.5 19.8 23.5 21 21.5 21H16" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          </svg>
        </div>
      );

    case 'UNION':
      // Official Union Bank of India Red & Navy Interlocking 'U'
      return (
        <div
          className={`${containerClass} bg-white border border-red-100 dark:border-neutral-700 p-1`}
          title="Union Bank of India"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full">
            <path
              d="M11 9V21C11 26.5 15 30 20 30C25 30 29 26.5 29 21V9"
              fill="none"
              stroke="#E31837"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M16 12V20.5C16 23.2 17.8 25 20 25C22.2 25 24 23.2 24 20.5V12"
              fill="none"
              stroke="#004B87"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );

    case 'SIB':
      // South Indian Bank Maroon Shield Emblem
      return (
        <div
          className={`${containerClass} bg-[#8C1D40] text-white font-extrabold text-[11px]`}
          title="South Indian Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full p-1">
            <path
              d="M20 5L32 10V20C32 27.5 26.8 33 20 35C13.2 33 8 27.5 8 20V10L20 5Z"
              fill="#8C1D40"
              stroke="#FDB913"
              strokeWidth="2.5"
            />
            <text
              x="20"
              y="23.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10.5"
              fontWeight="bold"
              fontFamily="sans-serif"
            >
              SIB
            </text>
          </svg>
        </div>
      );

    case 'CSB':
      // CSB Bank Amber/Gold Crest
      return (
        <div
          className={`${containerClass} bg-[#B45309] text-white`}
          title="CSB Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full p-1">
            <circle cx="20" cy="20" r="15" fill="none" stroke="#FDE68A" strokeWidth="2.5" />
            <text
              x="20"
              y="24"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10.5"
              fontWeight="bold"
              fontFamily="sans-serif"
            >
              CSB
            </text>
          </svg>
        </div>
      );

    case 'IDFC':
      // IDFC First Bank Burgundy Block
      return (
        <div
          className={`${containerClass} bg-[#9D1D27] text-white`}
          title="IDFC First Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full p-1">
            <rect x="6" y="8" width="28" height="24" rx="3" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
            <text
              x="20"
              y="23.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="9.5"
              fontWeight="bold"
              fontFamily="sans-serif"
            >
              IDFC
            </text>
          </svg>
        </div>
      );

    case 'YES':
      // Yes Bank Blue & Red Check Crest
      return (
        <div
          className={`${containerClass} bg-[#002E6E] text-white`}
          title="Yes Bank"
        >
          <svg viewBox="0 0 40 40" className="w-full h-full p-1">
            <rect x="3" y="3" width="34" height="34" rx="6" fill="#002E6E" />
            <path
              d="M11 21L17 27L30 13"
              fill="none"
              stroke="#ED1C24"
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      );

    default:
      return (
        <div className={`${containerClass} bg-velaza-800 dark:bg-emerald-700 text-white`}>
          <Landmark className={size === 'xs' ? 'w-3.5 h-3.5' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'} />
        </div>
      );
  }
};

export default BankLogo;
