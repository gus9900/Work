import React from 'react';
import {
  ArrowRight,
  Clock,
  CheckSquare,
  Bell,
  Layers,
  ShieldCheck,
  Users,
  ClipboardList,
  Award,
  Mic,
} from 'lucide-react';
import { MenuId, TaskCategory, TaskProduct, TaskRequest } from '../types/iljogak';
import { formatShortDateKR, TASK_TYPE_TAXONOMY } from '../data/mockData';
import {
  formatKRW,
  SecurityGradeIndicator,
  SkillLevelBadge,
  TaskTypeBadge,
} from '../components/CommonUI';

interface DashboardViewProps {
  featuredProducts: TaskProduct[];
  currentTask: TaskRequest;
  managementStage: number;
  isAppMode: boolean;
  onOpenVoiceModal: () => void;
  onSelectProduct: (product: TaskProduct) => void;
  onOpenStoreCategory: (category: TaskCategory) => void;
  onNavigate: (menu: MenuId) => void;
}

const STAGE_LABELS = ['', '업무 등록', 'AI 추천', '계약 확정', '업무 수행', '검수·정산'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  featuredProducts,
  currentTask,
  managementStage,
  isAppMode,
  onOpenVoiceModal,
  onSelectProduct,
  onOpenStoreCategory,
  onNavigate,
}) => {
  const notifications = [
    {
      id: 'n1',
      time: '14:45',
      title: '인재 B 중간 산출물 제출 완료',
      detail: `${currentTask.title} · 자료 편집 구간 1차본 업로드`,
      actionLabel: '업무 관리 보기',
      target: 'management' as MenuId,
    },
    {
      id: 'n2',
      time: '11:50',
      title: '시간 조합 8/8인시 매칭 후보 확정 대기',
      detail: '인재 A(3h) + 인재 B(3h) + 인재 C(2h) · 마감 18:00 이전 완료 예정',
      actionLabel: '매칭 결과 확인',
      target: 'matching' as MenuId,
    },
    {
      id: 'n3',
      time: '09:10',
      title: '근로조건 · 전자서명 진행 안내',
      detail: '계약 형태 실질 판별 후 전자서명 패드로 서명을 완료하세요',
      actionLabel: '조건·전자서명 보기',
      target: 'contract' as MenuId,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Banner (No "데모 시작" button — §5-1 & §8) */}
      <section className="rounded-3xl bg-[#1F2038] text-white p-7 sm:p-10 relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs sm:text-sm font-medium text-[#D9F98F]">
              AI 기반 경남 소기업 업무 지원 플랫폼 · 경남 소재의 소기업, 반복 업무가 많은 온라인 판매 기업 대상 시범 모델
            </p>
            <h2
              className="text-2xl sm:text-4xl font-bold leading-tight tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              필요한 일은 맡기고,
              <br />
              기업은 본업에 집중하다.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              사람을 채용하는 서비스가 아니라, 필요한 업무를 해결하는 제안 모델입니다. 경남 소재의 소기업과 반복 업무가 많은 온라인 판매 기업을 위해 1인시 단건 업무부터 8인시 이상 분할 조합 업무까지 검증된 지역 인력과 안전하게 연결합니다.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('store')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <span>업무 상품 선택</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('diagnosis')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <span>무료 업무 진단</span>
              </button>
              {isAppMode && (
                <button
                  type="button"
                  onClick={onOpenVoiceModal}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#D9F98F] hover:bg-[#cef279] text-[#1F2038] text-sm font-bold transition-colors whitespace-nowrap"
                >
                  <Mic className="w-4 h-4" />
                  <span>음성으로 명령하기</span>
                </button>
              )}
            </div>
          </div>

          {/* 5 Differentiators Summary Grid */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white/5 rounded-2xl p-5 border border-white/10">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#D9F98F] text-xs font-semibold">
                <ClipboardList className="w-4 h-4" />
                <span>01. 업무 단위 등록</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                직무 공고가 아닌 범위·분량·1인시 이상 시간·완료 조건 단위로 등록합니다.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#D9F98F] text-xs font-semibold">
                <Layers className="w-4 h-4" />
                <span>02. 부족 시간 조합</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                8인시 = 3h+3h+2h 분할, 1인시 소규모는 단독 1명 매칭으로 처리합니다.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#D9F98F] text-xs font-semibold">
                <Users className="w-4 h-4" />
                <span>03. 매칭 이후 관리</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                중간 제출, 수정 요청, 불참 시 대체 후보 추천까지 이어집니다.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#D9F98F] text-xs font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>04. 안전장치 내장</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                고용24 인증, 직무별 역량 레벨(Lv.1~5), 자료 분류, 전자서명을 내장했습니다.
              </p>
            </div>
            <div className="sm:col-span-2 pt-2 border-t border-white/10 space-y-1">
              <div className="flex items-center gap-2 text-[#D9F98F] text-xs font-semibold">
                <Award className="w-4 h-4" />
                <span>05. 업무 유형별 평판 (제안 모델)</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                유사 업무 평가와 AI 악성 리뷰 필터·장단점 요약을 제공합니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Task Products */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="text-xl font-bold text-[#1F2038]">어떤 업무가 필요하세요?</h3>
            <p className="text-sm text-slate-600 mt-1">
              원격(사무, 홍보, 온라인 판매)부터 현장 방문(포장, 제품 검수)까지 4대 카테고리·6개 업무 유형과 대표 상품 4종입니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="text-sm font-semibold text-[#5B49E0] hover:underline whitespace-nowrap self-start sm:self-auto"
          >
            전체 10개 상품 보기 →
          </button>
        </div>

        {/* 4 Category Shortcut Buttons */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {TASK_TYPE_TAXONOMY.map((meta) => (
            <button
              key={meta.category}
              type="button"
              onClick={() => onOpenStoreCategory(meta.category)}
              className="p-3.5 rounded-2xl bg-white border border-slate-200/90 hover:border-[#5B49E0] text-left transition-colors space-y-2"
            >
              <TaskTypeBadge category={meta.category} workMode={meta.defaultWorkMode} compact />
              <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                {meta.shortDesc}
              </p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredProducts.map((product) => (
            <article
              key={product.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col justify-between gap-4 shadow-xs hover:border-[#8B7FFB] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    <TaskTypeBadge
                      category={product.category}
                      taskType={product.taskType}
                      workMode={product.workMode}
                      compact
                    />
                    {product.isPackInspectBundle && (
                      <TaskTypeBadge category="포장" taskType="제품 검수" compact />
                    )}
                  </div>
                  <SecurityGradeIndicator grade={product.securityGrade} size="sm" />
                </div>
                <h4 className="text-base font-bold text-[#1F2038]">{product.title}</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{product.shortDesc}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <SkillLevelBadge level={product.minSkillLevel} skillName="요구" compact />
                </div>
              </div>

              <div className="pt-3.5 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1F2038] tabular-nums">
                    {product.requiredHours}인시 · 보수 별도
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    권장 {formatKRW(product.estimatedPay)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#F7F7FC] hover:bg-[#5B49E0] text-[#1F2038] hover:text-white border border-slate-200 hover:border-[#5B49E0] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  업무 선택 · 견적 확인
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Active Task Summary & Recent Notifications */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1F2038]">진행 중 업무 요약 (가상 데이터)</h3>
            <button
              type="button"
              onClick={() => onNavigate('management')}
              className="text-xs font-semibold text-[#5B49E0] hover:underline whitespace-nowrap"
            >
              업무 관리로 이동 →
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-lg font-bold text-[#1F2038]">{currentTask.title}</p>
              <span className="text-xs font-semibold text-[#5B49E0] whitespace-nowrap">
                현재 단계: {STAGE_LABELS[managementStage] ?? 'AI 추천'}
              </span>
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              필요 인시 {currentTask.requiredHours}시간 · 마감 {formatShortDateKR(currentTask.deadlineDate)}{' '}
              {currentTask.deadlineHour}:00 · 요구 Lv.{currentTask.minSkillLevel}+ · 예산 상한{' '}
              {formatKRW(currentTask.budgetCap)}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-500">필요 인시</p>
              <p className="text-xl font-bold text-[#1F2038] tabular-nums mt-1">
                {currentTask.requiredHours}시간
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">요구 역량 레벨</p>
              <p className="text-xl font-bold text-[#1F2038] tabular-nums mt-1">
                Lv.{currentTask.minSkillLevel}+
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">완료 조건 체크</p>
              <p className="text-xl font-bold text-[#5B49E0] tabular-nums mt-1">
                {currentTask.checklist.filter((c) => c.checked).length} / {currentTask.checklist.length}건
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('matching')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B49E0] text-white text-xs font-semibold hover:bg-[#4B3AD0] transition-colors whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>매칭 타임라인 보기</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contract')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-[#1F2038] text-xs font-semibold hover:bg-slate-200 transition-colors whitespace-nowrap"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>근로조건 · 전자서명</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#5B49E0]" />
              <h3 className="text-base font-bold text-[#1F2038]">최근 알림 (가상 데이터)</h3>
            </div>
            <span className="text-xs text-slate-500">시범 운영 기준</span>
          </div>

          <div className="divide-y divide-slate-100">
            {notifications.map((item) => (
              <div key={item.id} className="py-3.5 first:pt-1 last:pb-1 flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span>{item.time}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#1F2038] truncate">{item.title}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  className="text-xs font-semibold text-[#5B49E0] hover:underline whitespace-nowrap shrink-0 mt-0.5"
                >
                  {item.actionLabel}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
