import {
  AssignedMember,
  ExcludedCandidate,
  MatchingAnalysis,
  MatchingCombination,
  Talent,
  TalentReview,
  TaskRequest,
} from '../types/iljogak';
import { summarizeTalentReputation } from './reviewFilter';

const WORK_START_HOUR = 9;

interface EffectiveSlot {
  talent: Talent;
  start: number;
  end: number;
  hours: number;
  skillMatchRatio: number;
  similarReputationScore: number; // max 15
  similarAvg: number | null;
  similarCount: number;
  aiSummaryOneLiner: string;
}

function getSkillMatchRatio(talentSkills: string[], requiredSkills: string[]): number {
  if (requiredSkills.length === 0) return 1;
  const matched = requiredSkills.filter((s) => talentSkills.includes(s)).length;
  return matched / requiredSkills.length;
}

function computeSimilarReputationMeta(
  talent: Talent,
  reviews: TalentReview[],
  taskType: string
) {
  const talentReviews = reviews.filter((r) => r.talentId === talent.id);
  const summary = summarizeTalentReputation(talentReviews, taskType);

  // 신규 인재(평가 0건)는 불이익을 받지 않도록 중립 점수(11/15) 적용
  if (summary.publicReviews.length === 0) {
    return {
      score: 11,
      similarAvg: null,
      similarCount: 0,
      oneLiner: '신규 · 평가 없음 (고용24 인증 완료 · 중립 점수 적용)',
    };
  }

  const proText = summary.prosChips[0]?.label ?? '기본 수행 양호';
  const conText = summary.consChips[0]?.label;
  const oneLiner = conText
    ? `${proText} 평가 우수, ${conText} 의견 있음`
    : `${proText} 등 유사 업무 수행 평가 양호`;

  if (summary.similarCount === 0 || summary.similarAvg === null) {
    // 타 업무 유형 평가는 있으나 해당 유형 평가는 없음 -> 중립 11점
    return {
      score: 11,
      similarAvg: null,
      similarCount: 0,
      oneLiner: `${taskType} 평가 없음 (타 유형 참고 가능 · 중립 점수)`,
    };
  }

  // 표본이 3건 미만이면 중립 기준(3.8)과 혼합해 가중치를 낮춤
  if (summary.similarCount < 3) {
    const blended = summary.similarAvg * 0.4 + 3.8 * 0.6;
    return {
      score: Math.round((blended / 5) * 15),
      similarAvg: summary.similarAvg,
      similarCount: summary.similarCount,
      oneLiner: `${oneLiner} (표본 ${summary.similarCount}건 · 참고용)`,
    };
  }

  return {
    score: Math.min(15, Math.round((summary.similarAvg / 5) * 15)),
    similarAvg: summary.similarAvg,
    similarCount: summary.similarCount,
    oneLiner,
  };
}

function assignRolesForMembers(members: AssignedMember[], task: TaskRequest): AssignedMember[] {
  const roleFlow =
    task.category === '홍보'
      ? ['자료·소스 정리', '콘텐츠 제작', '검수·통합']
      : task.category === '온라인 판매'
        ? ['상품 정보 수집', '상세 시트 편집', '검수·통합']
        : ['자료 수집', '자료 편집', '검수·통합'];

  return members.map((m, idx) => {
    let role = roleFlow[Math.min(idx, roleFlow.length - 1)];
    if (members.length === 1) role = '단독 전체 수행';
    else if (members.length === 2) role = idx === 0 ? roleFlow[0] : roleFlow[2];
    return { ...m, assignedRole: role };
  });
}

