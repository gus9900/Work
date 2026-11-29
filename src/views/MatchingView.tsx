import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  RefreshCw,
  SlidersHorizontal,
  ArrowRight,
  UserX,
  Info,
  X,
} from 'lucide-react';
import {
  AssignedMember,
  MatchingAnalysis,
  Talent,
  TalentReview,
  TaskRequest,
} from '../types/iljogak';
import { TALENTS, DEFAULT_DEMO_TASK, IMPOSSIBLE_DEADLINE_TASK } from '../data/mockData';
import { runRuleBasedMatching } from '../utils/matchingEngine';
import { formatKRW } from '../components/CommonUI';

interface MatchingViewProps {
  task: TaskRequest;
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
  { bg: 'bg-[#5B49E0]', text: 'text-white', border: 'border-[#5B49E0]', chip: 'bg-[#5B49E0]/10 text-[#5B49E0]' },
  { bg: 'bg-[#8B7FFB]', text: 'text-white', border: 'border-[#8B7FFB]', chip: 'bg-[#8B7FFB]/15 text-[#4B3AD0]' },
  { bg: 'bg-[#1F2038]', text: 'text-[#D9F98F]', border: 'border-[#1F2038]', chip: 'bg-[#1F2038]/10 text-[#1F2038]' },
];

