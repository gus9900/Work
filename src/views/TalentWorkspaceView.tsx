import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  Calendar,
  Award,
  Check,
  X,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Lock,
  Flag,
  Building2,
  ArrowRight,
  Layers,
  Inbox,
  BriefcaseBusiness,
  Receipt,
  FileSignature,
  MapPin,
  Upload,
} from 'lucide-react';
import {
  CompanyReview,
  ContractState,
  ManagementStage,
  MenuId,
  OfferedTaskItem,
  Talent,
  TalentMenuId,
  TalentReview,
  TaskCategory,
  TaskRequest,
  TaskWorkType,
  VisitRegion,
  WorkMode,
} from '../types/iljogak';
import {
  addDaysISO,
  BASE_TODAY_DATE,
  formatShortDateKR,
  getCategoryForTaskType,
  rangeHours,
  SKILL_LEVEL_CRITERIA,
  TASK_WORK_TYPES,
} from '../data/mockData';
import {
  formatKRW,
  SecurityGradeIndicator,
  SkillLevelBadge,
  TaskTypeBadge,
} from '../components/CommonUI';
import { SignaturePad } from '../components/SignaturePad';
import { summarizeTalentReputation } from '../utils/reviewFilter';

interface TalentWorkspaceViewProps {
  activeTab: TalentMenuId;
  onNavigate: (menu: MenuId) => void;
  talents: Talent[];
  onUpdateTalentWeeklyHours: (talentId: string, dayOfWeek: number, hours: number[]) => void;
  onUpdateTalentDateException: (talentId: string, dateStr: string, hours: number[] | null) => void;
  onUpdateTalentOnsitePrefs: (talentId: string, workModes: WorkMode[], visitRegions: VisitRegion[]) => void;
  offeredTasks: OfferedTaskItem[];
  onRespondOffer: (id: string, status: '수락' | '거절', signatureDataUrl?: string) => void;
  reviews: TalentReview[];
  onReplyReview: (reviewId: string, reply: string) => void;
  onReportReview: (reviewId: string) => void;
  onAddCompanyReview: (review: CompanyReview) => void;
  contractState: ContractState;
  task: TaskRequest;
  managementStage: ManagementStage;
}

const WEEKDAYS = [
  { day: 1, label: '월' },
  { day: 2, label: '화' },
  { day: 3, label: '수' },
  { day: 4, label: '목' },
  { day: 5, label: '금' },
  { day: 6, label: '토' },
  { day: 0, label: '일' },
];

const ALL_HOURS = rangeHours(0, 24);
const DAY_HOURS = rangeHours(9, 21);
const NIGHT_HOURS = [22, 23, 0, 1, 2, 3, 4, 5];

// Locked assigned task slots for 인재 A (오늘 09:00–12:00 배정됨)
const LOCKED_SLOTS = new Set(['1-9', '1-10', '1-11']);

const VISIT_REGION_OPTIONS: VisitRegion[] = ['김해', '창원', '양산'];

function workTypeToCategory(tType: TaskWorkType): TaskCategory {
  return getCategoryForTaskType(tType);
}