function buildCombination(
  id: string,
  label: string,
  slots: EffectiveSlot[],
  task: TaskRequest
): MatchingCombination {
  const totalAssignedHours = slots.reduce((acc, s) => acc + s.hours, 0);
  const completionHour = slots.length > 0 ? Math.max(...slots.map((s) => s.end)) : WORK_START_HOUR;
  const isFulfilled = totalAssignedHours >= task.requiredHours;
  const meetsDeadline = completionHour <= task.deadlineHour && isFulfilled;

  // 점수 = 시간 일치율 35 + 역량 25 + 유사 업무 평판 15 + 수행 이력 15 + 비용 10
  const timeCoverageRatio = Math.min(1, totalAssignedHours / Math.max(1, task.requiredHours));
  const gapPenalty = slots.reduce((pen, s, i) => {
    if (i === 0) return pen;
    const gap = Math.max(0, s.start - slots[i - 1].end);
    return pen + gap * 3;
  }, 0);
  const timeFit = Math.max(0, Math.round(timeCoverageRatio * 35 - gapPenalty));

  const avgSkillRatio =
    slots.length > 0
      ? slots.reduce((acc, s) => acc + s.skillMatchRatio, 0) / slots.length
      : 0;
  const skillMatch = Math.round(avgSkillRatio * 25);

  const similarReputation =
    slots.length > 0
      ? Math.round(slots.reduce((acc, s) => acc + s.similarReputationScore, 0) / slots.length)
      : 0;

  const avgOnTime =
    slots.length > 0
      ? slots.reduce((acc, s) => acc + (s.talent.isNewNoReviews ? 85 : s.talent.onTimeRate), 0) /
        slots.length
      : 0;
  const history = Math.min(15, Math.round((avgOnTime / 100) * 15));

  const totalTalentPay = slots.reduce((acc, s) => acc + s.hours * s.talent.hourlyRate, 0);
  const platformFee = task.pricingPlan === 'per_case' ? 25000 : 18000;
  const totalEstimatedCost = totalTalentPay + platformFee;
  const budgetRatio = task.budgetCap > 0 ? totalTalentPay / task.budgetCap : 1;
  const cost = budgetRatio <= 1 ? Math.round((1 - Math.max(0, budgetRatio - 0.6)) * 10) : 4;

  const rawMembers: AssignedMember[] = slots.map((s) => ({
    talent: s.talent,
    assignedRole: s.talent.roleSpecialty,
    startHour: s.start,
    endHour: s.end,
    hours: s.hours,
    estimatedPay: s.hours * s.talent.hourlyRate,
    similarTypeAvgRating: s.similarAvg,
    similarTypeCount: s.similarCount,
    aiSummaryOneLiner: s.aiSummaryOneLiner,
  }));

  const members = assignRolesForMembers(rawMembers, task);

  return {
    id,
    label,
    members,
    totalAssignedHours,
    requiredHours: task.requiredHours,
    isFulfilled,
    meetsDeadline,
    completionHour,
    totalTalentPay,
    platformFee,
    totalEstimatedCost,
    scoreBreakdown: {
      timeFit,
      skillMatch,
      similarReputation,
      history,
      cost: Math.min(10, Math.max(4, cost)),
      total: Math.min(
        100,
        timeFit + skillMatch + similarReputation + history + Math.min(10, Math.max(4, cost))
      ),
    },
  };
}

