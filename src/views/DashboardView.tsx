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
} from 'lucide-react';
import { MenuId, TaskProduct, TaskRequest } from '../types/iljogak';
import { formatKRW, SecurityGradeIndicator } from '../components/CommonUI';

interface DashboardViewProps {
  featuredProducts: TaskProduct[];
  currentTask: TaskRequest;
  managementStage: number;
  onSelectProduct: (product: TaskProduct) => void;
  onNavigate: (menu: MenuId) => void;
  onStartDemo: () => void;
}

const STAGE_LABELS = ['', '업무 등록', 'AI 추천', '계약 확정', '업무 수행', '검수·정산'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  featuredProducts,
  currentTask,
  managementStage,
  onSelectProduct,
  onNavigate,
  onStartDemo,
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
      title: '근로조건 및 자료 보안 분류 점검 안내',
      detail: '계약 형태 선택 전 실질 판별 질문 4문항 확인 필요',
      actionLabel: '조건 확인하기',
      target: 'contract' as MenuId,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-[#1F2038] text-white p-7 sm:p-10 relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs sm:text-sm font-medium text-[#D9F98F]">
              AI 기반 경남 소기업 업무 지원 플랫폼 · 김해·창원 시범 모델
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
              사람을 채용하는 서비스가 아니라, 필요한 업무를 해결하는 제안 모델입니다. 한 명이 채우지 못하는
              시간을 검증된 지역 인력의 시간 조각으로 조합하고, 검수·정산·안전장치까지 함께 관리합니다.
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
              <button
                type="button"
                onClick={onStartDemo}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D9F98F] hover:bg-[#cef279] text-[#1F2038] text-sm font-bold transition-colors whitespace-nowrap"
              >
                <span>기본 시나리오 바로 시연</span>
              </button>
            </div>
          </div>

          {/* 4 Differentiators Summary Grid (No nested cards, clean divider grid) */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white/5 rounded-2xl p-5 border border-white/10">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#D9F98F] text-xs font-semibold">
                <ClipboardList className="w-4 h-4" />
                <span>01. 업무 단위 등록</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                직무 공고가 아닌 범위·분량·완료 조건 단위로 등록합니다.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[#D9F98F] text-xs font-semibold">
                <Layers className="w-4 h-4" />
                <span>02. 부족 시간 조합</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                8인시 = 3h + 3h + 2h 형태로 여러 인력의 시간을 연결합니다.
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
                고용24 교육 이수 인증 기반 인력 검증, 자료 위험도 분류, 근로조건 점검을 내장했습니다.
              </p>
            </div>
            <div className="sm:col-span-2 pt-2 border-t border-white/10 space-y-1">
              <div className="flex items-center gap-2 text-[#D9F98F] text-xs font-semibold">
                <Award className="w-4 h-4" />
                <span>05. 업무 유형별 평판 (제안 모델)</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                단순 평균 별점이 아닌 유사 업무 평가와 AI 악성 리뷰 필터·장단점 요약을 제공합니다.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Task Products: "어떤 업무가 필요하세요?" */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h3 className="text-xl font-bold text-[#1F2038]">어떤 업무가 필요하세요?</h3>
            <p className="text-sm text-slate-600 mt-1">
              김해·창원 소기업에서 반복 공백이 잦은 표준 업무 상품 3종입니다. 선택 시 등록 화면에 자동 입력됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="text-sm font-semibold text-[#5B49E0] hover:underline whitespace-nowrap self-start sm:self-auto"
          >
            전체 6개 상품 보기 →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {featuredProducts.map((product) => (
            <article
              key={product.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col justify-between gap-5 shadow-xs hover:border-[#8B7FFB] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#5B49E0]">
                    {product.category} · {product.requiredSkills.join(' / ')}
                  </span>
                  <SecurityGradeIndicator grade={product.securityGrade} size="sm" />
                </div>
                <h4 className="text-lg font-bold text-[#1F2038]">{product.title}</h4>
                <p className="text-sm text-slate-600 leading-relaxed">{product.shortDesc}</p>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#1F2038] tabular-nums">
                    {product.requiredHours}인시 · 보수 별도 견적
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums">
                    권장 {formatKRW(product.estimatedPay)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#F7F7FC] hover:bg-[#5B49E0] text-[#1F2038] hover:text-white border border-slate-200 hover:border-[#5B49E0] text-sm font-semibold transition-colors whitespace-nowrap"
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
        {/* Active Task Summary */}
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
              필요 인시 {currentTask.requiredHours}시간 · 마감 {currentTask.deadlineHour}:00 · 예산 상한{' '}
              {formatKRW(currentTask.budgetCap)}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-500">시간 충족률</p>
              <p className="text-xl font-bold text-[#1F2038] tabular-nums mt-1">8 / 8h</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">참여 인재</p>
              <p className="text-xl font-bold text-[#1F2038] tabular-nums mt-1">3명 조합</p>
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
              <span>근로조건 점검</span>
            </button>
          </div>
        </div>

        {/* Recent Notifications */}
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
