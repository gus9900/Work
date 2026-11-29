import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  XOctagon,
  FileSpreadsheet,
  Megaphone,
  ShoppingBag,
  Package,
  ClipboardCheck,
  MapPin,
  Laptop,
} from 'lucide-react';
import {
  DataSecurityType,
  SecurityGrade,
  SkillLevelNum,
  TaskCategory,
  TaskWorkType,
  WorkMode,
} from '../types/iljogak';
import { getSkillLevelMeta } from '../data/mockData';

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
      width="34"
      height="34"
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Background container matches dark navy or subtle frame on light header */}
      <rect
        x="2"
        y="2"
        width="96"
        height="96"
        rx="20"
        fill="#1F2038"
      />
      {/* Top-Left interlocked puzzle piece (#8B7FFB) */}
      <path
        d="M21 31 H48 V41 C52 41 55 44 55 48 C55 52 52 55 48 55 V62 H39 C39 58 36 55 32 55 C28 55 25 58 25 62 H21 V52 C25 52 28 49 28 45 C28 41 25 38 21 38 Z"
        fill="#8B7FFB"
        stroke="#1F2038"
        strokeWidth="3.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Bottom-Left interlocked puzzle piece (#5B49E0) */}
      <path
        d="M21 62 H25 C25 58 28 55 32 55 C36 55 39 58 39 62 H48 V70 C44 70 41 73 41 77 C41 81 44 84 48 84 V89 H21 V81 C17 81 14 78 14 74 C14 70 17 67 21 67 Z"
        fill="#5B49E0"
        stroke="#1F2038"
        strokeWidth="3.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Bottom-Right interlocked puzzle piece: 60% #8B7FFB + 40% #F7F7FC */}
      <g>
        <path
          d="M48 62 H56 C56 66 59 69 63 69 C67 69 70 66 70 62 H76 V89 H67 C67 93 64 96 60 96 C56 96 53 93 53 89 H48 V84 C44 84 41 81 41 77 C41 73 44 70 48 70 Z"
          fill="#F7F7FC"
        />
        <path
          d="M48 62 H56 C56 66 59 69 63 69 C67 69 70 66 70 62 H76 V89 H67 C67 93 64 96 60 96 C56 96 53 93 53 89 H48 V84 C44 84 41 81 41 77 C41 73 44 70 48 70 Z"
          fill="#8B7FFB"
          fillOpacity="0.6"
          stroke="#1F2038"
          strokeWidth="3.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </g>
      {/* Top-Right floating puzzle piece (#D9F98F) rotated clockwise */}
      <g transform="translate(71 29) rotate(28) translate(-71 -29)">
        <path
          d="M57 14 H85 V42 H73 C73 46.5 69.8 49.5 66 49.5 C62.2 49.5 59 46.5 59 42 H57 V33 C61 33 64 30 64 26 C64 22 61 19 57 19 Z"
          fill="#D9F98F"
          stroke="#1F2038"
          strokeWidth="3.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </g>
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

