import {
  AssignedMember,
  ExcludedCandidate,
  MatchingAnalysis,
  MatchingCombination,
  SkillLevelNum,
  Talent,
  TalentReview,
  TaskRequest,
} from '../types/iljogak';
import { addDaysISO, BASE_TODAY_DATE } from '../data/mockData';
import { summarizeTalentReputation } from './reviewFilter';

interface EffectiveSlot {
  talent: Talent;
  date: string;
  start: number;
  end: number;
  hours: number;
  skillMatchRatio: number;
  matchedSkillLevel: SkillLevelNum;
  similarReputationScore: number;
  similarAvg: number | null;
  similarCount: number;
  aiSummaryOneLiner: string;
  relatedTypeExperience?: string;
}

export function getTalentSkillLevelForTask(talent: Talent, task: TaskRequest): SkillLevelNum {
  const byType = talent.skillDetails.find((s) => s.skill === task.taskType);
  if (byType) return byType.level;

  // 포장·검수 묶음 또는 계열 보조 매칭: 관련 유형(포장 <-> 제품 검수) 참고
  if (task.taskType === '포장' || task.taskType === '제품 검수') {
    const relatedSkill = task.taskType === '포장' ? '제품 검수' : '포장';
    const byRelated = talent.skillDetails.find((s) => s.skill === relatedSkill);
    if (byRelated) return Math.max(1, byRelated.level - 1) as SkillLevelNum;
  }

  const byReq = talent.skillDetails
    .filter((s) => task.requiredSkills.includes(s.skill))
    .sort((a, b) => b.level - a.level)[0];
  if (byReq) return byReq.level;
  return talent.isNewNoReviews ? 1 : 2;
}

export function getTalentHoursForDate(talent: Talent, dateStr: string): number[] {
  if (talent.dateExceptions && talent.dateExceptions[dateStr] !== undefined) {
    return talent.dateExceptions[dateStr];
  }
  const dt = new Date(`${dateStr}T00:00:00Z`);
  const day = dt.getUTCDay();
  return talent.availableHoursByDayOfWeek[day] ?? [];
}

function getSkillMatchRatio(talentSkills: string[], requiredSkills: string[]): number {
  if (requiredSkills.length === 0) return 1;
  const matched = requiredSkills.filter((s) => talentSkills.includes(s)).length;
  return matched / requiredSkills.length;
}

function enumerateTaskDates(
  startDate: string,
  endDate: string,
  includeWeekends: boolean
): string[] {
  const dates: string[] = [];
  for (let i = 0; i <= 30; i++) {
    const d = addDaysISO(startDate, i);
    if (d > endDate) break;
    const dt = new Date(`${d}T00:00:00Z`);
    const day = dt.getUTCDay();
    if (!includeWeekends && (day === 0 || day === 6)) continue;
    dates.push(d);
  }
  if (dates.length === 0) dates.push(startDate);
  return dates;
}

export function isHourInWorkWindow(
  hour: number,
  workStartHour: number,
  workEndHour: number
): boolean {
  if (workStartHour === 0 && workEndHour === 24) return hour >= 0 && hour < 24;
  if (workStartHour < workEndHour) {
    return hour >= workStartHour && hour < workEndHour;
  }
  if (workStartHour > workEndHour) {
    return hour >= workStartHour || hour < workEndHour;
  }
  return false;
}

export function includesNightHours(workStartHour: number, workEndHour: number): boolean {
  const nightHours = [22, 23, 0, 1, 2, 3, 4, 5];
  return nightHours.some((h) => isHourInWorkWindow(h, workStartHour, workEndHour));
}

function extractContiguousSegments(
  hours: number[],
  workStartHour: number,
  workEndHour: number,
  deadlineMaxEnd: number | null
): { start: number; end: number; hours: number }[] {
  const filtered = [...new Set(hours)]
    .filter(
      (h) =>
        isHourInWorkWindow(h, workStartHour, workEndHour) &&
        (deadlineMaxEnd === null || h + 1 <= deadlineMaxEnd)
    )
    .sort((a, b) => a - b);
  if (filtered.length === 0) return [];
  const segs: { start: number; end: number; hours: number }[] = [];
  let s = filtered[0];
  let prev = filtered[0];
  for (let i = 1; i < filtered.length; i++) {
    if (filtered[i] === prev + 1) {
      prev = filtered[i];
    } else {
      segs.push({ start: s, end: prev + 1, hours: prev + 1 - s });
      s = filtered[i];
      prev = filtered[i];
    }
  }
  segs.push({ start: s, end: prev + 1, hours: prev + 1 - s });
  return segs;
}

