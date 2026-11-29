import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  SlidersHorizontal,
  ArrowRight,
  UserX,
  Info,
  X,
  Calendar,
  MapPin,
} from 'lucide-react';
import {
  AssignedMember,
  MatchingAnalysis,
  Talent,
  TalentReview,
  TaskRequest,
} from '../types/iljogak';
import {
  DEFAULT_DEMO_TASK,
  IMPOSSIBLE_DEADLINE_TASK,
  MULTI_DAY_DEMO_TASK,
  NIGHT_24H_DEMO_TASK,
  PACK_INSPECT_DEMO_TASK,
  SMALL_1H_DEMO_TASK,
  formatShortDateKR,
} from '../data/mockData';
import {
  getTalentHoursForDate,
  getTalentSkillLevelForTask,
  includesNightHours,
  runRuleBasedMatching,
} from '../utils/matchingEngine';
import { formatKRW, SkillLevelBadge, TaskTypeBadge } from '../components/CommonUI';

interface MatchingViewProps {
  task: TaskRequest;
  talents: Talent[];
  reviews: TalentReview[];
  onChangeTask: (updated: TaskRequest) => void;
  selectedComboIndex: number;
  onSelectComboIndex: (idx: number) => void;
  manualReplacements: Record<string, Talent>;
  onReplaceMember: (slotKey: string, replacement: Talent) => void;
  onInspectReputation: (talentId: string) => void;
  onGoToEdit: () => void;
  onGoToContract: () => void;
}

const SLOT_COLORS = [
  { bg: 'bg-[#5B49E0]', text: 'text-white' },
  { bg: 'bg-[#8B7FFB]', text: 'text-white' },
  { bg: 'bg-[#1F2038]', text: 'text-[#D9F98F]' },
  { bg: 'bg-emerald-600', text: 'text-white' },
];