export const TalentWorkspaceView: React.FC<TalentWorkspaceViewProps> = ({
  activeTab,
  onNavigate,
  talents,
  onUpdateTalentWeeklyHours,
  onUpdateTalentDateException,
  onUpdateTalentOnsitePrefs,
  offeredTasks,
  onRespondOffer,
  reviews,
  onReplyReview,
  onReportReview,
  onAddCompanyReview,
  contractState,
  task,
  managementStage,
}) => {
  const [profileMode, setProfileMode] = useState<'existing' | 'new'>('existing');
  const [newApplicantLinked, setNewApplicantLinked] = useState<boolean>(false);
  const [showCourseGuideModal, setShowCourseGuideModal] = useState<boolean>(false);

  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState<string>('');

  // Company evaluation state (bidirectional evaluation)
  const [compClarity, setCompClarity] = useState<number>(5);
  const [compPayment, setCompPayment] = useState<number>(5);
  const [compScope, setCompScope] = useState<number>(5);
  const [compSafetyGuidance, setCompSafetyGuidance] = useState<number>(5);
  const [compComment, setCompComment] = useState<string>('');
  const [compSubmitted, setCompSubmitted] = useState<boolean>(false);

  // Calendar drag multi-select state (§5-11)
  const [dragPaintMode, setDragPaintMode] = useState<'add' | 'remove' | null>(null);
  const [exceptionDate, setExceptionDate] = useState<string>(addDaysISO(BASE_TODAY_DATE, 1));
  const [calendarRange, setCalendarRange] = useState<'all' | 'day' | 'night'>('all');

  // Offer signature modal state (§5-8)
  const [signingOfferId, setSigningOfferId] = useState<string | null>(null);

  // Active task simulation state
  const [interimSubmitted, setInterimSubmitted] = useState<boolean>(false);
  const [onsiteCheckedIn, setOnsiteCheckedIn] = useState<boolean>(false);
  const [talentProofFileName, setTalentProofFileName] = useState<string>('');

  const currentTalent = talents.find((t) => t.id === 't-a') ?? talents[0]; // 인재 A
  const newTalent = talents.find((t) => t.id === 't-e') ?? talents[4]; // 인재 E
  const promoTalent = talents.find((t) => t.id === 't-d') ?? talents[3]; // 인재 D (승급 직전 예시)
  const activeTalent = profileMode === 'existing' ? currentTalent : newTalent;

  const isCertified = profileMode === 'existing' || newApplicantLinked;

  const displayedCourse =
    profileMode === 'existing'
      ? {
          name: currentTalent.work24CourseName ?? '소기업 사무·엑셀 데이터 정리 과정 (가상)',
          hours: currentTalent.work24Hours ?? 24,
          date: currentTalent.work24CompletedDate ?? '2026-09-18',
        }
      : newApplicantLinked
        ? {
            name: '소기업 사무·엑셀 데이터 정리 과정 (가상)',
            hours: 24,
            date: '2026-11-12',
          }
        : null;

  const myReviews = useMemo(
    () =>
      profileMode === 'existing'
        ? reviews.filter((r) => r.talentId === currentTalent.id)
        : [],
    [profileMode, reviews, currentTalent.id]
  );

  const mySummary = useMemo(
    () => summarizeTalentReputation(myReviews, '자료 정리'),
    [myReviews]
  );

  const myTypeAverages = useMemo(() => {
    return TASK_WORK_TYPES.map((tType) => {
      const list = mySummary.publicReviews.filter((r) => r.taskType === tType);
      const avg =
        list.length === 0
          ? null
          : Math.round((list.reduce((s, r) => s + r.rating, 0) / list.length) * 10) / 10;
      return { taskType: tType, count: list.length, avg };
    });
  }, [mySummary.publicReviews]);

  const completedHistory = [
    {
      id: 'h1',
      date: '2026-11-24',
      title: '공개 카탈로그 80건 규격 정리',
      taskType: '자료 정리',
      hours: '3시간',
      pay: 54000,
      result: '납기 준수 완료',
    },
    {
      id: 'h2',
      date: '2026-11-18',
      title: '월간 발주·입고 시트 통합',
      taskType: '데이터 입력',
      hours: '3시간',
      pay: 54000,
      result: '납기 준수 완료',
    },
    {
      id: 'h3',
      date: '2026-11-11',
      title: '신제품 홍보 문안 오탈자 교정',
      taskType: '홍보 이미지',
      hours: '2시간',
      pay: 36000,
      result: '납기 준수 완료',
    },
  ];

  // Toggle 1h cell in weekly schedule
  const applyHourCell = (dayOfWeek: number, hour: number, mode: 'add' | 'remove') => {
    if (LOCKED_SLOTS.has(`${dayOfWeek}-${hour}`)) return;
    const prevHours = activeTalent.availableHoursByDayOfWeek[dayOfWeek] ?? [];
    const exists = prevHours.includes(hour);
    if (mode === 'add' && !exists) {
      onUpdateTalentWeeklyHours(
        activeTalent.id,
        dayOfWeek,
        [...prevHours, hour].sort((a, b) => a - b)
      );
    } else if (mode === 'remove' && exists) {
      onUpdateTalentWeeklyHours(
        activeTalent.id,
        dayOfWeek,
        prevHours.filter((h) => h !== hour)
      );
    }
  };

  const displayedCalendarHours =
    calendarRange === 'day'
      ? DAY_HOURS
      : calendarRange === 'night'
        ? NIGHT_HOURS
        : ALL_HOURS;

  const applyWeeklyBatchPreset = (
    preset: 'morning' | 'afternoon' | 'night' | 'full24' | 'clear'
  ) => {
    [1, 2, 3, 4, 5].forEach((d) => {
      const locked = ALL_HOURS.filter((h) => LOCKED_SLOTS.has(`${d}-${h}`));
      if (preset === 'morning') {
        onUpdateTalentWeeklyHours(activeTalent.id, d, [9, 10, 11, 12]);
      } else if (preset === 'afternoon') {
        const next = [...new Set([...locked, 13, 14, 15, 16, 17])].sort((a, b) => a - b);
        onUpdateTalentWeeklyHours(activeTalent.id, d, next);
      } else if (preset === 'night') {
        const next = [...new Set([...locked, 0, 1, 2, 3, 4, 5, 22, 23])].sort((a, b) => a - b);
        onUpdateTalentWeeklyHours(activeTalent.id, d, next);
      } else if (preset === 'full24') {
        onUpdateTalentWeeklyHours(activeTalent.id, d, ALL_HOURS);
      } else {
        onUpdateTalentWeeklyHours(activeTalent.id, d, locked);
      }
    });
  };

  const exceptionHours =
    activeTalent.dateExceptions[exceptionDate] ??
    activeTalent.availableHoursByDayOfWeek[new Date(`${exceptionDate}T00:00:00Z`).getUTCDay()] ??
    [];

  const toggleExceptionHour = (h: number) => {
    const next = exceptionHours.includes(h)
      ? exceptionHours.filter((x) => x !== h)
      : [...exceptionHours, h].sort((a, b) => a - b);
    onUpdateTalentDateException(activeTalent.id, exceptionDate, next);
  };

  const handleSubmitCompanyReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compComment.trim()) return;
    onAddCompanyReview({
      id: `crev-${Date.now()}`,
      companyName: '김해 정밀부품 제조 소기업 (가상)',
      authorAlias: activeTalent.alias,
      taskType: task.taskType,
      clarity: compClarity,
      paymentSpeed: compPayment,
      scopeCompliance: compScope,
      safetyGuidance: task.workMode === '현장 방문' ? compSafetyGuidance : undefined,
      comment: compComment.trim(),
      createdAt: '2026-11-28',
    });
    setCompSubmitted(true);
    setCompComment('');
  };

  const toggleActiveWorkMode = (mode: WorkMode) => {
    const exists = activeTalent.workModes.includes(mode);
    const nextModes = exists
      ? activeTalent.workModes.filter((m) => m !== mode)
      : [...activeTalent.workModes, mode];
    if (nextModes.length === 0) return;
    const nextRegions =
      mode === '현장 방문' && !exists && activeTalent.visitRegions.length === 0
        ? ([activeTalent.region] as VisitRegion[])
        : activeTalent.visitRegions;
    onUpdateTalentOnsitePrefs(activeTalent.id, nextModes, nextRegions);
  };

  const toggleActiveVisitRegion = (region: VisitRegion) => {
    const exists = activeTalent.visitRegions.includes(region);
    const nextRegions = exists
      ? activeTalent.visitRegions.filter((r) => r !== region)
      : [...activeTalent.visitRegions, region];
    onUpdateTalentOnsitePrefs(activeTalent.id, activeTalent.workModes, nextRegions);
  };

  const pendingOffersCount = offeredTasks.filter((o) => o.status === '대기').length;

  // Profile Mode Switcher header strip
  const ProfileModeHeader = (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-[#1F2038]">
          개인용 워크스페이스 · {activeTalent.alias} · {activeTalent.region}
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          고용24 교육 이수 인증 기반 참여 · 별도 직무 테스트 없이 직무별 역량 레벨(Lv.1~5)을 적용합니다.
        </p>
      </div>

      <div className="inline-flex p-1 bg-[#F7F7FC] border border-slate-200 rounded-xl self-start lg:self-auto shrink-0">
        <button
          type="button"
          onClick={() => setProfileMode('existing')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            profileMode === 'existing'
              ? 'bg-[#5B49E0] text-white'
              : 'text-slate-600 hover:text-[#1F2038]'
          }`}
        >
          인증 인재 · 인재 A
        </button>
        <button
          type="button"
          onClick={() => {
            setProfileMode('new');
            setNewApplicantLinked(false);
          }}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
            profileMode === 'new'
              ? 'bg-[#5B49E0] text-white'
              : 'text-slate-600 hover:text-[#1F2038]'
          }`}
        >
          신규 인재 · 인증 전
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="space-y-6"
      onPointerUp={() => setDragPaintMode(null)}
    >
      {ProfileModeHeader}

      {/* 1. 개인용 홈 대시보드 (talent_home) — §4-3 */}
      {activeTab === 'talent_home' && (
        <div className="space-y-6">
          {/* Hero Summary */}
          <section className="rounded-3xl bg-[#1F2038] text-white p-7 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-[#D9F98F]">
                  {isCertified ? '고용24 교육 이수 인증 완료' : '고용24 교육 인증 대기'}
                </span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-300">희망 시급 {formatKRW(activeTalent.hourlyRate)}</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold leading-snug">
                오늘의 업무 일정과 제안 받은 업무를 한눈에 확인하세요.
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                1시간 단위로 등록한 가용 시간에 맞춰 기업 업무 조각이 자동 매칭됩니다. 수락 시 전자서명 후
                즉시 작업에 참여할 수 있습니다.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigate('talent_offers')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs sm:text-sm font-semibold"
                >
                  <Inbox className="w-4 h-4" />
                  <span className="whitespace-nowrap">제안 받은 업무 · {pendingOffersCount}건</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('talent_calendar')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-semibold"
                >
                  <Calendar className="w-4 h-4" />
                  <span>1시간 단위 캘린더 설정</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3 bg-white/5 rounded-2xl p-5 border border-white/10 tabular-nums">
              <div className="p-3 rounded-xl bg-white/5">
                <p className="text-xs text-slate-300">제안 대기 업무</p>
                <p className="text-2xl font-bold text-[#D9F98F] mt-1">{pendingOffersCount}건</p>
              </div>
              <div className="p-3 rounded-xl bg-white/5">
                <p className="text-xs text-slate-300">완료 · 납기 준수</p>
                <p className="text-2xl font-bold text-white mt-1">
                  {profileMode === 'existing' ? `${currentTalent.onTimeRate}%` : '신규'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-white/5 col-span-2 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-300">대표 직무 역량 레벨</p>
                  <p className="text-sm font-bold text-white mt-0.5">
                    {activeTalent.skillDetails[0]?.skill ?? '자료 정리'}
                  </p>
                </div>
                <SkillLevelBadge level={activeTalent.skillDetails[0]?.level ?? 1} />
              </div>
            </div>
          </section>

          {/* 4 Quick Summary Cards */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#5B49E0]" />
                  <h4 className="text-base font-bold text-[#1F2038]">내 역량 레벨 요약</h4>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('talent_levels')}
                  className="text-xs font-semibold text-[#5B49E0] hover:underline"
                >
                  상세 기준 보기 →
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {activeTalent.skillDetails.map((sd) => (
                  <SkillLevelBadge key={sd.skill} level={sd.level} skillName={sd.skill} />
                ))}
              </div>
              <p className="text-xs text-slate-600">
                완료 건수, 납기 준수율, 기업 평가가 누적되면 별도 시험 없이 상위 레벨로 자동 상승합니다.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#5B49E0]" />
                  <h4 className="text-base font-bold text-[#1F2038]">오늘의 배정 일정 및 가용 시간</h4>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('talent_calendar')}
                  className="text-xs font-semibold text-[#5B49E0] hover:underline"
                >
                  시간 수정 →
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed tabular-nums">
                오늘({formatShortDateKR(BASE_TODAY_DATE)}) 설정된 가능 시간:{' '}
                <strong className="text-[#1F2038]">
                  {(
                    activeTalent.dateExceptions[BASE_TODAY_DATE] ??
                    activeTalent.availableHoursByDayOfWeek[6] ??
                    []
                  ).length}
                  시간
                </strong>{' '}
                · 진행 중인 업무: <strong>{task.title}</strong>
              </p>
              <button
                type="button"
                onClick={() => onNavigate('talent_active')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B49E0] hover:underline"
              >
                <BriefcaseBusiness className="w-3.5 h-3.5" />
                <span>진행 중 업무 제출 현황 열기</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>
        </div>
      )}

      {/* 2. 내 프로필 · 고용24 인증 (talent_profile) */}
      {activeTab === 'talent_profile' && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-[#5B49E0]" />
                  <h3 className="text-base font-bold text-[#1F2038]">
                    고용24 교육 이수 인증 연동 (시뮬레이션)
                  </h3>
                </div>
                <p className="text-xs text-slate-500">
                  고용24 계정 연동 시 교육 과정명·이수 시간·이수일이 자동 반영됩니다.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {profileMode === 'new' && !newApplicantLinked && (
                  <button
                    type="button"
                    onClick={() => setNewApplicantLinked(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs font-semibold whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>고용24 계정 연동 시뮬레이션</span>
                  </button>
                )}
                {profileMode === 'new' && newApplicantLinked && (
                  <button
                    type="button"
                    onClick={() => setNewApplicantLinked(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 whitespace-nowrap"
                  >
                    <span>연동 전 상태로 되돌리기</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowCourseGuideModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-[#F7F7FC] hover:bg-slate-200 text-[#1F2038] text-xs font-semibold whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>고용24 교육 안내</span>
                </button>
              </div>
            </div>

            {isCertified && displayedCourse ? (
              <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-[#5B49E0]/30 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-5 space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>고용24 교육 이수 인증</span>
                  </div>
                  <p className="text-base font-bold text-[#1F2038] pt-1">{displayedCourse.name}</p>
                </div>
                <div className="md:col-span-7 grid grid-cols-3 gap-4 text-xs tabular-nums">
                  <div>
                    <p className="text-slate-500">이수 시간</p>
                    <p className="text-sm font-bold text-[#1F2038] mt-0.5">{displayedCourse.hours}시간</p>
                  </div>
                  <div>
                    <p className="text-slate-500">이수일</p>
                    <p className="text-sm font-bold text-[#1F2038] mt-0.5">{displayedCourse.date}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">매칭 참여 상태</p>
                    <p className="text-sm font-bold text-[#5B49E0] mt-0.5">추천 대상 포함</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-red-50/70 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-100 border border-red-300 text-red-800 text-xs font-bold">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    <span>인증 미완료</span>
                  </div>
                  <p className="text-sm font-bold text-red-950">
                    고용24 교육 이수 내역이 확인되지 않아 현재 기업 매칭 추천 대상에서 제외됩니다.
                  </p>
                  <p className="text-xs text-red-800">
                    별도 직무 테스트 대신 고용24 연계 교육 이수 인증 완료 후 즉시 업무 제안을 받을 수 있습니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCourseGuideModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  고용24 교육 과정 안내 확인
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
              <Lock className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                개인정보 최소 수집 원칙: 주민등록번호·계좌 사본 등 불필요한 민감 개인정보는 수집 및 표시하지 않습니다.
              </span>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-xs text-slate-500">활동 거점 · 희망 시급</p>
              <p className="text-lg font-bold text-[#1F2038] mt-1">
                경상남도 {activeTalent.region}시 · {formatKRW(activeTalent.hourlyRate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">확인된 검증 배지</p>
              <div className="flex flex-wrap gap-3 text-xs mt-1.5">
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  본인 확인 완료
                </span>
                {isCertified && (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#5B49E0]">
                    <Award className="w-4 h-4" />
                    고용24 인증 완료
                  </span>
                )}
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">보유 직무 역량</p>
              <p className="text-sm font-bold text-[#1F2038] mt-1">{activeTalent.skills.join(' · ')}</p>
            </div>
          </section>

          {/* Work Mode & Visit Region Settings (Syncs live with company matching engine) */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#5B49E0]" />
                <h4 className="text-base font-bold text-[#1F2038]">
                  가능 수행 방식 및 현장 방문 가능 지역 설정
                </h4>
              </div>
              <span className="text-xs text-slate-500">변경 시 기업용 매칭 후보 필터에 즉시 반영됩니다</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
              <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-2.5">
                <p className="font-bold text-[#1F2038]">가능 수행 방식</p>
                <div className="flex flex-wrap gap-2">
                  {(['원격', '현장 방문'] as WorkMode[]).map((mode) => {
                    const active = activeTalent.workModes.includes(mode);
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => toggleActiveWorkMode(mode)}
                        className={`px-3.5 py-2 rounded-xl font-semibold border transition-colors ${
                          active
                            ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        {mode} {active ? '가능' : '미선택'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-2.5">
                <p className="font-bold text-[#1F2038]">현장 방문 가능 지역 · 포장·제품 검수</p>
                <div className="flex flex-wrap gap-2">
                  {VISIT_REGION_OPTIONS.map((reg) => {
                    const active = activeTalent.visitRegions.includes(reg);
                    return (
                      <button
                        key={reg}
                        type="button"
                        disabled={!activeTalent.workModes.includes('현장 방문')}
                        onClick={() => toggleActiveVisitRegion(reg)}
                        className={`px-3.5 py-2 rounded-xl font-semibold border transition-colors disabled:opacity-40 ${
                          active
                            ? 'bg-[#1F2038] border-[#1F2038] text-[#D9F98F]'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        {reg}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* 3. 내 역량 레벨 (talent_levels) — §5-2 & §5-11 */}
      {activeTab === 'talent_levels' && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
            <div>
              <h3 className="text-lg font-bold text-[#1F2038]">
                {activeTalent.alias} 직무별 역량 레벨 (직무 테스트 없음 · 수행 실적 자동 반영)
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                동일 직무에서의 수행 완료 건수, 납기 준수율, 기업 평가가 누적되면 별도 시험 없이 상위 레벨로 승급됩니다.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeTalent.skillDetails.map((sd) => (
                <div
                  key={sd.skill}
                  className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1F2038]">{sd.skill}</span>
                    <SkillLevelBadge level={sd.level} />
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-xs tabular-nums pt-1">
                    <div>
                      <p className="text-slate-500">완료</p>
                      <p className="font-bold text-[#1F2038]">{sd.completedCount}건</p>
                    </div>
                    <div>
                      <p className="text-slate-500">평점</p>
                      <p className="font-bold text-[#1F2038]">
                        {sd.avgRating !== null ? `${sd.avgRating.toFixed(1)}점` : '없음'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">납기 준수</p>
                      <p className="font-bold text-[#5B49E0]">{sd.onTimeRate}%</p>
                    </div>
                    <div>
                      <p className="text-slate-500">고용24</p>
                      <p className="font-bold text-[#1F2038]">{sd.work24Hours}h</p>
                    </div>
                  </div>
                  <p className="text-xs text-[#5B49E0] font-semibold">
                    다음 레벨 조건: {sd.nextLevelRemaining ?? '유지 조건 충족 중'}
                  </p>
                </div>
              ))}
            </div>

            {/* Promotion Example Box */}
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5 text-xs">
              <p className="font-bold text-emerald-950">
                승급 직전 예시 ({promoTalent.alias}): 수행 건수·평점 누적으로 자동 승급 예정
              </p>
              <p className="text-emerald-900">
                {promoTalent.skillDetails[0]?.nextLevelRemaining ??
                  '1건 추가 완료 시 Lv.2 기초 → Lv.3 숙련으로 자동 승급됩니다.'}
              </p>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-3">
            <h4 className="text-base font-bold text-[#1F2038]">일조각 Lv.1~5 단계 기준 안내</h4>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {SKILL_LEVEL_CRITERIA.map((m) => (
                <div
                  key={m.level}
                  className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-1.5"
                >
                  <SkillLevelBadge level={m.level} />
                  <p className="text-[11px] font-bold text-[#1F2038]">{m.criteriaDesc}</p>
                  <p className="text-[11px] text-slate-600 leading-relaxed">{m.summary}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 4. 1시간 단위 가능 시간 캘린더 (talent_calendar) — §5-11 */}
      {activeTab === 'talent_calendar' && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5 select-none">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#5B49E0]" />
                  <h3 className="text-base font-bold text-[#1F2038]">
                    1시간 단위 가능 시간 캘린더 (매칭 엔진 실시간 연동)
                  </h3>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  00:00~24:00 전체 시간 칸을 클릭하거나 마우스로 드래그해 한 번에 선택/해제하세요. 변경 즉시 기업 매칭 결과에 반영됩니다.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => applyWeeklyBatchPreset('morning')}
                  className="px-3 py-1.5 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
                >
                  평일 오전 일괄 · 09–13시
                </button>
                <button
                  type="button"
                  onClick={() => applyWeeklyBatchPreset('afternoon')}
                  className="px-3 py-1.5 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
                >
                  평일 오후 일괄 · 13–18시
                </button>
                <button
                  type="button"
                  onClick={() => applyWeeklyBatchPreset('night')}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-xs font-semibold text-[#4B3AD0] whitespace-nowrap"
                >
                  야간·새벽 일괄 · 22–06시
                </button>
                <button
                  type="button"
                  onClick={() => applyWeeklyBatchPreset('full24')}
                  className="px-3 py-1.5 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
                >
                  평일 24시간 전체
                </button>
                <button
                  type="button"
                  onClick={() => applyWeeklyBatchPreset('clear')}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-600 whitespace-nowrap"
                >
                  평일 선택 비우기
                </button>
              </div>
            </div>

            {/* Range Filter + Legend */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="inline-flex p-1 bg-[#F7F7FC] border border-slate-200 rounded-xl self-start">
                {(
                  [
                    { id: 'all' as const, label: '전체 24시간' },
                    { id: 'day' as const, label: '주간 09–21시' },
                    { id: 'night' as const, label: '야간·새벽 22–06시' },
                  ] as const
                ).map((rng) => (
                  <button
                    key={rng.id}
                    type="button"
                    onClick={() => setCalendarRange(rng.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      calendarRange === rng.id
                        ? 'bg-[#5B49E0] text-white'
                        : 'text-slate-600 hover:text-[#1F2038]'
                    }`}
                  >
                    {rng.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="w-3.5 h-3.5 rounded bg-[#5B49E0]" />
                  <span>가능 시간 · 수정 가능</span>
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="w-3.5 h-3.5 rounded bg-[#1F2038]" />
                  <span>이미 배정된 업무 · 수정 불가</span>
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span className="w-3.5 h-3.5 rounded bg-[#F7F7FC] border border-slate-300" />
                  <span>불가</span>
                </span>
              </div>
            </div>

            {/* 1-hour grid: up to 24 hourly rows x 7 weekdays */}
            <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
              <table className="w-full min-w-[600px] text-xs border-collapse">
                <thead className="sticky top-0 bg-white z-10">
                  <tr>
                    <th className="py-2 text-left text-slate-500 font-semibold w-28">1시간 구간</th>
                    {WEEKDAYS.map((wd) => (
                      <th key={wd.day} className="py-2 text-center text-[#1F2038] font-bold">
                        {wd.label}요일
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {displayedCalendarHours.map((hour) => (
                    <tr key={hour}>
                      <td className="py-1.5 font-semibold text-slate-700">
                        {String(hour).padStart(2, '0')}:00–{String(hour + 1).padStart(2, '0')}:00
                      </td>
                      {WEEKDAYS.map((wd) => {
                        const isLocked = LOCKED_SLOTS.has(`${wd.day}-${hour}`);
                        const dayHours = activeTalent.availableHoursByDayOfWeek[wd.day] ?? [];
                        const isAvailable = isLocked || dayHours.includes(hour);
                        return (
                          <td key={`${wd.day}-${hour}`} className="p-1 text-center">
                            <button
                              type="button"
                              disabled={isLocked}
                              onPointerDown={() => {
                                if (isLocked) return;
                                const mode = isAvailable ? 'remove' : 'add';
                                setDragPaintMode(mode);
                                applyHourCell(wd.day, hour, mode);
                              }}
                              onPointerEnter={() => {
                                if (!dragPaintMode || isLocked) return;
                                applyHourCell(wd.day, hour, dragPaintMode);
                              }}
                              className={`w-full py-1.5 rounded-lg font-semibold transition-colors ${
                                isLocked
                                  ? 'bg-[#1F2038] text-[#D9F98F] cursor-not-allowed'
                                  : isAvailable
                                    ? 'bg-[#5B49E0] text-white hover:bg-[#4B3AD0]'
                                    : 'bg-[#F7F7FC] text-slate-400 hover:bg-slate-200'
                              }`}
                            >
                              {isLocked ? '배정됨' : isAvailable ? '가능' : '-'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Single Date Exception Editor */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-[#1F2038]">특정 날짜 예외 설정</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  특정 날짜만 주간 반복 일정과 다르게 시간을 열거나 닫을 수 있습니다.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  min={BASE_TODAY_DATE}
                  max={addDaysISO(BASE_TODAY_DATE, 30)}
                  value={exceptionDate}
                  onChange={(e) => e.target.value && setExceptionDate(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-1.5 text-xs font-semibold text-[#1F2038] tabular-nums"
                />
                {activeTalent.dateExceptions[exceptionDate] !== undefined && (
                  <button
                    type="button"
                    onClick={() => onUpdateTalentDateException(activeTalent.id, exceptionDate, null)}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    반복 일정으로 초기화
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 tabular-nums">
              {ALL_HOURS.map((h) => {
                const active = exceptionHours.includes(h);
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => toggleExceptionHour(h)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                        : 'bg-[#F7F7FC] border-slate-200 text-slate-500 hover:border-[#5B49E0]'
                    }`}
                  >
                    {String(h).padStart(2, '0')}:00
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* 5. 제안 받은 업무 (talent_offers) — Signature Required on Accept (§5-8) */}
      {activeTab === 'talent_offers' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-[#1F2038]">제안 받은 업무 (당사자 수락 및 전자서명)</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              업무 수락 시 표준 약정 내용을 확인하고 전자서명 패드에서 서명을 완료하면 기업 화면에 즉시 반영됩니다.
            </p>
          </div>

          {!isCertified ? (
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
              고용24 교육 이수 인증이 완료되어야 기업 업무 제안을 수신하고 수락할 수 있습니다. [내 프로필·인증]에서 연동을 시연해 주세요.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {offeredTasks.map((offer) => (
                <div
                  key={offer.id}
                  className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <TaskTypeBadge
                        category={workTypeToCategory(offer.taskType)}
                        taskType={offer.taskType}
                        workMode={offer.workMode}
                        compact
                      />
                      <p className="text-xs text-slate-500">
                        {offer.workRegion ? offer.workRegion : offer.companyRegion}
                      </p>
                      <h4 className="text-sm font-bold text-[#1F2038]">{offer.title}</h4>
                      <p className="text-xs text-[#5B49E0] font-semibold">{offer.role}</p>
                    </div>
                    <SecurityGradeIndicator grade={offer.dataGrade} size="sm" />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <SkillLevelBadge level={offer.minLevel} skillName={`요구 ${offer.requiredSkill}`} compact />
                    <span className="text-xs font-bold text-[#1F2038] tabular-nums">
                      예상 보수 {formatKRW(offer.pay)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 tabular-nums border-t border-slate-200/80 pt-2">
                    배정 시간: {offer.timeWindow} ({offer.hours}시간)
                  </p>

                  {offer.status === '대기' ? (
                    signingOfferId === offer.id ? (
                      <div className="p-4 rounded-xl bg-white border border-[#5B49E0] space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B49E0]">
                            <FileSignature className="w-4 h-4" />
                            <span>업무 수락 전자서명</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setSigningOfferId(null)}
                            className="text-xs text-slate-500 hover:text-[#1F2038]"
                          >
                            닫기
                          </button>
                        </div>
                        <SignaturePad
                          signerLabel={`${activeTalent.alias} · 수락 서명`}
                          onComplete={(dataUrl) => {
                            onRespondOffer(offer.id, '수락', dataUrl);
                            setSigningOfferId(null);
                          }}
                        />
                        <p className="text-[11px] text-slate-500">
                          ※ 전자서명은 발표용 시뮬레이션이며 서명 데이터는 브라우저 메모리에만 유지됩니다.
                        </p>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setSigningOfferId(offer.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs font-semibold"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>업무 수락 · 전자서명</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondOffer(offer.id, '거절')}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>거절</span>
                        </button>
                      </div>
                    )
                  ) : (
                    <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>응답 완료: {offer.status} 처리됨</span>
                      </span>
                      {offer.status === '수락' && contractState.talentSignature && (
                        <span className="text-[11px] text-[#5B49E0]">전자서명 완료</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 6. 진행 중 업무 (talent_active) */}
      {activeTab === 'talent_active' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1F2038]">진행 중 업무 현황</h3>
            <span className="text-xs font-semibold text-[#5B49E0]">단계 {managementStage} / 5</span>
          </div>
          <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1">
                <TaskTypeBadge
                  category={task.category}
                  taskType={task.taskType}
                  workMode={task.workMode}
                  compact
                />
                <p className="text-xs text-slate-500">
                  {task.workMode === '현장 방문'
                    ? `${task.workRegion ?? '김해'} 현장 · ${task.onsiteLocationDetail ?? '상세 주소 계약 확정 후 공개'}`
                    : '김해 제조 소기업 (가상)'}
                </p>
                <h4 className="text-base font-bold text-[#1F2038]">{task.title}</h4>
              </div>
              <SecurityGradeIndicator grade={task.dataType === 'public' ? '허용' : task.dataType === 'internal_pii' ? '조건부' : '제외'} />
            </div>
            <p className="text-xs text-slate-600">{task.scope}</p>

            {task.workMode === '현장 방문' && (
              <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => setOnsiteCheckedIn((v) => !v)}
                  className={`px-3.5 py-2 rounded-xl font-bold transition-colors whitespace-nowrap ${
                    onsiteCheckedIn
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-[#1F2038] text-[#D9F98F]'
                  }`}
                >
                  {onsiteCheckedIn ? '현장 체크인 완료 · 클릭 시 해제' : '현장 도착 체크인'}
                </button>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-[#F7F7FC] hover:border-[#5B49E0] cursor-pointer font-semibold text-[#1F2038] whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5 text-[#5B49E0]" />
                  <span>{talentProofFileName ? `기록됨: ${talentProofFileName}` : '작업 증빙 파일 선택'}</span>
                  <input
                    type="file"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setTalentProofFileName(f.name);
                    }}
                  />
                </label>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#1F2038] tabular-nums">
                마감: {formatShortDateKR(task.deadlineDate)} {task.deadlineHour}:00 · 체크리스트{' '}
                {task.checklist.length}개 항목
              </span>
              {interimSubmitted ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>중간 산출물 제출 완료 (기업 검수 대기)</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setInterimSubmitted(true)}
                  className="px-4 py-2 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs font-semibold whitespace-nowrap"
                >
                  중간 산출물 제출하기
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 7. 내 수행 이력 (talent_history) */}
      {activeTab === 'talent_history' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#1F2038] whitespace-nowrap">내 수행 이력</h3>
            {profileMode === 'existing' && (
              <span className="text-xs font-semibold text-[#5B49E0] tabular-nums whitespace-nowrap">
                완료 {currentTalent.completedCount}건 · 납기 준수 {currentTalent.onTimeRate}%
              </span>
            )}
          </div>
          {profileMode === 'new' ? (
            <p className="text-xs text-slate-500 py-2">아직 완료된 업무 수행 이력이 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 whitespace-nowrap">
                    <th className="pb-2.5 font-semibold">일자</th>
                    <th className="pb-2.5 font-semibold">업무 유형</th>
                    <th className="pb-2.5 font-semibold">수행 업무</th>
                    <th className="pb-2.5 font-semibold">시간</th>
                    <th className="pb-2.5 font-semibold text-right">정산액</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {completedHistory.map((h) => (
                    <tr key={h.id}>
                      <td className="py-3 text-slate-500">{h.date}</td>
                      <td className="py-3 font-semibold text-[#5B49E0]">{h.taskType}</td>
                      <td className="py-3 font-semibold text-[#1F2038]">{h.title}</td>
                      <td className="py-3 text-slate-600">{h.hours}</td>
                      <td className="py-3 text-right font-bold text-[#1F2038]">{formatKRW(h.pay)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* 8. 내 평판 · 리뷰 (talent_reputation) */}
      {activeTab === 'talent_reputation' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#1F2038]">내 평판 및 리뷰 상태</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                업무 유형별 평가, AI 장단점 요약, 받은 리뷰(게시됨·보류·검토 중)를 확인하고 답글 또는 부당 리뷰 신고를 할 수 있습니다.
              </p>
            </div>
            {profileMode === 'new' && (
              <span className="px-3 py-1 rounded-lg bg-[#F7F7FC] border border-slate-200 text-xs font-bold text-[#5B49E0] whitespace-nowrap">
                신규 · 평가 없음
              </span>
            )}
          </div>

          {profileMode === 'new' ? (
            <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2">
              <p className="text-sm font-bold text-[#1F2038]">
                신규 · 평가 없음 (초기 참여 불이익 없음)
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                아직 수행 평가가 없는 신규 인재도 불이익을 받지 않도록 평점 대신 <strong>고용24 교육 이수 인증</strong>과
                매칭 중립 점수를 적용해 첫 업무 참여 기회를 제공합니다.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 tabular-nums">
                {myTypeAverages.map((item) => (
                  <div key={item.taskType} className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200">
                    <p className="text-xs text-slate-500">{item.taskType}</p>
                    <p className="text-base font-bold text-[#1F2038] mt-1">
                      {item.avg !== null ? `${item.avg}점 (${item.count}건)` : '평가 없음'}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {mySummary.prosChips.map((p) => (
                  <span
                    key={p.label}
                    className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold whitespace-nowrap"
                  >
                    장점 · {p.label} · {p.count}건
                  </span>
                ))}
                {mySummary.consChips.map((c) => (
                  <span
                    key={c.label}
                    className="px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold whitespace-nowrap"
                  >
                    주의 · {c.label} · {c.count}건
                  </span>
                ))}
              </div>

              <div className="space-y-2.5">
                {myReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#1F2038]">
                        {rev.authorLabel} · {rev.taskType} · {rev.createdAt}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold ${
                          rev.status === 'published' || rev.status === 'masked_published'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : rev.status === 'held'
                              ? 'bg-amber-100 text-amber-950 border border-amber-300'
                              : 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        {rev.status === 'published'
                          ? `게시됨 (${rev.rating.toFixed(1)})`
                          : rev.status === 'masked_published'
                            ? `게시됨 · 마스킹 (${rev.rating.toFixed(1)})`
                            : rev.status === 'held'
                              ? '보류 (인신공격 필터링)'
                              : '검토 중 (집계 제외)'}
                      </span>
                    </div>

                    <p className="text-sm text-[#1F2038]">{rev.comment}</p>

                    {rev.talentReply && (
                      <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700">
                        <strong className="text-[#5B49E0]">내 답글:</strong> {rev.talentReply}
                      </div>
                    )}

                    {(rev.status === 'published' || rev.status === 'masked_published') && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {!rev.talentReply && (
                          <button
                            type="button"
                            onClick={() => {
                              setReplyOpenId(replyOpenId === rev.id ? null : rev.id);
                              setReplyDraft('');
                            }}
                            className="font-semibold text-[#5B49E0] hover:underline whitespace-nowrap"
                          >
                            답글 작성
                          </button>
                        )}
                        {rev.reportedByTalent ? (
                          <span className="font-semibold text-amber-800">
                            신고 접수됨 · 담당자 검토 중
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onReportReview(rev.id)}
                            className="inline-flex items-center gap-1 text-slate-500 hover:text-amber-800 font-medium"
                          >
                            <Flag className="w-3 h-3" />
                            <span>부당한 리뷰 신고</span>
                          </button>
                        )}
                      </div>
                    )}

                    {replyOpenId === rev.id && (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={replyDraft}
                          onChange={(e) => setReplyDraft(e.target.value)}
                          placeholder="답글 내용을 입력하세요"
                          className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!replyDraft.trim()) return;
                            onReplyReview(rev.id, replyDraft.trim());
                            setReplyOpenId(null);
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-[#5B49E0] text-white font-semibold"
                        >
                          등록
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 9. 기업 평가 작성 (talent_company_review) */}
      {activeTab === 'talent_company_review' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#5B49E0]" />
            <h3 className="text-base font-bold text-[#1F2038]">완료 업무 기업 평가 작성 (양방향)</h3>
          </div>
          {compSubmitted ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
              기업 평가가 저장되어 기업용 [인재 평판 → 기업 평판 보기]에 반영되었습니다.
            </div>
          ) : (
            <form onSubmit={handleSubmitCompanyReview} className="space-y-4 text-xs max-w-xl">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="space-y-1">
                  <span className="block font-semibold text-slate-600">지시 명확성</span>
                  <select
                    value={compClarity}
                    onChange={(e) => setCompClarity(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-[#F7F7FC] px-2.5 py-2 font-semibold"
                  >
                    {[5, 4, 3, 2, 1].map((v) => (
                      <option key={v} value={v}>{v}점</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="block font-semibold text-slate-600">지급 신속성</span>
                  <select
                    value={compPayment}
                    onChange={(e) => setCompPayment(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-[#F7F7FC] px-2.5 py-2 font-semibold"
                  >
                    {[5, 4, 3, 2, 1].map((v) => (
                      <option key={v} value={v}>{v}점</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="block font-semibold text-slate-600">요구 범위 준수</span>
                  <select
                    value={compScope}
                    onChange={(e) => setCompScope(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-[#F7F7FC] px-2.5 py-2 font-semibold"
                  >
                    {[5, 4, 3, 2, 1].map((v) => (
                      <option key={v} value={v}>{v}점</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="block font-semibold text-slate-600">안전수칙 안내</span>
                  <select
                    value={compSafetyGuidance}
                    onChange={(e) => setCompSafetyGuidance(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 bg-[#F7F7FC] px-2.5 py-2 font-semibold"
                  >
                    {[5, 4, 3, 2, 1].map((v) => (
                      <option key={v} value={v}>{v}점</option>
                    ))}
                  </select>
                </label>
              </div>
              <textarea
                rows={3}
                value={compComment}
                onChange={(e) => setCompComment(e.target.value)}
                placeholder="완료 조건 명확성, 정산 안내 등 기업에 대한 평가를 입력하세요"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-xs"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#1F2038] hover:bg-[#5B49E0] text-white font-semibold"
              >
                기업 평가 등록
              </button>
            </form>
          )}
        </section>
      )}

      {/* 10. 정산 내역 (talent_settlement) */}
      {activeTab === 'talent_settlement' && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#5B49E0]" />
              <h3 className="text-base font-bold text-[#1F2038]">정산 및 지급 내역</h3>
            </div>
            <span className="text-sm font-bold text-[#5B49E0] tabular-nums">
              누적 정산액 {formatKRW(completedHistory.reduce((s, h) => s + h.pay, 0))}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="pb-2.5 font-semibold">정산일</th>
                  <th className="pb-2.5 font-semibold">수행 업무</th>
                  <th className="pb-2.5 font-semibold">수행 시간</th>
                  <th className="pb-2.5 font-semibold text-right">지급액</th>
                  <th className="pb-2.5 font-semibold text-right">상태</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {completedHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="py-3 text-slate-500">{h.date}</td>
                    <td className="py-3 font-semibold text-[#1F2038]">{h.title}</td>
                    <td className="py-3 text-slate-600">{h.hours}</td>
                    <td className="py-3 text-right font-bold text-[#1F2038]">{formatKRW(h.pay)}</td>
                    <td className="py-3 text-right font-semibold text-emerald-700">지급 완료</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Work24 Education Guide Modal */}
      {showCourseGuideModal && (
        <div className="fixed inset-0 z-50 bg-[#1F2038]/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-[#1F2038]">고용24 교육 이수 인증 안내 (시뮬레이션)</h4>
              <button
                type="button"
                onClick={() => setShowCourseGuideModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#1F2038]"
                aria-label="안내 닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
              <p>
                일조각은 별도의 자체 직무 테스트를 운영하지 않고, <strong>고용24 직업능력개발 교육 이수 내역</strong>을
                기준으로 기본 역량을 확인하는 모델을 제안합니다.
              </p>
              <div className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-1">
                <p className="font-bold text-[#1F2038]">참여 권장 분야 예시 (가상 분류)</p>
                <p>· 사무: 자료 정리·데이터 입력·기초 회계 실무 과정</p>
                <p>· 홍보: 디지털 콘텐츠·홍보 이미지 문안 편집 과정</p>
                <p>· 온라인 판매: 이커머스 상품 등록·고객응대 실무 과정</p>
                <p>· 포장 (포장·제품 검수): 스마트 물류 완충 포장, 완제품 품질 육안 검수 실무 과정</p>
              </div>
              <p className="text-[11px] text-slate-500">
                ※ 고용24 연계 인증(가상 데이터). 실제 연동 시 이용 약관·개인정보 제공 동의·기관 협의가 필요합니다.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              {profileMode === 'new' && !newApplicantLinked && (
                <button
                  type="button"
                  onClick={() => {
                    setNewApplicantLinked(true);
                    setShowCourseGuideModal(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#5B49E0] text-white text-xs font-semibold"
                >
                  연동 완료 시뮬레이션 적용
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowCourseGuideModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