export const MatchingView: React.FC<MatchingViewProps> = ({
  task,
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
  const [swapModalSlot, setSwapModalSlot] = useState<AssignedMember | null>(null);

  const analysis: MatchingAnalysis = useMemo(
    () => runRuleBasedMatching(task, TALENTS, reviews),
    [task, reviews]
  );
  const baseCombo = analysis.combinations[selectedComboIndex] ?? analysis.combinations[0];

  // Apply any manual candidate swaps cleanly
  const activeMembers: AssignedMember[] = useMemo(() => {
    if (!baseCombo) return [];
    return baseCombo.members.map((m, idx) => {
      const slotKey = `${baseCombo.id}-${idx}`;
      const rep = manualReplacements[slotKey];
      if (!rep) return m;
      return {
        ...m,
        talent: rep,
        estimatedPay: m.hours * rep.hourlyRate,
      };
    });
  }, [baseCombo, manualReplacements]);

  const totalAssignedHours = activeMembers.reduce((sum, m) => sum + m.hours, 0);
  const totalTalentPay = activeMembers.reduce((sum, m) => sum + m.estimatedPay, 0);
  const platformFee = baseCombo?.platformFee ?? (task.pricingPlan === 'per_case' ? 25000 : 18000);
  const totalCost = totalTalentPay + platformFee;
  const completionHour =
    activeMembers.length > 0 ? Math.max(...activeMembers.map((m) => m.endHour)) : 9;
  const isFulfilled = totalAssignedHours >= task.requiredHours;
  const meetsDeadline = isFulfilled && completionHour <= task.deadlineHour;

  // Timeline axis: 09:00 to max(19, deadlineHour + 1)
  const timelineStart = 9;
  const timelineEnd = Math.max(19, task.deadlineHour + 1);
  const totalSpan = timelineEnd - timelineStart;

  const swapCandidates = useMemo(() => {
    if (!swapModalSlot) return [];
    const currentIds = activeMembers.map((m) => m.talent.id);
    return TALENTS.filter((t) => {
      if (currentIds.includes(t.id)) return false;
      if (!t.work24Certified) return false;
      const skillHit = task.requiredSkills.some((s) => t.skills.includes(s));
      const windowOverlap = t.availableWindows.some(
        (w) => w.start < swapModalSlot.endHour && w.end > swapModalSlot.startHour
      );
      return skillHit && windowOverlap;
    });
  }, [swapModalSlot, activeMembers, task.requiredSkills]);

  const formatDurationSummary = activeMembers.map((m) => `${m.hours}h`).join(' + ');

  return (
    <div className="space-y-6">
      {/* Top Scenario Switcher & Title */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5B49E0]">
            <span>규칙 기반 시간 조합 매칭 결과</span>
            <span aria-hidden="true">·</span>
            <span>{task.category}</span>
          </div>
          <h2 className="text-xl font-bold text-[#1F2038] mt-1">{task.title}</h2>
          <p className="text-xs text-slate-500 mt-1">
            필요 역량: {task.requiredSkills.join(' · ')} · 희망 마감: 당일 {task.deadlineHour}:00
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeTask({ ...DEFAULT_DEMO_TASK })}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
              task.deadlineHour >= 17
                ? 'bg-[#1F2038] text-white border-[#1F2038]'
                : 'bg-[#F7F7FC] text-[#1F2038] border-slate-200 hover:bg-slate-200'
            }`}
          >
            기본 시나리오 (8인시 · 18시 마감)
          </button>
          <button
            type="button"
            onClick={() => onChangeTask({ ...IMPOSSIBLE_DEADLINE_TASK })}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
              task.deadlineHour <= 13
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-[#F7F7FC] text-[#1F2038] border-slate-200 hover:bg-slate-200'
            }`}
          >
            마감 불가 시나리오 (13시 마감)
          </button>
        </div>
      </div>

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
              당일 {task.deadlineHour}:00 마감 기준으로는 가용 인력의 시간 합이 부족해 납기 충족이 어렵습니다.
              {analysis.suggestedDeadlineHour
                ? ` 마감을 ${analysis.suggestedDeadlineHour}:00로 조정하면 8/8시간 매칭이 가능합니다.`
                : ' 내부 전담 인력 배정 또는 일정 연장을 권장합니다.'}
            </p>
          </div>
          {analysis.suggestedDeadlineHour && (
            <button
              type="button"
              onClick={() =>
                onChangeTask({
                  ...DEFAULT_DEMO_TASK,
                  deadlineHour: analysis.suggestedDeadlineHour!,
                })
              }
              className="px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              마감 {analysis.suggestedDeadlineHour}:00로 조정 적용
            </button>
          )}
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
              시간 조합: {formatDurationSummary || '0h'} → 하나의 통합 결과물
            </p>
          </div>

          <div className="md:col-span-4 md:border-l md:border-slate-100 md:pl-6 space-y-1">
            <span className="text-xs font-semibold text-slate-500">
              예상 총비용 (인력 보수 + 이용료)
            </span>
            <p className="text-2xl font-bold text-[#1F2038] tabular-nums">{formatKRW(totalCost)}</p>
            <p className="text-xs text-slate-500 tabular-nums">
              보수 합계 {formatKRW(totalTalentPay)} + 이용료 {formatKRW(platformFee)}
            </p>
          </div>

          <div className="md:col-span-3 md:border-l md:border-slate-100 md:pl-6 space-y-1">
            <span className="text-xs font-semibold text-slate-500">마감 충족 여부</span>
            <div className="flex items-center gap-1.5 pt-0.5">
              {meetsDeadline ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="text-base font-bold text-emerald-700 tabular-nums">
                    충족 ({completionHour}:00 완료)
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                  <span className="text-base font-bold text-red-700">마감 초과·미충족</span>
                </>
              )}
            </div>
            <p className="text-xs text-slate-500 tabular-nums">기준 마감 {task.deadlineHour}:00</p>
          </div>
        </div>

        {/* Top 3 Combination Selector Tabs */}
        {analysis.combinations.length > 1 && (
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-slate-600">
              규칙 기반 상위 조합 3개 비교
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

      {/* Gantt Timeline Visualization (Interactive Click Popover) */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#1F2038]">업무 시간 조합 타임라인</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              인력 A·B·C 구간이 겹침과 공백 없이 연결되는지 확인하세요. 색 블록을 클릭하면 가능 시간과 이력을 볼 수 있습니다.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#5B49E0] whitespace-nowrap">
            블록 클릭 시 상세 정보 표시
          </span>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="min-w-[680px] space-y-3">
            {/* Hour header */}
            <div className="grid grid-cols-12 items-center">
              <div className="col-span-3 text-xs font-semibold text-slate-500">참여 인재 / 역할</div>
              <div className="col-span-9 relative h-6 flex">
                {Array.from({ length: totalSpan + 1 }).map((_, idx) => {
                  const hour = timelineStart + idx;
                  return (
                    <div
                      key={hour}
                      className="flex-1 text-[11px] font-medium text-slate-400 tabular-nums relative"
                    >
                      <span className="-translate-x-1/2 inline-block">{hour}:00</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Gantt rows */}
            <div className="relative space-y-2.5">
              {activeMembers.map((member, idx) => {
                const color = SLOT_COLORS[idx % SLOT_COLORS.length];
                const leftPct = ((member.startHour - timelineStart) / totalSpan) * 100;
                const widthPct = (member.hours / totalSpan) * 100;

                return (
                  <div key={member.talent.id} className="grid grid-cols-12 items-center">
                    <div className="col-span-3 pr-3">
                      <p className="text-sm font-bold text-[#1F2038]">{member.talent.alias}</p>
                      <p className="text-xs text-slate-500">{member.assignedRole}</p>
                    </div>
                    <div className="col-span-9 relative h-11 bg-[#F7F7FC] rounded-xl border border-slate-200/80">
                      {/* Deadline vertical marker */}
                      <div
                        className="absolute top-0 bottom-0 border-r-2 border-dashed border-red-400 z-10 pointer-events-none"
                        style={{
                          left: `${((task.deadlineHour - timelineStart) / totalSpan) * 100}%`,
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setActivePopoverMember(member)}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={`absolute top-1.5 bottom-1.5 rounded-lg ${color.bg} ${color.text} px-2.5 flex items-center justify-between text-xs font-semibold shadow-xs hover:opacity-95 transition-opacity tabular-nums overflow-hidden`}
                      >
                        <span className="truncate">
                          {member.startHour}:00–{member.endHour}:00
                        </span>
                        <span className="ml-1 shrink-0">{member.hours}h</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Integrated timeline bar */}
              <div className="grid grid-cols-12 items-center pt-2 border-t border-slate-100">
                <div className="col-span-3 pr-3">
                  <p className="text-xs font-bold text-[#5B49E0]">연속 조합 결과</p>
                  <p className="text-[11px] text-slate-500">겹침·공백 없음 확인</p>
                </div>
                <div className="col-span-9 relative h-9 bg-slate-100 rounded-xl overflow-hidden">
                  {activeMembers.map((member, idx) => {
                    const color = SLOT_COLORS[idx % SLOT_COLORS.length];
                    const leftPct = ((member.startHour - timelineStart) / totalSpan) * 100;
                    const widthPct = (member.hours / totalSpan) * 100;
                    return (
                      <button
                        key={`sum-${member.talent.id}`}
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
            </div>
          </div>
        </div>

        {/* Popover Detail Card when a Gantt block is clicked */}
        {activePopoverMember && (
          <div className="p-4 rounded-xl bg-[#F7F7FC] border border-[#8B7FFB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#1F2038]">
                  {activePopoverMember.talent.alias} ({activePopoverMember.talent.region})
                </span>
                <span className="text-xs text-[#5B49E0] font-semibold">
                  {activePopoverMember.assignedRole}
                </span>
              </div>
              <p className="text-xs text-slate-600 tabular-nums">
                전체 가능 시간:{' '}
                {activePopoverMember.talent.availableWindows
                  .map((w) => `${w.start}:00–${w.end}:00`)
                  .join(', ')}{' '}
                · 완료 {activePopoverMember.talent.completedCount}건 · 납기 준수율{' '}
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

      {/* Recommended Talent Cards (A, B, C) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-[#1F2038]">추천 인력 구성 (가명 처리)</h3>
          <span className="text-xs text-slate-500">
            인성을 평가하지 않고 검증 배지와 수행 이력만 표시합니다
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {activeMembers.map((member, idx) => (
            <article
              key={member.talent.id}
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
                    {member.startHour}:00–{member.endHour}:00 ({member.hours}h)
                  </span>
                </div>

                {/* Verification Indicators */}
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
                  onClick={() => setSwapModalSlot({ ...member, assignedRole: `${idx}` })}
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
        {/* Solo vs Team */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <h3 className="text-base font-bold text-[#1F2038]">단독 수행 vs 시간 조합(팀 수행) 비교</h3>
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
                      ? `${analysis.soloComparison.completionHour}:00`
                      : `당일 ${analysis.soloComparison.availableHours}h만 가능`}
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
                  <td className="py-3 font-bold text-[#5B49E0]">시간 조합 (팀 {activeMembers.length}인)</td>
                  <td className="py-3 font-bold text-[#1F2038]">{completionHour}:00</td>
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
          <p className="text-xs text-slate-600 leading-relaxed">
            · {analysis.soloComparison.note}. 반면 시간 조합은 {formatDurationSummary} 분할 연결로 당일 마감 내 완결합니다.
          </p>
        </div>

        {/* Internal Staff vs External Total Cost */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1F2038]">내부 직원 처리 vs 외부 시간 조합 총비용 비교</h3>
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
              <p className="text-xs font-bold text-[#5B49E0]">일조각 외부 시간 조합</p>
              <p className="text-xl font-bold text-[#5B49E0]">
                {formatKRW(totalCost + analysis.internalCostComparison.externalReviewAndOnboarding + analysis.internalCostComparison.externalReworkBuffer)}
              </p>
              <div className="text-[11px] text-slate-600 space-y-1 pt-1 border-t border-slate-200">
                <p>· 외부 보수+이용료: {formatKRW(totalCost)}</p>
                <p>
                  · 교육·검수({formatKRW(analysis.internalCostComparison.externalReviewAndOnboarding)}) + 재작업({formatKRW(analysis.internalCostComparison.externalReworkBuffer)})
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

        {/* Ranking Criteria Progress (35+25+15+15+10) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
          <div className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200">
            <p className="text-xs text-slate-500">1. 역량·고용24 (25점)</p>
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
            <strong>평가 기준 원칙:</strong> AI는 성실성·인성을 평가하지 않고, 교육 이수 인증, 수행 기록, 업무 유형별 평가만 비교합니다.
          </p>
        </div>

        {/* Excluded Candidates */}
        {analysis.excludedCandidates.length > 0 && (
          <div className="space-y-2.5 pt-2">
            <h4 className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <UserX className="w-4 h-4 text-red-600" />
              <span>필수 조건 미충족 또는 인증 미완료 제외 후보 ({analysis.excludedCandidates.length}명)</span>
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
          ※ 추천 조합 선택 후에도 <strong>최종 확정은 기업 담당자와 참여 인재 당사자의 승인</strong>이 있어야 완료됩니다.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (activeMembers[0]) {
                setSwapModalSlot({ ...activeMembers[0], assignedRole: '0' });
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
                  구간 후보 교체 ({swapModalSlot.startHour}:00–{swapModalSlot.endHour}:00)
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  현재 배정: {swapModalSlot.talent.alias} · 역량 및 시간대 조건을 충족하는 대체 후보입니다.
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
                해당 시간대에 겹치지 않는 추가 대기 인력이 없습니다. 마감 시각이나 필수 역량을 조정해 주세요.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {swapCandidates.map((cand) => (
                  <div
                    key={cand.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 hover:border-[#5B49E0]"
                  >
                    <div className="space-y-0.5">
                      <p className="text-sm font-bold text-[#1F2038]">
                        {cand.alias} ({cand.region})
                      </p>
                      <p className="text-xs text-slate-600 tabular-nums">
                        가능: {cand.availableWindows.map((w) => `${w.start}:00–${w.end}:00`).join(', ')} · 완료{' '}
                        {cand.completedCount}건 · 시급 {formatKRW(cand.hourlyRate)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const slotIdx = Number(swapModalSlot.assignedRole) || 0;
                        onReplaceMember(`${baseCombo.id}-${slotIdx}`, cand);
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
