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
      width="32"
      height="32"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="2" y="2" width="32" height="32" rx="9" fill="#5B49E0" />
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