export const TaskTypeBadge: React.FC<{
  category: TaskCategory;
  taskType?: TaskWorkType;
  workMode?: WorkMode;
  compact?: boolean;
}> = ({ category, taskType, workMode, compact = false }) => {
  const categoryMap: Record<
    TaskCategory,
    { icon: React.ReactNode; style: string; label: string }
  > = {
    사무: {
      icon: <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />,
      style: 'bg-indigo-50 text-[#4B3AD0] border-indigo-200',
      label: '사무',
    },
    홍보: {
      icon: <Megaphone className="w-3.5 h-3.5 shrink-0" />,
      style: 'bg-violet-50 text-violet-800 border-violet-200',
      label: '홍보',
    },
    '온라인 판매': {
      icon: <ShoppingBag className="w-3.5 h-3.5 shrink-0" />,
      style: 'bg-sky-50 text-sky-800 border-sky-200',
      label: '온라인 판매',
    },
    포장: {
      icon: <Package className="w-3.5 h-3.5 shrink-0" />,
      style: 'bg-amber-50 text-amber-800 border-amber-200',
      label: '포장',
    },
  };

  let info = categoryMap[category] ?? categoryMap['사무'];

  // 같은 계열(amber) 안에서 포장(연한 톤) vs 제품 검수(진한 톤)를 명도·테두리로 명확히 구분 (§3)
  if (taskType === '제품 검수') {
    info = {
      icon: <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />,
      style: 'bg-amber-100 text-amber-950 border-amber-400',
      label: '제품 검수',
    };
  } else if (taskType === '포장') {
    info = {
      icon: <Package className="w-3.5 h-3.5 shrink-0" />,
      style: 'bg-amber-50 text-amber-800 border-amber-200',
      label: '포장',
    };
  } else if (taskType === '자료 정리' || taskType === '데이터 입력') {
    info = {
      ...categoryMap['사무'],
      label: taskType,
    };
  } else if (taskType === '홍보 이미지') {
    info = {
      ...categoryMap['홍보'],
      label: '홍보 이미지',
    };
  } else if (taskType === '상품 등록') {
    info = {
      ...categoryMap['온라인 판매'],
      label: '상품 등록',
    };
  }

  return (
    <span className="inline-flex items-center gap-1.5 flex-wrap">
      <span
        className={`inline-flex items-center gap-1 rounded-lg border font-semibold whitespace-nowrap ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        } ${info.style}`}
      >
        {info.icon}
        <span>{info.label}</span>
      </span>
      {workMode && (
        <span
          className={`inline-flex items-center gap-1 rounded-lg border font-semibold whitespace-nowrap ${
            compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
          } ${
            workMode === '현장 방문'
              ? 'bg-[#1F2038] text-[#D9F98F] border-[#1F2038]'
              : 'bg-slate-50 text-slate-700 border-slate-200'
          }`}
        >
          {workMode === '현장 방문' ? (
            <MapPin className="w-3 h-3 shrink-0" />
          ) : (
            <Laptop className="w-3 h-3 shrink-0" />
          )}
          <span>{workMode}</span>
        </span>
      )}
    </span>
  );
};

export const SecurityGradeIndicator: React.FC<{
  grade: SecurityGrade;
  size?: 'sm' | 'md';
}> = ({ grade, size = 'sm' }) => {
  const styles =
    grade === '허용'
      ? {
          wrap: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />,
          label: '허용 · 공개·저위험',
        }
      : grade === '조건부'
        ? {
            wrap: 'bg-amber-50 text-amber-900 border-amber-200',
            icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
            label: '조건부 · 식별정보 점검 필요',
          }
        : {
            wrap: 'bg-red-50 text-red-800 border-red-200',
            icon: <XOctagon className="w-3.5 h-3.5 text-red-600 shrink-0" />,
            label: '제외 · 기밀 등록 차단',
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

export const SkillLevelBadge: React.FC<{
  level: SkillLevelNum;
  skillName?: string;
  compact?: boolean;
}> = ({ level, skillName, compact = false }) => {
  const meta = getSkillLevelMeta(level);

  const colorMap: Record<SkillLevelNum, { text: string; dot: string; bg: string }> = {
    1: { text: 'text-slate-700', dot: 'bg-slate-500', bg: 'bg-slate-100 border-slate-200' },
    2: { text: 'text-sky-800', dot: 'bg-sky-600', bg: 'bg-sky-50 border-sky-200' },
    3: { text: 'text-[#4B3AD0]', dot: 'bg-[#5B49E0]', bg: 'bg-[#F7F7FC] border-[#8B7FFB]/50' },
    4: { text: 'text-emerald-800', dot: 'bg-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
    5: { text: 'text-[#1F2038]', dot: 'bg-[#1F2038]', bg: 'bg-[#D9F98F]/60 border-[#1F2038]/30' },
  };
  const st = colorMap[level];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-bold whitespace-nowrap ${st.bg} ${st.text}`}
    >
      {skillName && <span>{skillName}</span>}
      <span>
        Lv.{level} {compact ? '' : meta.name}
      </span>
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`w-1.5 h-1.5 rounded-full ${
              n <= level ? st.dot : 'bg-slate-300'
            }`}
          />
        ))}
      </span>
    </span>
  );
};