export function runRuleBasedMatching(
  task: TaskRequest,
  talents: Talent[],
  reviews: TalentReview[] = []
): MatchingAnalysis {
  const excluded: ExcludedCandidate[] = [];
  const eligible: EffectiveSlot[] = [];

  for (const talent of talents) {
    const skillRatio = getSkillMatchRatio(talent.skills, task.requiredSkills);
    if (!talent.work24Certified) {
      excluded.push({
        talent,
        reason: '인증 미완료 (고용24 교육 이수 인증 내역 없음 · 추천 제외)',
      });
      continue;
    }

    if (skillRatio < 0.5) {
      const missing = task.requiredSkills.filter((s) => !talent.skills.includes(s));
      excluded.push({
        talent,
        reason: `필수 역량 미충족 (${missing.join('·')} 역량 없음)`,
      });
      continue;
    }

    let bestWindow: { start: number; end: number; hours: number } | null = null;
    for (const w of talent.availableWindows) {
      const s = Math.max(WORK_START_HOUR, w.start);
      const e = Math.min(task.deadlineHour, w.end);
      if (e > s) {
        if (!bestWindow || e - s > bestWindow.hours) {
          bestWindow = { start: s, end: e, hours: e - s };
        }
      }
    }

    if (!bestWindow) {
      const winText = talent.availableWindows.map((w) => `${w.start}:00–${w.end}:00`).join(', ');
      excluded.push({
        talent,
        reason: `마감(${task.deadlineHour}:00) 내 가용 시간 불일치 (가능 시간: ${winText})`,
      });
      continue;
    }

    const repMeta = computeSimilarReputationMeta(talent, reviews, task.taskType);

    eligible.push({
      talent,
      start: bestWindow.start,
      end: bestWindow.end,
      hours: bestWindow.hours,
      skillMatchRatio: skillRatio,
      similarReputationScore: repMeta.score,
      similarAvg: repMeta.similarAvg,
      similarCount: repMeta.similarCount,
      aiSummaryOneLiner: repMeta.oneLiner,
    });
  }

  const sortedByTime = [...eligible].sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    return (
      b.skillMatchRatio - a.skillMatchRatio ||
      b.similarReputationScore - a.similarReputationScore ||
      b.talent.onTimeRate - a.talent.onTimeRate
    );
  });

  const foundChains: EffectiveSlot[][] = [];

  function dfs(index: number, currentEnd: number, accHours: number, path: EffectiveSlot[]) {
    if (accHours >= task.requiredHours) {
      foundChains.push(path);
      return;
    }
    if (foundChains.length >= 24) return;

    for (let i = index; i < sortedByTime.length; i++) {
      const cand = sortedByTime[i];
      if (cand.start < currentEnd) continue;
      const remaining = task.requiredHours - accHours;
      const usedHours = Math.min(cand.hours, remaining);
      const adjustedSlot: EffectiveSlot = {
        ...cand,
        end: cand.start + usedHours,
        hours: usedHours,
      };
      dfs(i + 1, adjustedSlot.end, accHours + usedHours, [...path, adjustedSlot]);
    }
  }

  dfs(0, WORK_START_HOUR, 0, []);

  let combinations: MatchingCombination[] = [];

  if (foundChains.length > 0) {
    const built = foundChains.map((chain, idx) =>
      buildCombination(`combo-${idx}`, `추천 조합 ${idx + 1}`, chain, task)
    );
    built.sort((a, b) => {
      if (b.scoreBreakdown.total !== a.scoreBreakdown.total) {
        return b.scoreBreakdown.total - a.scoreBreakdown.total;
      }
      return a.members.length - b.members.length;
    });

    const seen = new Set<string>();
    for (const c of built) {
      const key = c.members.map((m) => `${m.talent.id}:${m.startHour}-${m.endHour}`).join('|');
      if (!seen.has(key)) {
        seen.add(key);
        combinations.push({
          ...c,
          label:
            combinations.length === 0
              ? '추천 조합 1 (최적)'
              : `추천 조합 ${combinations.length + 1}`,
        });
      }
      if (combinations.length === 3) break;
    }
  } else {
    const partial: EffectiveSlot[] = [];
    let cursor = WORK_START_HOUR;
    let total = 0;
    for (const cand of sortedByTime) {
      if (cand.start >= cursor && total < task.requiredHours) {
        const take = Math.min(cand.hours, task.requiredHours - total);
        partial.push({
          ...cand,
          end: cand.start + take,
          hours: take,
        });
        cursor = cand.start + take;
        total += take;
      }
    }
    combinations = [buildCombination('combo-partial', '가용 시간 최대 조합 (시간 부족)', partial, task)];
  }

  const maxAvailableHours = combinations[0]?.totalAssignedHours ?? 0;

  let suggestedDeadlineHour: number | null = null;
  if (!combinations[0]?.isFulfilled) {
    for (let h = task.deadlineHour + 1; h <= 21; h++) {
      const testEligible = talents
        .filter((t) => t.work24Certified && getSkillMatchRatio(t.skills, task.requiredSkills) >= 0.5)
        .flatMap((t) =>
          t.availableWindows.map((w) => ({
            s: Math.max(WORK_START_HOUR, w.start),
            e: Math.min(h, w.end),
          }))
        )
        .filter((x) => x.e > x.s)
        .sort((a, b) => a.s - b.s);

      let cur = WORK_START_HOUR;
      let sum = 0;
      for (const seg of testEligible) {
        if (seg.s >= cur) {
          sum += seg.e - seg.s;
          cur = seg.e;
        }
      }
      if (sum >= task.requiredHours) {
        suggestedDeadlineHour = h;
        break;
      }
    }
  }

  const bestSolo = [...eligible].sort((a, b) => b.hours - a.hours)[0];
  const soloAvailableHours = bestSolo ? bestSolo.hours : 0;
  const soloFeasible = soloAvailableHours >= task.requiredHours;
  const soloComparison = {
    feasible: soloFeasible,
    availableHours: soloAvailableHours,
    completionHour: soloFeasible && bestSolo ? bestSolo.start + task.requiredHours : null,
    totalCost:
      (bestSolo ? bestSolo.talent.hourlyRate * task.requiredHours : 19000 * task.requiredHours) +
      (task.pricingPlan === 'per_case' ? 25000 : 18000),
    note: soloFeasible
      ? `${bestSolo.talent.alias} 단독 처리 가능`
      : bestSolo
        ? `최대 가용 인력(${bestSolo.talent.alias})도 당일 ${soloAvailableHours}시간만 가능해 ${task.requiredHours}인시 마감 불가`
        : '조건 충족 단독 인력 없음',
  };

  const topCombo = combinations[0];
  const extPay = topCombo ? topCombo.totalTalentPay : task.requiredHours * 18800;
  const extFee = task.pricingPlan === 'per_case' ? 25000 : 18000;
  const extReview = 25000;
  const extRework = 15000;

  const internalDirect = task.requiredHours * 24000;
  const internalDelay = 95000;

  return {
    combinations,
    excludedCandidates: excluded,
    maxAvailableHoursBeforeDeadline: maxAvailableHours,
    suggestedDeadlineHour,
    soloComparison,
    internalCostComparison: {
      internalDirectLabor: internalDirect,
      internalDelayOpportunityCost: internalDelay,
      internalTotal: internalDirect + internalDelay,
      externalTalentPay: extPay,
      externalPlatformFee: extFee,
      externalReviewAndOnboarding: extReview,
      externalReworkBuffer: extRework,
      externalTotal: extPay + extFee + extReview + extRework,
    },
  };
}

export function findReplacementCandidates(
  absentTalentId: string,
  startHour: number,
  endHour: number,
  task: TaskRequest,
  talents: Talent[],
  alreadyAssignedIds: string[]
): Talent[] {
  return talents.filter((t) => {
    if (t.id === absentTalentId || alreadyAssignedIds.includes(t.id)) return false;
    if (!t.work24Certified) return false;
    const skillRatio = getSkillMatchRatio(t.skills, task.requiredSkills);
    if (skillRatio < 0.5) return false;
    return t.availableWindows.some((w) => w.end > startHour && w.start < endHour);
  });
}