function computeSimilarReputationMeta(
  talent: Talent,
  reviews: TalentReview[],
  taskType: string
) {
  const talentReviews = reviews.filter((r) => r.talentId === talent.id);
  const summary = summarizeTalentReputation(talentReviews, taskType);

  let relatedTypeExperience: string | undefined;
  if (summary.relatedType && summary.relatedCount > 0 && summary.relatedAvg !== null) {
    const relDetail = talent.skillDetails.find((s) => s.skill === summary.relatedType);
    const lvlPart = relDetail ? ` Lv.${relDetail.level}` : '';
    relatedTypeExperience = `포장·검수 계열 · ${summary.relatedType}${lvlPart} ${summary.relatedAvg.toFixed(1)}점 (${summary.relatedCount}건)`;
  } else if (taskType === '포장' || taskType === '제품 검수') {
    const altSkill = taskType === '포장' ? '제품 검수' : '포장';
    const altDetail = talent.skillDetails.find((s) => s.skill === altSkill);
    if (altDetail && altDetail.completedCount > 0) {
      relatedTypeExperience = `포장·검수 계열 · ${altSkill} Lv.${altDetail.level} (${altDetail.completedCount}건)`;
    }
  }

  if (summary.publicReviews.length === 0) {
    return {
      score: 11,
      similarAvg: null,
      similarCount: 0,
      oneLiner: '신규 · 평가 없음 (고용24 인증 완료 · 중립 점수 적용)',
      relatedTypeExperience,
    };
  }

  const proText = summary.prosChips[0]?.label ?? '기본 수행 양호';
  const conText = summary.consChips[0]?.label;
  const oneLiner = conText
    ? `${proText} 평가 우수, ${conText} 의견 있음`
    : `${proText} 등 유사 업무 수행 평가 양호`;

  if (summary.similarCount === 0 || summary.similarAvg === null) {
    // 포장·검수 계열 경험은 직접 유형보다 낮은 보조 가중치 적용
    if (summary.relatedAvg !== null && summary.relatedCount > 0) {
      const auxScore = Math.min(13, Math.round((summary.relatedAvg / 5) * 12));
      return {
        score: auxScore,
        similarAvg: null,
        similarCount: 0,
        oneLiner: `${taskType} 직접 평가 없음 · ${summary.relatedType} 경험 참고 (${summary.relatedAvg.toFixed(1)}점)`,
        relatedTypeExperience,
      };
    }
    return {
      score: 11,
      similarAvg: null,
      similarCount: 0,
      oneLiner: `${taskType} 평가 없음 (타 유형 참고 가능 · 중립 점수)`,
      relatedTypeExperience,
    };
  }

  if (summary.similarCount < 3) {
    const blended = summary.similarAvg * 0.4 + 3.8 * 0.6;
    return {
      score: Math.round((blended / 5) * 15),
      similarAvg: summary.similarAvg,
      similarCount: summary.similarCount,
      oneLiner: `${oneLiner} (표본 ${summary.similarCount}건 · 참고용)`,
      relatedTypeExperience,
    };
  }

  return {
    score: Math.min(15, Math.round((summary.similarAvg / 5) * 15)),
    similarAvg: summary.similarAvg,
    similarCount: summary.similarCount,
    oneLiner,
    relatedTypeExperience,
  };
}

