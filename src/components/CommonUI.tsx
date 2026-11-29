import React from 'react';
import { CheckCircle2, AlertTriangle, XOctagon } from 'lucide-react';
import { DataSecurityType, SecurityGrade } from '../types/iljogak';

export function formatKRW(amount: number): string {
  return `${amount.toLocaleString('ko-KR')}원`;
}

export function getSecurityGrade(dataType: DataSecurityType): SecurityGrade {
  if (dataType === 'public') return '허용';
  if (dataType === 'internal_pii') return '조건부';
  return '제외';
}

export const IljogakLogo: React.FC<{ dark?: boolean }> = ({ dark = true }) => (
  <div className="flex items-center gap-2.5 select-none">
    <svg
      width="32"
      height="32"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="2" y="2" width="32" height="32" rx="9" fill="#5B49E0" />
      {/* Interlocking puzzle piece motif */}
      <path
        d="M11 11H16.5C16.5 9.6 17.6 8.5 19 8.5C20.4 8.5 21.5 9.6 21.5 11H25V16.5C26.4 16.5 27.5 17.6 27.5 19C27.5 20.4 26.4 21.5 25 21.5V25H19.5C19.5 23.6 18.4 22.5 17 22.5C15.6 22.5 14.5 23.6 14.5 25H11V11Z"
        fill="#FFFFFF"
        fillOpacity="0.95"
      />
      <rect x="19" y="14" width="6" height="6" rx="1.8" fill="#D9F98F" />
    </svg>
    <span
      className={`text-lg font-bold tracking-tight whitespace-nowrap ${
        dark ? 'text-white' : 'text-[#1F2038]'
      }`}
    >
      일조각
    </span>
  </div>
);

export const SecurityGradeIndicator: React.FC<{
  grade: SecurityGrade;
  size?: 'sm' | 'md';
}> = ({ grade, size = 'sm' }) => {
  const styles =
    grade === '허용'
      ? {
          wrap: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />,
          label: '허용 (공개·저위험)',
        }
      : grade === '조건부'
        ? {
            wrap: 'bg-amber-50 text-amber-900 border-amber-200',
            icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
            label: '조건부 (식별정보 점검 필요)',
          }
        : {
            wrap: 'bg-red-50 text-red-800 border-red-200',
            icon: <XOctagon className="w-3.5 h-3.5 text-red-600 shrink-0" />,
            label: '제외 (기밀·등록 차단)',
          };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border font-medium whitespace-nowrap shrink-0 ${
        size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
      } ${styles.wrap}`}
    >
      {styles.icon}
      <span>{size === 'sm' ? grade : styles.label}</span>
    </span>
  );
};