export const MatchingView: React.FC<MatchingViewProps> = ({
  task,
  talents,
  reviews,
  onChangeTask,
  selectedComboIndex,
  onSelectComboIndex,
  manualReplacements,
  onReplaceMember,
  onInspectReputation,
  onGoToEdit,
  onGoToContract,
}) => {
  const [activePopoverMember, setActivePopoverMember] = useState<AssignedMember | null>(null);
  const [swapModalSlot, setSwapModalSlot] = useState<{
    member: AssignedMember;
    slotIdx: number;
  } | null>(null);
  const [selectedTimelineDate, setSelectedTimelineDate] = useState<string | null>(null);
  const [timelineZoom24h, setTimelineZoom24h] = useState<boolean>(false);

  const analysis: MatchingAnalysis = useMemo(
    () => runRuleBasedMatching(task, talents, reviews),
    [task, talents, reviews]
  );
  const baseCombo = analysis.combinations[selectedComboIndex] ?? analysis.combinations[0];

  const activeMembers: AssignedMember[] = useMemo(() => {
    if (!baseCombo) return [];
    return baseCombo.members.map((m, idx) => {
      const slotKey = `${baseCombo.id}-${idx}`;
      const rep = manualReplacements[slotKey];
      if (!rep) return m;
      return {
        ...m,
        talent: rep,
        matchedSkillLevel: getTalentSkillLevelForTask(rep, task),
        estimatedPay: m.hours * rep.hourlyRate,
      };
    });
  }, [baseCombo, manualReplacements, task]);

  const totalAssignedHours = activeMembers.reduce((sum, m) => sum + m.hours, 0);
  const totalTalentPay = activeMembers.reduce((sum, m) => sum + m.estimatedPay, 0);
  const platformFee = baseCombo?.platformFee ?? (task.pricingPlan === 'per_case' ? 25000 : 18000);
  const totalCost = totalTalentPay + platformFee;
  const feeRatioPct = totalCost > 0 ? Math.round((platformFee / totalCost) * 100) : 0;

  const sortedByCompletion = [...activeMembers].sort((a, b) =>
    a.date !== b.date ? b.date.localeCompare(a.date) : b.endHour - a.endHour
  );
  const completionDate = sortedByCompletion[0]?.date ?? task.deadlineDate;
  const completionHour =
    sortedByCompletion[0]?.endHour ??
    (task.workStartHour < task.workEndHour ? task.workStartHour : 0);

  const isFulfilled = totalAssignedHours >= task.requiredHours;
  const meetsDeadline =
    isFulfilled &&
    (completionDate < task.deadlineDate ||
      (completionDate === task.deadlineDate && completionHour <= task.deadlineHour));

  const isOneHourTask = task.requiredHours === 1;
  const isSmallTask = task.requiredHours <= 2;

  // Multi-day timeline dates present in activeMembers
  const uniqueMemberDates = useMemo(() => {
    const set = Array.from(new Set(activeMembers.map((m) => m.date))).sort();
    return set.length > 0 ? set : [task.deadlineDate];
  }, [activeMembers, task.deadlineDate]);

  const activeDateForTimeline =
    selectedTimelineDate && uniqueMemberDates.includes(selectedTimelineDate)
      ? selectedTimelineDate
      : uniqueMemberDates[0];

  const membersForActiveDate = activeMembers.filter((m) => m.date === activeDateForTimeline);

  const is24hWindow = task.workStartHour === 0 && task.workEndHour === 24;
  let timelineStart = 9;
  let timelineEnd = 19;
  if (timelineZoom24h || (is24hWindow && membersForActiveDate.length === 0)) {
    timelineStart = 0;
    timelineEnd = 24;
  } else if (membersForActiveDate.length > 0) {
    const minM = Math.min(...membersForActiveDate.map((m) => m.startHour));
    const maxM = Math.max(...membersForActiveDate.map((m) => m.endHour));
    if (task.workStartHour < task.workEndHour && !is24hWindow) {
      timelineStart = Math.max(0, Math.min(minM, task.workStartHour));
      timelineEnd = Math.min(
        24,
        Math.max(
          maxM,
          task.workEndHour,
          activeDateForTimeline === task.deadlineDate ? task.deadlineHour + 1 : 0
        )
      );
    } else {
      timelineStart = Math.max(0, minM - 1);
      timelineEnd = Math.min(
        24,
        Math.max(
          maxM + 1,
          minM + 4,
          activeDateForTimeline === task.deadlineDate && task.deadlineHour >= minM
            ? Math.min(24, task.deadlineHour + 1)
            : 0
        )
      );
    }
  } else if (task.workStartHour < task.workEndHour) {
    timelineStart = Math.max(0, task.workStartHour);
    timelineEnd = Math.min(24, Math.max(task.workEndHour, task.deadlineHour + 1));
  } else {
    timelineStart = 0;
    timelineEnd = 24;
  }
  const totalSpan = Math.max(1, timelineEnd - timelineStart);

  const swapCandidates = useMemo(() => {
    if (!swapModalSlot) return [];
    const currentIds = activeMembers.map((m) => m.talent.id);
    const { member } = swapModalSlot;
    return talents.filter((t) => {
      if (currentIds.includes(t.id)) return false;
      if (!t.work24Certified) return false;
      if (task.workMode === '현장 방문') {
        if (!t.workModes.includes('현장 방문')) return false;
        const reqRegion = task.workRegion ?? '김해';
        if (!t.visitRegions.includes(reqRegion)) return false;
      }
      const skillHit = task.requiredSkills.some((s) => t.skills.includes(s));
      const lvlHit = getTalentSkillLevelForTask(t, task) >= task.minSkillLevel;
      const dateHrs = getTalentHoursForDate(t, member.date);
      const hasSlot = dateHrs.some((h) => h >= member.startHour && h < member.endHour);
      return skillHit && lvlHit && hasSlot;
    });
  }, [swapModalSlot, activeMembers, talents, task]);

  const formatDurationSummary = activeMembers
    .map((m) => `${formatShortDateKR(m.date).split('(')[0]} ${m.hours}h`)
    .join(' + ');

  const isPackOrInspect = task.taskType === '포장' || task.taskType === '제품 검수';
  const hasNightHours = includesNightHours(task.workStartHour, task.workEndHour);

  return (
    <div className="space-y-6">
      {/* Top Scenario Switcher & Title */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#5B49E0]">
            <span>규칙 기반 시간 조합 매칭 결과</span>
            <TaskTypeBadge
              category={task.category}
              taskType={task.taskType}
              workMode={task.workMode}
              compact
            />
            {task.isPackInspectBundle && (
              <TaskTypeBadge category="포장" taskType="제품 검수" compact />
            )}
            <span>유사 업무 기준: {task.taskType}</span>
          </div>
          <h2 className="text-xl font-bold text-[#1F2038]">{task.title}</h2>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 pt-0.5">
            <span>필요 역량: {task.requiredSkills.join(' · ')}</span>
            <span aria-hidden="true">·</span>
            <SkillLevelBadge level={task.minSkillLevel} skillName="최소 요구" compact />
            {task.workMode === '현장 방문' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#1F2038]">
                  <MapPin className="w-3.5 h-3.5 text-[#5B49E0]" />
                  {task.workRegion ?? '김해'} 현장
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              허용 {String(task.workStartHour).padStart(2, '0')}:00–
              {String(task.workEndHour).padStart(2, '0')}:00 · 마감 {formatShortDateKR(task.deadlineDate)}{' '}
              {String(task.deadlineHour).padStart(2, '0')}:00
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeTask({ ...DEFAULT_DEMO_TASK })}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
              !task.isPackInspectBundle &&
              task.requiredHours === 8 &&
              task.deadlineDate === DEFAULT_DEMO_TASK.deadlineDate &&
              task.deadlineHour >= 17 &&
              task.workStartHour === 9
                ? 'bg-[#1F2038] text-white border-[#1F2038]'
                : 'bg-[#F7F7FC] text-[#1F2038] border-slate-200 hover:bg-slate-200'
            }`}
          >
            8인시 당일(18시)
          </button>
          <button
            type="button"
            onClick={() => onChangeTask({ ...PACK_INSPECT_DEMO_TASK })}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
              task.isPackInspectBundle
                ? 'bg-[#5B49E0] text-white border-[#5B49E0]'
                : 'bg-[#F7F7FC] text-[#1F2038] border-slate-200 hover:bg-slate-200'
            }`}
          >
            포장+검수 6인시(현장)
          </button>
          <button
            type="button"
            onClick={() => onChangeTask({ ...NIGHT_24H_DEMO_TASK })}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
              task.workStartHour === 22 && task.workEndHour === 6
                ? 'bg-[#5B49E0] text-white border-[#5B49E0]'
                : 'bg-[#F7F7FC] text-[#1F2038] border-slate-200 hover:bg-slate-200'
            }`}
          >
            야간·새벽(22–06시)
          </button>
          <button
            type="button"
            onClick={() => onChangeTask({ ...SMALL_1H_DEMO_TASK })}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
              task.requiredHours === 1
                ? 'bg-[#5B49E0] text-white border-[#5B49E0]'
                : 'bg-[#F7F7FC] text-[#1F2038] border-slate-200 hover:bg-slate-200'
            }`}
          >
            1인시 소규모(17시)
          </button>
          <button
            type="button"
            onClick={() => onChangeTask({ ...MULTI_DAY_DEMO_TASK })}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
              !task.isPackInspectBundle &&
              task.deadlineDate === MULTI_DAY_DEMO_TASK.deadlineDate &&
              task.workStartHour === 9
                ? 'bg-[#5B49E0] text-white border-[#5B49E0]'
                : 'bg-[#F7F7FC] text-[#1F2038] border-slate-200 hover:bg-slate-200'
            }`}
          >
            모레 마감(2일 배분)
          </button>
          <button
            type="button"
            onClick={() => onChangeTask({ ...IMPOSSIBLE_DEADLINE_TASK })}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
              task.deadlineDate === DEFAULT_DEMO_TASK.deadlineDate && task.deadlineHour <= 13
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-[#F7F7FC] text-[#1F2038] border-slate-200 hover:bg-slate-200'
            }`}
          >
            마감 불가(13시)
          </button>
        </div>
      </div>

      {/* Night-shift Statutory Check Banner */}
      {hasNightHours && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">야간 근무 관련 법정 요건 확인 필요</p>
              <p className="mt-0.5 leading-relaxed">
                작업 허용 시간대에 야간·새벽 구간(22:00–06:00)이 포함되어 있습니다. 시간제 근로형 계약 시
                야간근로 가산·휴게·동의 요건을 근로조건 확인 단계에서 꼭 점검하세요.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeTask({ ...task, workStartHour: 0, workEndHour: 24 })}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 font-semibold text-amber-950 hover:bg-amber-100 whitespace-nowrap"
            >
              24시간 전체로 전환
            </button>
            <button
              type="button"
              onClick={() => onChangeTask({ ...task, workStartHour: 9, workEndHour: 18 })}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 font-semibold text-amber-950 hover:bg-amber-100 whitespace-nowrap"
            >
              주간(09–18시) 전환
            </button>
          </div>
        </div>
      )}

      {/* Impossible Deadline / Shortage Alert */}
      {!isFulfilled && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-red-900 text-sm font-bold">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
              <span>
                시간 부족 · 외부 위탁 비권장 (필요 {task.requiredHours}인시 중 최대 {totalAssignedHours}시간만 확보 가능)
              </span>
            </div>
            <p className="text-xs text-red-800 leading-relaxed">
              {formatShortDateKR(task.deadlineDate)} {task.deadlineHour}:00 마감 기준으로는 가용 인력의 시간 합이 부족해 납기 충족이 어렵습니다.
              {analysis.suggestedDeadlineHour
                ? ` 마감을 ${analysis.suggestedDeadlineHour}:00로 조정하면 ${task.requiredHours}/${task.requiredHours}시간 매칭이 가능합니다.`
                : ' 마감 일자를 모레로 연장하거나 내부 전담 인력 배정을 권장합니다.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            {analysis.suggestedDeadlineHour && (
              <button
                type="button"
                onClick={() =>
                  onChangeTask({
                    ...task,
                    deadlineHour: analysis.suggestedDeadlineHour!,
                  })
                }
                className="px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold whitespace-nowrap"
              >
                마감 {analysis.suggestedDeadlineHour}:00로 조정 적용
              </button>
            )}
            <button
              type="button"
              onClick={() => onChangeTask({ ...MULTI_DAY_DEMO_TASK })}
              className="px-4 py-2.5 rounded-xl bg-white border border-red-300 text-red-900 hover:bg-red-100 text-xs font-semibold whitespace-nowrap"
            >
              마감 모레로 연장 (2일 배분)
            </button>
          </div>
        </div>
      )}

      {/* Top Summary Bar: Fulfillment Progress + Cost + Deadline */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 space-y-2.5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold text-slate-500">필요 인시 충족 현황</span>
              <span
                className={`text-lg font-bold tabular-nums ${
                  isFulfilled ? 'text-[#5B49E0]' : 'text-red-600'
                }`}
              >
                {totalAssignedHours} / {task.requiredHours}시간 {isFulfilled ? '충족' : '부족'}
              </span>
            </div>
            <div className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  isFulfilled ? 'bg-[#5B49E0]' : 'bg-red-500'
                }`}
                style={{
                  width: `${Math.min(100, Math.round((totalAssignedHours / Math.max(1, task.requiredHours)) * 100))}%`,
                }}
              />
            </div>
            <p className="text-xs text-slate-600 tabular-nums">
              {isOneHourTask
                ? '1인시 소규모 단독 매칭 (1시간 블록 1개) → 자체 검수 완료'
                : `시간 조합: ${formatDurationSummary || '0h'} → 하나의 통합 결과물`}
            </p>
          </div>

          <div className="md:col-span-4 md:border-l md:border-slate-100 md:pl-6 space-y-1">
            <span className="text-xs font-semibold text-slate-500">
              예상 총비용 (인력 보수 + 이용료)
            </span>
            <p className="text-2xl font-bold text-[#1F2038] tabular-nums">{formatKRW(totalCost)}</p>
            <p className="text-xs text-slate-500 tabular-nums">
              보수 {formatKRW(totalTalentPay)} + 이용료 {formatKRW(platformFee)} (이용료 비중 {feeRatioPct}%)
            </p>
          </div>

          <div className="md:col-span-3 md:border-l md:border-slate-100 md:pl-6 space-y-1">
            <span className="text-xs font-semibold text-slate-500">마감 일자·시각 충족</span>
            <div className="flex items-center gap-1.5 pt-0.5">
              {meetsDeadline ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="text-sm sm:text-base font-bold text-emerald-700 tabular-nums">
                    충족 ({formatShortDateKR(completionDate).split('(')[0]} {completionHour}:00)
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                  <span className="text-base font-bold text-red-700">마감 초과·미충족</span>
                </>
              )}
            </div>
            <p className="text-xs text-slate-500 tabular-nums">
              기준: {formatShortDateKR(task.deadlineDate)} {task.deadlineHour}:00
            </p>
          </div>
        </div>

        {/* Small Task Fee Advisory (§5-5) */}
        {isSmallTask && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-950">
            <span>
              <strong>소규모 업무 이용료 안내:</strong> {task.requiredHours}인시 업무는 건별 이용료(25,000원) 비중이{' '}
              <strong>{feeRatioPct}%</strong>로 높게 나타납니다. 월 6건 이상 소규모 업무는 반복 이용 요금(건당 18,000원)이 유리할 수 있습니다.
            </span>
            <span className="font-bold text-amber-900 whitespace-nowrap tabular-nums">
              이용료 비중 {feeRatioPct}%
            </span>
          </div>
        )}

        {/* Top 3 Combination Selector Tabs */}
        {analysis.combinations.length > 1 && (
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-600">
              {isOneHourTask ? '단독 후보 비교' : '규칙 기반 상위 조합 3개 비교'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {analysis.combinations.map((combo, idx) => {
                const active = idx === selectedComboIndex;
                return (
                  <button
                    key={combo.id}
                    type="button"
                    onClick={() => onSelectComboIndex(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap tabular-nums ${
                      active
                        ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                        : 'bg-[#F7F7FC] border-slate-200 text-slate-700 hover:border-[#5B49E0]'
                    }`}
                  >
                    {combo.label} ({combo.scoreBreakdown.total}점)
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Gantt Timeline Visualization (Multi-day tab support) */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#1F2038]">
              {isOneHourTask ? '단독 수행 타임라인 (1시간 블록)' : '업무 시간 조합 타임라인'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {uniqueMemberDates.length > 1
                ? '작업 가능 기간이 여러 날로 설정되어 날짜별 탭으로 구간 배분을 확인할 수 있습니다.'
                : '색 블록을 클릭하면 해당 인력의 가능 시간, 직무 역량 레벨, 수행 이력을 볼 수 있습니다.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {uniqueMemberDates.length > 1 ? (
              <div className="inline-flex items-center gap-1 p-1 bg-[#F7F7FC] border border-slate-200 rounded-xl">
                <Calendar className="w-3.5 h-3.5 text-[#5B49E0] ml-2" />
                {uniqueMemberDates.map((d) => {
                  const dayHours = activeMembers
                    .filter((m) => m.date === d)
                    .reduce((s, m) => s + m.hours, 0);
                  const active = d === activeDateForTimeline;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedTimelineDate(d)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums whitespace-nowrap ${
                        active
                          ? 'bg-[#5B49E0] text-white'
                          : 'text-slate-600 hover:text-[#1F2038]'
                      }`}
                    >
                      {formatShortDateKR(d)} · {dayHours}h
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="text-xs font-semibold text-[#5B49E0] whitespace-nowrap">
                {formatShortDateKR(activeDateForTimeline)} · 블록 클릭 시 상세 표시
              </span>
            )}
            <button
              type="button"
              onClick={() => setTimelineZoom24h((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                timelineZoom24h
                  ? 'bg-[#1F2038] border-[#1F2038] text-[#D9F98F]'
                  : 'bg-[#F7F7FC] border-slate-200 text-slate-700 hover:border-[#5B49E0]'
              }`}
            >
              {timelineZoom24h ? '배정 구간 확대 보기' : '24시간 전체 보기 (00–24시)'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className={`${totalSpan > 14 ? 'min-w-[820px]' : 'min-w-[680px]'} space-y-3`}>
            {/* Hour header */}
            <div className="grid grid-cols-12 items-center">
              <div className="col-span-3 text-xs font-semibold text-slate-500">참여 인재 / 역할</div>
              <div className="col-span-9 relative h-6 flex">
                {Array.from({ length: totalSpan + 1 }).map((_, idx) => {
                  const hour = timelineStart + idx;
                  const skipOdd = totalSpan > 16 && idx % 2 === 1 && idx !== totalSpan;
                  return (
                    <div
                      key={hour}
                      className="flex-1 text-[11px] font-medium text-slate-400 tabular-nums relative"
                    >
                      {!skipOdd && (
                        <span className="-translate-x-1/2 inline-block">
                          {String(hour).padStart(2, '0')}:00
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Gantt rows */}
            <div className="relative space-y-2.5">
              {membersForActiveDate.map((member, idx) => {
                const color = SLOT_COLORS[idx % SLOT_COLORS.length];
                const leftPct = Math.max(
                  0,
                  Math.min(100, ((member.startHour - timelineStart) / totalSpan) * 100)
                );
                const widthPct = Math.max(
                  0,
                  Math.min(100 - leftPct, (member.hours / totalSpan) * 100)
                );

                return (
                  <div key={`${member.talent.id}-${member.date}-${idx}`} className="grid grid-cols-12 items-center">
                    <div className="col-span-3 pr-3">
                      <p className="text-sm font-bold text-[#1F2038]">{member.talent.alias}</p>
                      <p className="text-xs text-slate-500">{member.assignedRole}</p>
                    </div>
                    <div className="col-span-9 relative h-11 bg-[#F7F7FC] rounded-xl border border-slate-200/80">
                      {activeDateForTimeline === task.deadlineDate &&
                        task.deadlineHour >= timelineStart &&
                        task.deadlineHour <= timelineEnd && (
                          <div
                            className="absolute top-0 bottom-0 border-r-2 border-dashed border-red-400 z-10 pointer-events-none"
                            style={{
                              left: `${((task.deadlineHour - timelineStart) / totalSpan) * 100}%`,
                            }}
                          />
                        )}
                      <button
                        type="button"
                        onClick={() => setActivePopoverMember(member)}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={`absolute top-1.5 bottom-1.5 rounded-lg ${color.bg} ${color.text} px-2.5 flex items-center justify-between text-xs font-semibold shadow-xs hover:opacity-95 transition-opacity tabular-nums overflow-hidden`}
                      >
                        <span className="truncate">
                          {String(member.startHour).padStart(2, '0')}:00–
                          {String(member.endHour).padStart(2, '0')}:00
                        </span>
                        <span className="ml-1 shrink-0">{member.hours}h</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Integrated timeline bar */}
              {!isOneHourTask && (
                <div className="grid grid-cols-12 items-center pt-2 border-t border-slate-100">
                  <div className="col-span-3 pr-3">
                    <p className="text-xs font-bold text-[#5B49E0]">해당 일자 합산</p>
                    <p className="text-[11px] text-slate-500">겹침·공백 없음 확인</p>
                  </div>
                  <div className="col-span-9 relative h-9 bg-slate-100 rounded-xl overflow-hidden">
                    {membersForActiveDate.map((member, idx) => {
                      const color = SLOT_COLORS[idx % SLOT_COLORS.length];
                      const leftPct = ((member.startHour - timelineStart) / totalSpan) * 100;
                      const widthPct = (member.hours / totalSpan) * 100;
                      return (
                        <button
                          key={`sum-${member.talent.id}-${idx}`}
                          type="button"
                          onClick={() => setActivePopoverMember(member)}
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          className={`absolute top-1 bottom-1 ${color.bg} ${color.text} text-[11px] font-bold flex items-center justify-center border-r border-white/30`}
                        >
                          {member.talent.alias.replace('인재 ', '')} ({member.hours}h)
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Popover Detail Card when a Gantt block is clicked */}
        {activePopoverMember && (
          <div className="p-4 rounded-xl bg-[#F7F7FC] border border-[#8B7FFB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-[#1F2038]">
                  {activePopoverMember.talent.alias} ({activePopoverMember.talent.region})
                </span>
                <span className="text-xs text-[#5B49E0] font-semibold">
                  {activePopoverMember.assignedRole}
                </span>
                <SkillLevelBadge
                  level={activePopoverMember.matchedSkillLevel}
                  skillName={task.taskType}
                />
              </div>
              <p className="text-xs text-slate-600 tabular-nums">
                배정 구간: {formatShortDateKR(activePopoverMember.date)} {activePopoverMember.startHour}:00–
                {activePopoverMember.endHour}:00 · 완료 {activePopoverMember.talent.completedCount}건 · 납기 준수율{' '}
                {activePopoverMember.talent.onTimeRate}%
              </p>
              <p className="text-xs text-slate-500">
                고용24 이수 과정: {activePopoverMember.talent.work24CourseName ?? '인증 내역'} (
                {activePopoverMember.talent.work24Hours ?? 0}시간) · 보유 역량:{' '}
                {activePopoverMember.talent.skills.join(' · ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePopoverMember(null)}
              className="self-start sm:self-center p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
              aria-label="상세 정보 닫기"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>

      {/* Recommended Talent Cards (A, B, C or single card for 1h task) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#1F2038]">
            {isOneHourTask
              ? '추천 인력 (1인시 단독 수행 · 가명 처리)'
              : '추천 인력 구성 (가명 처리)'}
          </h3>
          <span className="text-xs text-slate-500">
            성실성·인성을 평가하지 않고 고용24 인증, 역량 레벨, 유사 업무 평가만 표시합니다
          </span>
        </div>

        {task.isPackInspectBundle && activeMembers.length >= 2 && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-950">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">교차 검수 구조 적용 (포장 담당 ≠ 최종 검수 담당)</p>
              <p className="mt-0.5">
                포장 담당(
                {activeMembers
                  .slice(0, activeMembers.length - 1)
                  .map((m) => m.talent.alias)
                  .join('·')}
                )과 별도 인력({activeMembers[activeMembers.length - 1]?.talent.alias})이 최종 검수를 수행하도록
                조합했습니다.
              </p>
            </div>
          </div>
        )}

        <div className={`grid grid-cols-1 ${activeMembers.length === 1 ? 'md:grid-cols-1 max-w-xl' : 'md:grid-cols-3'} gap-5`}>
          {activeMembers.map((member, idx) => (
            <article
              key={`${member.talent.id}-${member.date}-${idx}`}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold text-[#5B49E0]">
                      {member.assignedRole}
                    </span>
                    <h4 className="text-lg font-bold text-[#1F2038] mt-0.5">
                      {member.talent.alias}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        ({member.talent.region})
                      </span>
                    </h4>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#F7F7FC] border border-slate-200 text-xs font-bold text-[#1F2038] tabular-nums whitespace-nowrap">
                    {formatShortDateKR(member.date).split('(')[0]} {member.startHour}:00–{member.endHour}:00 ({member.hours}h)
                  </span>
                </div>

                {/* Skill Level Indicator + WorkMode/VisitRegion (§5-5) */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <SkillLevelBadge level={member.matchedSkillLevel} skillName={task.taskType} />
                  {member.talent.workModes.includes('현장 방문') && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-semibold text-[#1F2038]">
                      현장({member.talent.visitRegions.join('·')})
                    </span>
                  )}
                </div>

                {/* Verification Badges */}
                <div className="space-y-1.5 text-xs text-slate-700 pt-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> 본인 확인
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#5B49E0]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5B49E0]" /> 고용24 교육 이수 인증
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    {member.talent.work24CourseName} · {member.talent.work24Hours}시간 이수
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#F7F7FC] text-xs text-slate-600 space-y-1.5 tabular-nums">
                  <div className="flex justify-between">
                    <span>수행 이력</span>
                    <span className="font-semibold text-[#1F2038]">
                      완료 {member.talent.completedCount}건 · 납기 준수 {member.talent.onTimeRate}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>적용 시급</span>
                    <span className="font-semibold text-[#1F2038]">
                      {formatKRW(member.talent.hourlyRate)} / h
                    </span>
                  </div>
                </div>

                {/* Reputation Preview */}
                <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-bold text-[#5B49E0]">
                      {member.similarTypeAvgRating !== null
                        ? `${task.taskType} 평점 ${member.similarTypeAvgRating.toFixed(1)} (${member.similarTypeCount}건)`
                        : '신규 · 유사 업무 평가 없음'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onInspectReputation(member.talent.id)}
                      className="font-semibold text-[#1F2038] hover:text-[#5B49E0] underline whitespace-nowrap"
                    >
                      평판 자세히 보기
                    </button>
                  </div>
                  {member.relatedTypeExperience && (
                    <p className="text-[11px] font-semibold text-emerald-800">
                      관련 유형 경험: {member.relatedTypeExperience}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    AI 한 줄 요약: "{member.aiSummaryOneLiner}"
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] text-slate-500">예상 보수</p>
                  <p className="text-base font-bold text-[#1F2038] tabular-nums">
                    {formatKRW(member.estimatedPay)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSwapModalSlot({ member, slotIdx: idx })}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>후보 교체</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Comparison Panel: Solo vs Team & Internal vs External Cost */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Solo vs Team (§5-5: 1인시일 때 팀 조합 불필요 & 팀 수행 열 숨김) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#1F2038]">
              {isOneHourTask ? '수행 방식 (1인시 단독 매칭)' : '단독 수행 vs 시간 조합(팀 수행) 비교'}
            </h3>
            {isSmallTask && (
              <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-lg tabular-nums">
                이용료 비중 {feeRatioPct}%
              </span>
            )}
          </div>

          {isOneHourTask ? (
            <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-2 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#5B49E0]">팀 조합 불필요 (1인시 업무)</span>
                <span className="font-bold text-emerald-700">단독 1명 매칭 완료</span>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-200/80">
                <div>
                  <p className="text-slate-500">완료 예정</p>
                  <p className="font-bold text-[#1F2038] mt-0.5">{completionHour}:00</p>
                </div>
                <div>
                  <p className="text-slate-500">인력 보수</p>
                  <p className="font-bold text-[#1F2038] mt-0.5">{formatKRW(totalTalentPay)}</p>
                </div>
                <div>
                  <p className="text-slate-500">이용료 (비중 {feeRatioPct}%)</p>
                  <p className="font-bold text-[#5B49E0] mt-0.5">{formatKRW(platformFee)}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="pb-2.5 font-semibold">구분</th>
                    <th className="pb-2.5 font-semibold">완료 시각</th>
                    <th className="pb-2.5 font-semibold">마감 충족</th>
                    <th className="pb-2.5 font-semibold text-right">예상 총비용</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  <tr>
                    <td className="py-3 font-medium text-slate-700">단독 수행 (1인)</td>
                    <td className="py-3 text-slate-600">
                      {analysis.soloComparison.feasible
                        ? `${formatShortDateKR(analysis.soloComparison.completionDate ?? task.deadlineDate).split('(')[0]} ${analysis.soloComparison.completionHour}:00`
                        : `기간 내 ${analysis.soloComparison.availableHours}h만 가능`}
                    </td>
                    <td className="py-3">
                      {analysis.soloComparison.feasible ? (
                        <span className="text-emerald-700 font-semibold">충족</span>
                      ) : (
                        <span className="text-red-700 font-semibold">마감 불가</span>
                      )}
                    </td>
                    <td className="py-3 text-right font-semibold text-slate-700">
                      {formatKRW(analysis.soloComparison.totalCost)}
                    </td>
                  </tr>
                  <tr className="bg-[#F7F7FC]/70">
                    <td className="py-3 font-bold text-[#5B49E0]">
                      {activeMembers.length === 1
                        ? '단독 수행 (1인 추천)'
                        : `시간 조합 (팀 ${activeMembers.length}구간)`}
                    </td>
                    <td className="py-3 font-bold text-[#1F2038]">
                      {formatShortDateKR(completionDate).split('(')[0]} {completionHour}:00
                    </td>
                    <td className="py-3 font-bold text-emerald-700">
                      {meetsDeadline ? '마감 충족' : '조정 필요'}
                    </td>
                    <td className="py-3 text-right font-bold text-[#1F2038]">
                      {formatKRW(totalCost)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          <p className="text-xs text-slate-600 leading-relaxed">
            · {analysis.soloComparison.note}.{' '}
            {!isOneHourTask && activeMembers.length > 1
              ? `반면 시간 조합은 ${formatDurationSummary} 연결로 마감 내 완결합니다.`
              : ''}
          </p>
        </div>

        {/* Internal Staff vs External Total Cost */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1F2038]">내부 직원 처리 vs 외부 위탁 총비용 비교</h3>
            <span className="text-xs text-slate-500">가안 비교</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 tabular-nums">
              <p className="text-xs font-bold text-slate-700">내부 직원 직접 처리</p>
              <p className="text-xl font-bold text-[#1F2038]">
                {formatKRW(analysis.internalCostComparison.internalTotal)}
              </p>
              <div className="text-[11px] text-slate-600 space-y-1 pt-1 border-t border-slate-200">
                <p>· 추가·대체 인건비: {formatKRW(analysis.internalCostComparison.internalDirectLabor)}</p>
                <p>· 본업(생산·영업) 지연: {formatKRW(analysis.internalCostComparison.internalDelayOpportunityCost)}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F7F7FC] border border-[#5B49E0]/40 space-y-2 tabular-nums">
              <p className="text-xs font-bold text-[#5B49E0]">일조각 외부 위탁</p>
              <p className="text-xl font-bold text-[#5B49E0]">
                {formatKRW(
                  totalCost +
                    analysis.internalCostComparison.externalReviewAndOnboarding +
                    analysis.internalCostComparison.externalReworkBuffer
                )}
              </p>
              <div className="text-[11px] text-slate-600 space-y-1 pt-1 border-t border-slate-200">
                <p>· 외부 보수+이용료: {formatKRW(totalCost)}</p>
                <p>
                  · {isPackOrInspect ? '현장 안내·검수' : '교육·검수'}({formatKRW(analysis.internalCostComparison.externalReviewAndOnboarding)}) + {isPackOrInspect ? '재작업·불량 재검수 비용' : '재작업 예비비'}({formatKRW(analysis.internalCostComparison.externalReworkBuffer)})
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why This Combination + Excluded Candidates */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#1F2038]">추천 로직 설명 ("왜 이 조합인가")</h3>
          <span className="text-xs font-semibold text-[#5B49E0]">
            총점 {baseCombo?.scoreBreakdown.total ?? 0} / 100점
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
          <div className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200">
            <p className="text-xs text-slate-500">1. 역량·레벨 (25점)</p>
            <p className="text-lg font-bold text-[#1F2038] mt-1">
              {baseCombo?.scoreBreakdown.skillMatch ?? 0}점
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200">
            <p className="text-xs text-slate-500">2. 시간 일치율 (35점)</p>
            <p className="text-lg font-bold text-[#5B49E0] mt-1">
              {baseCombo?.scoreBreakdown.timeFit ?? 0}점
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200">
            <p className="text-xs text-slate-500">3. 유사 업무 평판 (15점)</p>
            <p className="text-lg font-bold text-[#5B49E0] mt-1">
              {baseCombo?.scoreBreakdown.similarReputation ?? 0}점
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200">
            <p className="text-xs text-slate-500">4. 수행 이력 (15점)</p>
            <p className="text-lg font-bold text-[#1F2038] mt-1">
              {baseCombo?.scoreBreakdown.history ?? 0}점
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200 col-span-2 sm:col-span-1">
            <p className="text-xs text-slate-500">5. 비용 적합성 (10점)</p>
            <p className="text-lg font-bold text-[#1F2038] mt-1">
              {baseCombo?.scoreBreakdown.cost ?? 0}점
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#1F2038] text-white flex items-center gap-3 text-xs sm:text-sm">
          <Info className="w-4 h-4 text-[#D9F98F] shrink-0" />
          <p>
            <strong>평가 기준 원칙:</strong> AI는 성실성·인성을 평가하지 않고, 교육 이수 인증, 역량 레벨, 수행 기록, 업무 유형별 평가만 비교합니다.
          </p>
        </div>

        {analysis.excludedCandidates.length > 0 && (
          <div className="space-y-2.5 pt-2">
            <h4 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <UserX className="w-4 h-4 text-red-600" />
              <span>필수 조건·레벨 미충족 또는 인증 미완료 제외 후보 ({analysis.excludedCandidates.length}명)</span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {analysis.excludedCandidates.slice(0, 6).map((ex) => (
                <div
                  key={ex.talent.id}
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="font-bold text-[#1F2038] shrink-0">{ex.talent.alias}</span>
                  <span className="text-slate-600 text-right">{ex.reason}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Bottom Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-slate-600">
          ※ 추천 조합 선택 후에도 <strong>최종 확정은 기업 담당자와 참여 인재 당사자의 승인(전자서명)</strong>이 있어야 완료됩니다.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (activeMembers[0]) {
                setSwapModalSlot({ member: activeMembers[0], slotIdx: 0 });
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#1F2038] hover:bg-slate-50 whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>후보 교체</span>
          </button>
          <button
            type="button"
            onClick={onGoToEdit}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#1F2038] hover:bg-slate-50 whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>조건 수정</span>
          </button>
          <button
            type="button"
            disabled={!isFulfilled}
            onClick={onGoToContract}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] disabled:bg-slate-300 text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <span>근로조건 확인으로 이동</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Candidate Swap Modal */}
      {swapModalSlot && (
        <div className="fixed inset-0 z-50 bg-[#1F2038]/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 border border-slate-200">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold text-[#1F2038]">
                  구간 후보 교체 ({formatShortDateKR(swapModalSlot.member.date)} {swapModalSlot.member.startHour}:00–
                  {swapModalSlot.member.endHour}:00)
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  현재 배정: {swapModalSlot.member.talent.alias} · 역량·최소 레벨·시간대 조건을 충족하는 대체 후보입니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwapModalSlot(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#1F2038]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {swapCandidates.length === 0 ? (
              <p className="text-sm text-slate-600 py-4">
                해당 일자·시간대에 겹치는 추가 대기 인력이 없습니다. 마감 일자나 최소 요구 레벨을 조정해 주세요.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {swapCandidates.map((cand) => (
                  <div
                    key={cand.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 hover:border-[#5B49E0]"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[#1F2038]">
                          {cand.alias} ({cand.region})
                        </p>
                        <SkillLevelBadge
                          level={getTalentSkillLevelForTask(cand, task)}
                          compact
                        />
                      </div>
                      <p className="text-xs text-slate-600 tabular-nums">
                        완료 {cand.completedCount}건 · 납기 {cand.onTimeRate}% · 시급 {formatKRW(cand.hourlyRate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onReplaceMember(`${baseCombo.id}-${swapModalSlot.slotIdx}`, cand);
                        setSwapModalSlot(null);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#5B49E0] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      이 후보로 교체
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSwapModalSlot(null)}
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