function assignRolesForMembers(members: AssignedMember[], task: TaskRequest): AssignedMember[] {
  if (task.requiredHours === 1) {
    return members.map((m) => ({ ...m, assignedRole: '수행·자체 검수' }));
  }
  if (task.requiredHours === 2) {
    return members.map((m) => ({
      ...m,
      assignedRole: members.length === 1 ? '수행·자체 검수' : '분할 수행·상호 검수',
    }));
  }

  let roleFlow: string[];
  if (task.isPackInspectBundle) {
    roleFlow = ['포장 담당', '포장 보조', '검수 담당 (포장 담당 외 교차 확인)'];
  } else if (task.taskType === '포장') {
    roleFlow = ['포장 작업', '라벨·송장 부착', '포장 최종 확인'];
  } else if (task.taskType === '제품 검수') {
    roleFlow = ['외관·수량 검수', '불량 분류·기록', '검수 결과 통합 보고'];
  } else if (task.taskType === '홍보 이미지') {
    roleFlow = ['자료·소스 정리', '콘텐츠 제작', '검수·통합'];
  } else if (task.taskType === '상품 등록') {
    roleFlow = ['상품 정보 수집', '상세 시트 편집', '검수·통합'];
  } else {
    roleFlow = ['자료 수집', '자료 편집', '검수·통합'];
  }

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
  const sortedByCompletion = [...slots].sort((a, b) =>
    a.date !== b.date ? b.date.localeCompare(a.date) : b.end - a.end
  );
  const completionDate = sortedByCompletion[0]?.date ?? task.deadlineDate;
  const completionHour =
    sortedByCompletion[0]?.end ?? (task.workStartHour < task.workEndHour ? task.workStartHour : 0);

  const isFulfilled = totalAssignedHours >= task.requiredHours;
  const meetsDeadline =
    isFulfilled &&
    (completionDate < task.deadlineDate ||
      (completionDate === task.deadlineDate && completionHour <= task.deadlineHour));

  const timeCoverageRatio = Math.min(1, totalAssignedHours / Math.max(1, task.requiredHours));
  const gapPenalty = slots.reduce((pen, s, i) => {
    if (i === 0) return pen;
    if (s.date !== slots[i - 1].date) return pen;
    const gap = Math.max(0, s.start - slots[i - 1].end);
    // 현장 방문 업무는 이동 시간 낭비 방지를 위해 연속 배치를 더 강하게 선호
    const weight = task.workMode === '현장 방문' ? 3 : 2;
    return pen + gap * weight;
  }, 0);
  const timeFit = Math.max(0, Math.round(timeCoverageRatio * 35 - gapPenalty));

  const avgSkillAndLevelScore =
    slots.length > 0
      ? slots.reduce((acc, s) => {
          const lvlBonus = Math.min(1, s.matchedSkillLevel / Math.max(1, task.minSkillLevel + 1));
          return acc + (s.skillMatchRatio * 0.7 + lvlBonus * 0.3);
        }, 0) / slots.length
      : 0;
  const skillMatch = Math.min(25, Math.round(avgSkillAndLevelScore * 25));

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
    date: s.date,
    startHour: s.start,
    endHour: s.end,
    hours: s.hours,
    estimatedPay: s.hours * s.talent.hourlyRate,
    matchedSkillLevel: s.matchedSkillLevel,
    similarTypeAvgRating: s.similarAvg,
    similarTypeCount: s.similarCount,
    aiSummaryOneLiner: s.aiSummaryOneLiner,
    relatedTypeExperience: s.relatedTypeExperience,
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
    completionDate,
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

function isOnsiteEligible(talent: Talent, task: TaskRequest): string | null {
  if (task.workMode !== '현장 방문') return null;
  if (!talent.workModes.includes('현장 방문')) {
    return '수행 방식 불일치 (원격 전용 인력 · 현장 방문 불가)';
  }
  const reqRegion = task.workRegion ?? '김해';
  if (!talent.visitRegions.includes(reqRegion)) {
    return `방문 가능 지역 불일치 (요구: ${reqRegion} / 가능: ${talent.visitRegions.join('·') || '없음'})`;
  }
  return null;
}

export function runRuleBasedMatching(
  task: TaskRequest,
  talents: Talent[],
  reviews: TalentReview[] = []
): MatchingAnalysis {
  const excluded: ExcludedCandidate[] = [];
  const eligibleSlots: EffectiveSlot[] = [];

  const taskDates = enumerateTaskDates(BASE_TODAY_DATE, task.deadlineDate, task.includeWeekends);

  for (const talent of talents) {
    if (!talent.work24Certified) {
      excluded.push({
        talent,
        reason: '인증 미완료 (고용24 교육 이수 인증 내역 없음 · 추천 제외)',
      });
      continue;
    }

    const onsiteErr = isOnsiteEligible(talent, task);
    if (onsiteErr) {
      excluded.push({
        talent,
        reason: onsiteErr,
      });
      continue;
    }

    const skillRatio = getSkillMatchRatio(talent.skills, task.requiredSkills);
    if (skillRatio < 0.5) {
      const missing = task.requiredSkills.filter((s) => !talent.skills.includes(s));
      excluded.push({
        talent,
        reason: `필수 역량 미충족 (${missing.join('·')} 역량 없음)`,
      });
      continue;
    }

    const matchedLevel = getTalentSkillLevelForTask(talent, task);
    if (matchedLevel < task.minSkillLevel) {
      excluded.push({
        talent,
        reason: `최소 요구 레벨 미달 (보유 Lv.${matchedLevel} < 요구 Lv.${task.minSkillLevel})`,
      });
      continue;
    }

    const repMeta = computeSimilarReputationMeta(talent, reviews, task.taskType);

    let foundAnySlot = false;
    for (const dateStr of taskDates) {
      const rawHours = getTalentHoursForDate(talent, dateStr);
      const deadlineMaxEnd = dateStr === task.deadlineDate ? task.deadlineHour : null;
      const segs = extractContiguousSegments(
        rawHours,
        task.workStartHour,
        task.workEndHour,
        deadlineMaxEnd
      );
      for (const seg of segs) {
        foundAnySlot = true;
        eligibleSlots.push({
          talent,
          date: dateStr,
          start: seg.start,
          end: seg.end,
          hours: seg.hours,
          skillMatchRatio: skillRatio,
          matchedSkillLevel: matchedLevel,
          similarReputationScore: repMeta.score,
          similarAvg: repMeta.similarAvg,
          similarCount: repMeta.similarCount,
          aiSummaryOneLiner: repMeta.oneLiner,
          relatedTypeExperience: repMeta.relatedTypeExperience,
        });
      }
    }

    if (!foundAnySlot) {
      const todayHours = getTalentHoursForDate(talent, BASE_TODAY_DATE);
      const segs = extractContiguousSegments(todayHours, 0, 24, null);
      const winText =
        segs.length > 0
          ? segs.map((w) => `${String(w.start).padStart(2, '0')}:00–${String(w.end).padStart(2, '0')}:00`).join(', ')
          : '가용 슬롯 없음';
      excluded.push({
        talent,
        reason: `마감 기간 내 가용 시간 불일치 (기본 가능 시간: ${winText})`,
      });
    }
  }

  const slotsByTalent = new Map<string, EffectiveSlot[]>();
  for (const s of eligibleSlots) {
    const arr = slotsByTalent.get(s.talent.id) ?? [];
    arr.push(s);
    slotsByTalent.set(s.talent.id, arr);
  }

  let bestSoloResult: {
    talent: Talent;
    slots: EffectiveSlot[];
    totalHours: number;
    feasible: boolean;
  } | null = null;

  for (const [, tSlots] of slotsByTalent) {
    const sorted = [...tSlots].sort((a, b) =>
      a.date !== b.date ? a.date.localeCompare(b.date) : a.start - b.start
    );
    const totalAvail = sorted.reduce((sum, s) => sum + s.hours, 0);
    const chosen: EffectiveSlot[] = [];
    let acc = 0;
    for (const s of sorted) {
      if (acc >= task.requiredHours) break;
      const take = Math.min(s.hours, task.requiredHours - acc);
      chosen.push({ ...s, end: s.start + take, hours: take });
      acc += take;
    }
    const feasible = acc >= task.requiredHours;
    if (
      !bestSoloResult ||
      (feasible && !bestSoloResult.feasible) ||
      (feasible === bestSoloResult.feasible && totalAvail > bestSoloResult.totalHours) ||
      (feasible === bestSoloResult.feasible &&
        totalAvail === bestSoloResult.totalHours &&
        (sorted[0]?.similarReputationScore ?? 0) >
          (bestSoloResult.slots[0]?.similarReputationScore ?? 0))
    ) {
      bestSoloResult = {
        talent: sorted[0].talent,
        slots: chosen,
        totalHours: totalAvail,
        feasible,
      };
    }
  }

  const combinations: MatchingCombination[] = [];

  if (task.requiredHours === 1) {
    const soloCandidates = [...slotsByTalent.entries()]
      .map(([, list]) => {
        const s = [...list].sort((a, b) =>
          a.date !== b.date ? a.date.localeCompare(b.date) : a.start - b.start
        )[0];
        return { ...s, end: s.start + 1, hours: 1 };
      })
      .sort(
        (a, b) =>
          b.skillMatchRatio - a.skillMatchRatio ||
          b.matchedSkillLevel - a.matchedSkillLevel ||
          b.similarReputationScore - a.similarReputationScore ||
          a.talent.hourlyRate - b.talent.hourlyRate
      );

    for (let i = 0; i < Math.min(3, soloCandidates.length); i++) {
      combinations.push(
        buildCombination(
          `combo-1h-${i}`,
          i === 0 ? '단독 추천 1 · 최적' : `단독 후보 ${i + 1}`,
          [soloCandidates[i]],
          task
        )
      );
    }
    if (combinations.length === 0) {
      combinations.push(buildCombination('combo-empty', '가용 인력 없음 · 시간 부족', [], task));
    }
  } else {
    const sortedChrono = [...eligibleSlots].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (a.start !== b.start) return a.start - b.start;
      return (
        b.skillMatchRatio - a.skillMatchRatio ||
        b.matchedSkillLevel - a.matchedSkillLevel ||
        b.similarReputationScore - a.similarReputationScore ||
        b.talent.onTimeRate - a.talent.onTimeRate
      );
    });

    const foundChains: EffectiveSlot[][] = [];

    function dfs(
      index: number,
      lastDate: string,
      lastEnd: number,
      accHours: number,
      path: EffectiveSlot[]
    ) {
      if (accHours >= task.requiredHours) {
        foundChains.push(path);
        return;
      }
      if (foundChains.length >= 36 || path.length >= 4) return;

      for (let i = index; i < sortedChrono.length; i++) {
        const cand = sortedChrono[i];
        if (path.some((p) => p.talent.id === cand.talent.id && p.date === cand.date)) continue;
        if (cand.date === lastDate && cand.start < lastEnd) continue;
        const remaining = task.requiredHours - accHours;
        // 포장+검수 묶음 업무는 마지막 검수 구간(2h)을 분리할 수 있도록 포장 3h/보조 1h 배분 유도
        const capForBundle =
          task.isPackInspectBundle && path.length === 1 && remaining >= 3 ? 1 : remaining;
        const usedHours = Math.min(cand.hours, remaining, capForBundle);
        const adjusted: EffectiveSlot = {
          ...cand,
          end: cand.start + usedHours,
          hours: usedHours,
        };
        dfs(i + 1, adjusted.date, adjusted.end, accHours + usedHours, [...path, adjusted]);
      }
    }

    dfs(0, taskDates[0] ?? BASE_TODAY_DATE, 0, 0, []);

    const candidateCombos: MatchingCombination[] = [];

    if (
      !task.isPackInspectBundle &&
      bestSoloResult &&
      bestSoloResult.feasible &&
      bestSoloResult.slots.length === 1
    ) {
      candidateCombos.push(
        buildCombination('combo-solo-first', '단독 수행 추천 · 우선', bestSoloResult.slots, task)
      );
    }

    for (let i = 0; i < foundChains.length; i++) {
      candidateCombos.push(buildCombination(`combo-${i}`, `추천 조합 ${i + 1}`, foundChains[i], task));
    }

    if (candidateCombos.length > 0) {
      candidateCombos.sort((a, b) => {
        // 포장+검수 묶음은 최종 검수 인력이 포장 인력과 다른(교차 검수) 조합을 최우선
        if (task.isPackInspectBundle) {
          const aCross =
            a.members.length >= 2 &&
            a.members[a.members.length - 1].talent.id !== a.members[0].talent.id;
          const bCross =
            b.members.length >= 2 &&
            b.members[b.members.length - 1].talent.id !== b.members[0].talent.id;
          if (aCross && !bCross) return -1;
          if (!aCross && bCross) return 1;
        }
        if (task.requiredHours <= 3 && a.members.length === 1 && b.members.length > 1) return -1;
        if (task.requiredHours <= 3 && b.members.length === 1 && a.members.length > 1) return 1;
        if (b.scoreBreakdown.total !== a.scoreBreakdown.total) {
          return b.scoreBreakdown.total - a.scoreBreakdown.total;
        }
        return a.members.length - b.members.length;
      });

      const seen = new Set<string>();
      for (const c of candidateCombos) {
        const key = c.members
          .map((m) => `${m.talent.id}:${m.date}:${m.startHour}-${m.endHour}`)
          .join('|');
        if (!seen.has(key)) {
          seen.add(key);
          combinations.push({
            ...c,
            label:
              combinations.length === 0
                ? c.members.length === 1
                  ? '단독 추천 1 · 최적'
                  : task.isPackInspectBundle
                    ? '교차 검수 조합 1 · 최적'
                    : '추천 조합 1 · 최적'
                : `추천 조합 ${combinations.length + 1}`,
          });
        }
        if (combinations.length === 3) break;
      }
    } else {
      const partial: EffectiveSlot[] = [];
      let curDate = taskDates[0] ?? BASE_TODAY_DATE;
      let curHour = 0;
      let total = 0;
      for (const cand of sortedChrono) {
        if (total >= task.requiredHours) break;
        if (cand.date > curDate || (cand.date === curDate && cand.start >= curHour)) {
          const take = Math.min(cand.hours, task.requiredHours - total);
          partial.push({ ...cand, end: cand.start + take, hours: take });
          curDate = cand.date;
          curHour = cand.start + take;
          total += take;
        }
      }
      combinations.push(buildCombination('combo-partial', '가용 시간 최대 조합 · 시간 부족', partial, task));
    }
  }

  const maxAvailableHours = combinations[0]?.totalAssignedHours ?? 0;

  let suggestedDeadlineHour: number | null = null;
  let suggestedNextDayDate: string | null = null;
  if (!combinations[0]?.isFulfilled) {
    for (let h = task.deadlineHour + 1; h <= 24; h++) {
      const testSlots: { s: number; e: number }[] = [];
      for (const t of talents) {
        if (!t.work24Certified) continue;
        if (isOnsiteEligible(t, task)) continue;
        if (getSkillMatchRatio(t.skills, task.requiredSkills) < 0.5) continue;
        if (getTalentSkillLevelForTask(t, task) < task.minSkillLevel) continue;
        const segs = extractContiguousSegments(
          getTalentHoursForDate(t, task.deadlineDate),
          task.workStartHour,
          task.workEndHour,
          h
        );
        for (const seg of segs) testSlots.push({ s: seg.start, e: seg.end });
      }
      testSlots.sort((a, b) => a.s - b.s);
      let cur = 0;
      let sum = 0;
      for (const seg of testSlots) {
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
    if (!suggestedDeadlineHour) {
      suggestedNextDayDate = addDaysISO(task.deadlineDate, 2);
    }
  }

  const soloAvailableHours = bestSoloResult ? bestSoloResult.totalHours : 0;
  const soloFeasible = Boolean(bestSoloResult?.feasible);
  const soloLastSlot = bestSoloResult?.slots[bestSoloResult.slots.length - 1];
  const soloRate = bestSoloResult?.talent.hourlyRate ?? 19000;
  const fee = task.pricingPlan === 'per_case' ? 25000 : 18000;

  const soloComparison = {
    feasible: soloFeasible,
    availableHours: soloAvailableHours,
    completionDate: soloFeasible && soloLastSlot ? soloLastSlot.date : null,
    completionHour: soloFeasible && soloLastSlot ? soloLastSlot.end : null,
    totalCost: soloRate * task.requiredHours + fee,
    note:
      task.isPackInspectBundle
        ? '포장+검수 묶음은 품질 교차 확인을 위해 포장 담당과 별도 인력이 검수를 수행하는 조합을 우선합니다'
        : soloFeasible && bestSoloResult
          ? `${bestSoloResult.talent.alias} 단독 처리 가능`
          : bestSoloResult
            ? `최대 가용 인력(${bestSoloResult.talent.alias})도 기간 내 ${soloAvailableHours}시간만 가능해 ${task.requiredHours}인시 단독 마감 불가`
            : '조건 충족 단독 인력 없음',
  };

  const topCombo = combinations[0];
  const extPay = topCombo ? topCombo.totalTalentPay : task.requiredHours * 18800;
  const isOnsitePackInspect =
    task.taskType === '포장' || task.taskType === '제품 검수';
  const extReview = task.requiredHours <= 2 ? 8000 : isOnsitePackInspect ? 22000 : 25000;
  const extRework = isOnsitePackInspect ? 20000 : task.requiredHours <= 2 ? 5000 : 15000;

  const internalDirect = task.requiredHours * 24000;
  const internalDelay = task.requiredHours <= 2 ? 35000 : 95000;

  return {
    combinations,
    excludedCandidates: excluded,
    maxAvailableHoursBeforeDeadline: maxAvailableHours,
    suggestedDeadlineHour,
    suggestedNextDayDate,
    soloComparison,
    internalCostComparison: {
      internalDirectLabor: internalDirect,
      internalDelayOpportunityCost: internalDelay,
      internalTotal: internalDirect + internalDelay,
      externalTalentPay: extPay,
      externalPlatformFee: fee,
      externalReviewAndOnboarding: extReview,
      externalReworkBuffer: extRework,
      externalTotal: extPay + fee + extReview + extRework,
    },
  };
}

export function findReplacementCandidates(
  absentTalentId: string,
  dateStr: string,
  startHour: number,
  endHour: number,
  task: TaskRequest,
  talents: Talent[],
  alreadyAssignedIds: string[]
): Talent[] {
  return talents.filter((t) => {
    if (t.id === absentTalentId || alreadyAssignedIds.includes(t.id)) return false;
    if (!t.work24Certified) return false;
    if (isOnsiteEligible(t, task)) return false;
    if (getSkillMatchRatio(t.skills, task.requiredSkills) < 0.5) return false;
    if (getTalentSkillLevelForTask(t, task) < task.minSkillLevel) return false;
    const hours = getTalentHoursForDate(t, dateStr);
    for (let h = startHour; h < endHour; h++) {
      if (hours.includes(h)) return true;
    }
    return false;
  });
}

export type TimelineCellState = 'both' | 'talentOnly' | 'companyOnly' | 'neither';

export interface TimelineCell {
  date: string;
  hour: number;
  state: TimelineCellState;
  assignedMember: AssignedMember | null;
  companyRequested: boolean;
  talentAvailable: boolean;
}

export interface TimelineMatrix {
  dates: string[];
  hours: number[];
  isOvernight: boolean;
  cells: Record<string, Record<number, TimelineCell>>; // [date][hour]
}

export function getTimelineDisplayDates(
  task: TaskRequest,
  weekOffset = 0
): { dates: string[]; totalDaysSpan: number; hasMoreWeeks: boolean } {
  const startDate = BASE_TODAY_DATE;
  // 전체 기간 계산 (최소 5일 창, 주말 포함 또는 5일 초과 시 7일 그리드)
  const dtStart = new Date(`${startDate}T00:00:00Z`);
  const dtEnd = new Date(`${task.deadlineDate}T00:00:00Z`);
  const diffDays = Math.max(0, Math.round((dtEnd.getTime() - dtStart.getTime()) / 86400000));
  const totalDaysSpan = Math.max(5, diffDays + 1);
  const windowSize = task.includeWeekends || totalDaysSpan > 5 ? 7 : 5;
  const maxWeekOffset = Math.max(0, Math.ceil(totalDaysSpan / windowSize) - 1);
  const clampedOffset = Math.min(Math.max(0, weekOffset), maxWeekOffset);
  const baseIdx = clampedOffset * windowSize;

  const dates: string[] = [];
  for (let i = 0; i < windowSize; i++) {
    dates.push(addDaysISO(startDate, baseIdx + i));
  }
  return {
    dates,
    totalDaysSpan,
    hasMoreWeeks: totalDaysSpan > windowSize,
  };
}

export function getTimelineDisplayHours(
  task: TaskRequest,
  focusTalent: Talent | null,
  activeMembers: AssignedMember[],
  dates: string[],
  showFull24h: boolean,
  teamTalents: Talent[] = []
): { hours: number[]; isOvernight: boolean } {
  const isOvernight = task.workStartHour > task.workEndHour;
  const fullOrder: number[] = isOvernight
    ? [
        ...Array.from({ length: 24 - task.workStartHour }, (_, i) => task.workStartHour + i),
        ...Array.from({ length: task.workStartHour }, (_, i) => i),
      ]
    : Array.from({ length: 24 }, (_, i) => i);

  if (showFull24h) {
    return { hours: fullOrder, isOvernight };
  }

  const is24hFullWindow = task.workStartHour === 0 && task.workEndHour === 24;
  const relevantIndices: number[] = [];
  fullOrder.forEach((h, idx) => {
    const req = !is24hFullWindow && isHourInWorkWindow(h, task.workStartHour, task.workEndHour);
    const assigned = activeMembers.some((m) => h >= m.startHour && h < m.endHour);
    const checkTalents = focusTalent ? [focusTalent] : teamTalents;
    const talentHas = checkTalents.some((t) =>
      dates.some((d) => getTalentHoursForDate(t, d).includes(h))
    );
    if (req || assigned || talentHas) {
      relevantIndices.push(idx);
    }
  });

  if (relevantIndices.length === 0) {
    return { hours: fullOrder.slice(7, 22), isOvernight };
  }

  const minIdx = Math.max(0, Math.min(...relevantIndices) - 2);
  const maxIdx = Math.min(fullOrder.length - 1, Math.max(...relevantIndices) + 2);
  return {
    hours: fullOrder.slice(minIdx, maxIdx + 1),
    isOvernight,
  };
}

export function isCompanyRequestSlot(
  task: TaskRequest,
  dateStr: string,
  hour: number
): boolean {
  if (dateStr < BASE_TODAY_DATE || dateStr > task.deadlineDate) return false;
  const dt = new Date(`${dateStr}T00:00:00Z`);
  const day = dt.getUTCDay();
  if (!task.includeWeekends && (day === 0 || day === 6)) return false;
  if (!isHourInWorkWindow(hour, task.workStartHour, task.workEndHour)) return false;

  if (task.workStartHour > task.workEndHour) {
    // 야간 연속 구간 (예: 22:00 ~ 다음날 06:00)
    if (dateStr === BASE_TODAY_DATE && hour < task.workStartHour) return false;
    if (dateStr === task.deadlineDate && hour >= task.deadlineHour && hour < task.workStartHour) {
      return false;
    }
    if (dateStr === task.deadlineDate && hour >= task.workStartHour) return false;
    return true;
  }

  if (dateStr === task.deadlineDate && hour + 1 > task.deadlineHour) return false;
  return true;
}

export function buildTimelineMatrix(params: {
  task: TaskRequest;
  dates: string[];
  hours: number[];
  isOvernight: boolean;
  focusTalent: Talent | null; // null => 조합 결과 탭
  activeMembers: AssignedMember[];
  teamTalents?: Talent[];
}): TimelineMatrix {
  const {
    task,
    dates,
    hours,
    isOvernight,
    focusTalent,
    activeMembers,
    teamTalents = [],
  } = params;
  const cells: Record<string, Record<number, TimelineCell>> = {};

  for (const d of dates) {
    cells[d] = {};
    const talentHours = focusTalent
      ? getTalentHoursForDate(focusTalent, d)
      : Array.from(new Set(teamTalents.flatMap((t) => getTalentHoursForDate(t, d))));

    for (const h of hours) {
      const companyRequested = isCompanyRequestSlot(task, d, h);
      const assignedMember =
        activeMembers.find(
          (m) =>
            m.date === d &&
            h >= m.startHour &&
            h < m.endHour &&
            (focusTalent === null || m.talent.id === focusTalent.id)
        ) ?? null;

      let talentAvailable = false;
      let state: TimelineCellState = 'neither';

      if (focusTalent === null) {
        talentAvailable = assignedMember !== null || talentHours.includes(h);
        if (assignedMember) {
          state = 'both';
        } else if (companyRequested) {
          state = 'companyOnly';
        } else if (talentAvailable) {
          state = 'talentOnly';
        } else {
          state = 'neither';
        }
      } else {
        talentAvailable = talentHours.includes(h);
        if (companyRequested && talentAvailable) {
          state = 'both';
        } else if (!companyRequested && talentAvailable) {
          state = 'talentOnly';
        } else if (companyRequested && !talentAvailable) {
          state = 'companyOnly';
        } else {
          state = 'neither';
        }
      }

      cells[d][h] = {
        date: d,
        hour: h,
        state,
        assignedMember,
        companyRequested,
        talentAvailable,
      };
    }
  }

  return { dates, hours, isOvernight, cells };
}


