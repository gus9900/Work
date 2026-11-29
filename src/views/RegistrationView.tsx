import React, { useMemo, useState } from 'react';
import {
  Check,
  Plus,
  Minus,
  Trash2,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Calendar,
  Layers,
} from 'lucide-react';
import {
  DataSecurityType,
  PricingPlan,
  SkillLevelNum,
  Talent,
  TalentReview,
  TaskRequest,
  TaskWorkType,
} from '../types/iljogak';
import {
  addDaysISO,
  AVAILABLE_SKILLS,
  BASE_TODAY_DATE,
  DEFAULT_DEMO_TASK,
  formatShortDateKR,
  getNextFridayISO,
  IMPOSSIBLE_DEADLINE_TASK,
  MULTI_DAY_DEMO_TASK,
  SKILL_LEVEL_CRITERIA,
  SMALL_1H_DEMO_TASK,
  TASK_WORK_TYPES,
} from '../data/mockData';
import { runRuleBasedMatching } from '../utils/matchingEngine';
import { formatKRW, getSecurityGrade, SecurityGradeIndicator, SkillLevelBadge } from '../components/CommonUI';

interface RegistrationViewProps {
  task: TaskRequest;
  talents: Talent[];
  reviews: TalentReview[];
  onChangeTask: (updated: TaskRequest) => void;
  onCompleteRegistration: () => void;
}

const STEPS = [
  { num: 1, title: '업무 정보' },
  { num: 2, title: '시간·역량 매칭' },
  { num: 3, title: '조건 확인' },
  { num: 4, title: '이용 방식' },
];

export const RegistrationView: React.FC<RegistrationViewProps> = ({
  task,
  talents,
  reviews,
  onChangeTask,
  onCompleteRegistration,
}) => {
  const [step, setStep] = useState<number>(1);
  const [newCheckItem, setNewCheckItem] = useState('');
  const [hoursInputRaw, setHoursInputRaw] = useState<string>(String(task.requiredHours));
  const [hoursWarning, setHoursWarning] = useState<string | null>(null);
  const [dateQuickMode, setDateQuickMode] = useState<'today' | 'tomorrow' | 'friday' | 'custom'>('today');

  const grade = getSecurityGrade(task.dataType);
  const isBlocked = grade === '제외';

  const maxDate = addDaysISO(BASE_TODAY_DATE, 30);
  const tomorrowDate = addDaysISO(BASE_TODAY_DATE, 1);
  const fridayDate = getNextFridayISO(BASE_TODAY_DATE);

  const liveMatching = useMemo(
    () => runRuleBasedMatching(task, talents, reviews),
    [task, talents, reviews]
  );

  // Tight-deadline extension comparison (§5-4)
  const extendedComparison = useMemo(() => {
    if (task.deadlineDate !== BASE_TODAY_DATE && liveMatching.combinations.length > 0) {
      return null;
    }
    const extendedTask: TaskRequest = {
      ...task,
      deadlineDate: addDaysISO(BASE_TODAY_DATE, 2),
      deadlineHour: Math.max(task.deadlineHour, 18),
    };
    return runRuleBasedMatching(extendedTask, talents, reviews);
  }, [task, talents, reviews, liveMatching.combinations.length]);

  const applyHours = (nextVal: number) => {
    if (Number.isNaN(nextVal) || nextVal < 1) {
      setHoursWarning('최소 1인시부터 등록할 수 있습니다.');
      return;
    }
    const clamped = Math.min(40, Math.round(nextVal));
    setHoursWarning(null);
    setHoursInputRaw(String(clamped));
    onChangeTask({ ...task, requiredHours: clamped });
  };

  const toggleSkill = (skill: string) => {
    const exists = task.requiredSkills.includes(skill);
    const next = exists
      ? task.requiredSkills.filter((s) => s !== skill)
      : [...task.requiredSkills, skill];
    onChangeTask({ ...task, requiredSkills: next });
  };

  const addChecklistItem = () => {
    const trimmed = newCheckItem.trim();
    if (!trimmed) return;
    onChangeTask({
      ...task,
      checklist: [
        ...task.checklist,
        { id: `chk-${Date.now()}`, label: trimmed, checked: false },
      ],
    });
    setNewCheckItem('');
  };

  const removeChecklistItem = (id: string) => {
    onChangeTask({
      ...task,
      checklist: task.checklist.filter((c) => c.id !== id),
    });
  };

  const loadScenario = (
    type: 'default' | 'small1h' | 'multiday' | 'impossible' | 'confidential'
  ) => {
    setHoursWarning(null);
    if (type === 'default') {
      onChangeTask({ ...DEFAULT_DEMO_TASK });
      setHoursInputRaw(String(DEFAULT_DEMO_TASK.requiredHours));
      setDateQuickMode('today');
      setStep(1);
    } else if (type === 'small1h') {
      onChangeTask({ ...SMALL_1H_DEMO_TASK });
      setHoursInputRaw(String(SMALL_1H_DEMO_TASK.requiredHours));
      setDateQuickMode('today');
      setStep(2);
    } else if (type === 'multiday') {
      onChangeTask({ ...MULTI_DAY_DEMO_TASK });
      setHoursInputRaw(String(MULTI_DAY_DEMO_TASK.requiredHours));
      setDateQuickMode('custom');
      setStep(2);
    } else if (type === 'impossible') {
      onChangeTask({ ...IMPOSSIBLE_DEADLINE_TASK });
      setHoursInputRaw(String(IMPOSSIBLE_DEADLINE_TASK.requiredHours));
      setDateQuickMode('today');
      setStep(2);
    } else {
      onChangeTask({
        ...DEFAULT_DEMO_TASK,
        title: '핵심 공정 CAD 설계도면 치수 정리 (기밀)',
        dataType: 'confidential',
      });
      setHoursInputRaw(String(DEFAULT_DEMO_TASK.requiredHours));
      setStep(3);
    }
  };

  const canProceedConditional =
    grade !== '조건부' ||
    (task.conditionalChecks.legalBasis &&
      task.conditionalChecks.deidentify &&
      task.conditionalChecks.accessControl);

  return (
    <div className="space-y-6">
      {/* Header & Quick Presets */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2038]">업무 단위 등록 (4단계)</h2>
          <p className="text-sm text-slate-600 mt-1">
            1인시 소규모 단건부터 40인시 다일 분할까지, 마감 날짜·작업 시간대·요구 역량 레벨·완료 조건을 입력합니다.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => loadScenario('default')}
            className="px-3 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
          >
            8인시 당일 마감
          </button>
          <button
            type="button"
            onClick={() => loadScenario('small1h')}
            className="px-3 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#5B49E0] whitespace-nowrap"
          >
            1인시 소규모 단건
          </button>
          <button
            type="button"
            onClick={() => loadScenario('multiday')}
            className="px-3 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
          >
            모레 마감 2일 배분
          </button>
          <button
            type="button"
            onClick={() => loadScenario('impossible')}
            className="px-3 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
          >
            마감 불가 (13시)
          </button>
          <button
            type="button"
            onClick={() => loadScenario('confidential')}
            className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 border border-red-200 text-xs font-semibold text-red-800 whitespace-nowrap"
          >
            기밀 차단 테스트
          </button>
        </div>
      </div>

      {/* 4-Step Progress Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STEPS.map((s) => {
            const active = step === s.num;
            const completed = step > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => setStep(s.num)}
                className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-colors ${
                  active
                    ? 'border-[#5B49E0] bg-[#F7F7FC]'
                    : completed
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                    active
                      ? 'bg-[#5B49E0] text-white'
                      : completed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {completed ? <Check className="w-4 h-4" /> : s.num}
                </span>
                <span className="text-xs sm:text-sm font-bold text-[#1F2038] whitespace-nowrap">
                  {s.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-6">
        {step === 1 && (
          <div className="space-y-5">
            <h3 className="text-base font-bold text-[#1F2038]">1단계. 업무 범위 및 분량 입력</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">업무명</label>
                <input
                  type="text"
                  value={task.title}
                  onChange={(e) => onChangeTask({ ...task, title: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-medium text-[#1F2038]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">업무 분류</label>
                <select
                  value={task.category}
                  onChange={(e) =>
                    onChangeTask({ ...task, category: e.target.value as TaskRequest['category'] })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-medium text-[#1F2038]"
                >
                  <option value="사무">사무</option>
                  <option value="홍보">홍보</option>
                  <option value="온라인 판매">온라인 판매</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">
                  유사 업무 평판 기준 유형
                </label>
                <select
                  value={task.taskType}
                  onChange={(e) =>
                    onChangeTask({ ...task, taskType: e.target.value as TaskWorkType })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-semibold text-[#5B49E0]"
                >
                  {TASK_WORK_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">
                업무 범위 · 분량 상세 설명
              </label>
              <textarea
                rows={3}
                value={task.scope}
                onChange={(e) => onChangeTask({ ...task, scope: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm text-[#1F2038] leading-relaxed"
              />
            </div>

            <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-600">현재 선택된 자료 보안 등급</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  3단계 조건 확인에서 자료 유형별 보안 점검 항목을 상세히 확인할 수 있습니다.
                </p>
              </div>
              <SecurityGradeIndicator grade={grade} size="md" />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-[#1F2038]">
              2단계. 필요 인시(1~40h) · 마감 날짜·시간 · 역량 레벨 설정
            </h3>

            {/* 1. Required Hours (1~40, +/- + number input) + Budget Cap */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#1F2038]">
                    필요 인시 (최소 1인시 ~ 최대 40인시)
                  </label>
                  <span className="text-xs font-bold text-[#5B49E0]">
                    {task.requiredHours <= 2
                      ? '1~2인시: 단독 수행 우선 추천'
                      : '3인시 이상: 부족 시간 조합 추천'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => applyHours(task.requiredHours - 1)}
                    className="w-10 h-10 rounded-xl bg-white border border-slate-200 hover:border-[#5B49E0] flex items-center justify-center text-[#1F2038]"
                    aria-label="필요 인시 1시간 줄이기"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={hoursInputRaw}
                    onChange={(e) => {
                      const val = e.target.value;
                      setHoursInputRaw(val);
                      const num = Number(val);
                      if (val === '' || Number.isNaN(num) || num < 1) {
                        setHoursWarning('최소 1인시부터 등록할 수 있습니다.');
                      } else {
                        setHoursWarning(null);
                        onChangeTask({ ...task, requiredHours: Math.min(40, Math.round(num)) });
                      }
                    }}
                    className="w-24 text-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-base font-bold text-[#5B49E0] tabular-nums"
                  />
                  <span className="text-sm font-bold text-[#1F2038]">인시</span>
                  <button
                    type="button"
                    onClick={() => applyHours(task.requiredHours + 1)}
                    className="w-10 h-10 rounded-xl bg-white border border-slate-200 hover:border-[#5B49E0] flex items-center justify-center text-[#1F2038]"
                    aria-label="필요 인시 1시간 늘리기"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {hoursWarning && (
                  <p className="text-xs font-bold text-red-700" role="alert">
                    {hoursWarning}
                  </p>
                )}

                {task.requiredHours <= 2 && (
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    ※ 1인시 소규모 업무는 단독 1명으로 매칭됩니다. 소규모 단건은 인건비 대비 플랫폼 이용료 비중을
                    함께 확인해 주세요.
                  </p>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-[#1F2038]">
                  인력 보수 예산 상한 (플랫폼 이용료 별도)
                </label>
                <input
                  type="number"
                  step={10000}
                  min={20000}
                  value={task.budgetCap}
                  onChange={(e) =>
                    onChangeTask({ ...task, budgetCap: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1F2038] tabular-nums"
                />
                <p className="text-[11px] text-slate-500 tabular-nums">
                  참고 단가 기준: {task.requiredHours}인시 × 약 18,000~20,000원 ={' '}
                  {formatKRW(task.requiredHours * 18500)} 내외
                </p>
              </div>
            </div>

            {/* 2. Deadline Date + Time Window (§5-4) */}
            <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#5B49E0]" />
                  <h4 className="text-sm font-bold text-[#1F2038]">마감 날짜 및 작업 가능 시간대 (30일 이내)</h4>
                </div>
                <span className="text-xs font-bold text-[#5B49E0] tabular-nums">
                  선택 마감: {formatShortDateKR(task.deadlineDate)} {task.deadlineHour}:00까지
                </span>
              </div>

              {/* Quick Date Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'today' as const, label: '오늘', date: BASE_TODAY_DATE },
                  { id: 'tomorrow' as const, label: '내일', date: tomorrowDate },
                  { id: 'friday' as const, label: '다음 금요일', date: fridayDate },
                  { id: 'custom' as const, label: '직접 선택', date: task.deadlineDate },
                ].map((q) => {
                  const active =
                    q.id === 'custom'
                      ? dateQuickMode === 'custom'
                      : task.deadlineDate === q.date && dateQuickMode !== 'custom';
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setDateQuickMode(q.id);
                        if (q.id !== 'custom') {
                          onChangeTask({ ...task, deadlineDate: q.date });
                        }
                      }}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                        active
                          ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                          : 'bg-[#F7F7FC] border-slate-200 text-slate-700 hover:border-[#5B49E0]'
                      }`}
                    >
                      {q.label}
                    </button>
                  );
                })}

                <input
                  type="date"
                  min={BASE_TODAY_DATE}
                  max={maxDate}
                  value={task.deadlineDate}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setDateQuickMode('custom');
                    onChangeTask({ ...task, deadlineDate: e.target.value });
                  }}
                  aria-label="마감 날짜 선택"
                  className="rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-1.5 text-xs font-semibold text-[#1F2038] tabular-nums"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-slate-600">마감 시각 (1시간 단위)</span>
                  <select
                    value={task.deadlineHour}
                    onChange={(e) =>
                      onChangeTask({ ...task, deadlineHour: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs font-semibold text-[#1F2038] tabular-nums"
                  >
                    {[10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].map((h) => (
                      <option key={h} value={h}>
                        {h}:00 마감
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-slate-600">작업 시작 허용</span>
                  <select
                    value={task.workStartHour}
                    onChange={(e) =>
                      onChangeTask({
                        ...task,
                        workStartHour: Math.min(Number(e.target.value), task.workEndHour - 1),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs font-semibold text-[#1F2038] tabular-nums"
                  >
                    {[9, 10, 11, 12, 13, 14].map((h) => (
                      <option key={h} value={h}>
                        {h}:00부터
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-slate-600">일일 작업 종료 허용</span>
                  <select
                    value={task.workEndHour}
                    onChange={(e) =>
                      onChangeTask({
                        ...task,
                        workEndHour: Math.max(Number(e.target.value), task.workStartHour + 1),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs font-semibold text-[#1F2038] tabular-nums"
                  >
                    {[15, 16, 17, 18, 19, 20, 21].map((h) => (
                      <option key={h} value={h}>
                        {h}:00까지
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-2 pt-5 text-xs font-semibold text-[#1F2038] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={task.includeWeekends}
                    onChange={(e) =>
                      onChangeTask({ ...task, includeWeekends: e.target.checked })
                    }
                    className="rounded accent-[#5B49E0]"
                  />
                  <span>주말(토·일) 작업 포함</span>
                </label>
              </div>
            </div>

            {/* 3. Required Skills & Min Skill Level */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-2.5">
                <label className="block text-xs font-semibold text-slate-600">
                  필수 역량 선택 (선택된 역량 기준으로 매칭 엔진이 후보를 필터링합니다)
                </label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_SKILLS.map((skill) => {
                    const selected = task.requiredSkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleSkill(skill)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                          selected
                            ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                            : 'bg-[#F7F7FC] border-slate-200 text-slate-700 hover:border-[#5B49E0]'
                        }`}
                      >
                        {skill}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-600">
                    요구 직무 역량 레벨 (Lv.1~5)
                  </label>
                  <SkillLevelBadge level={task.minSkillLevel} compact />
                </div>
                <select
                  value={task.minSkillLevel}
                  onChange={(e) =>
                    onChangeTask({
                      ...task,
                      minSkillLevel: Number(e.target.value) as SkillLevelNum,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-xs font-semibold text-[#1F2038]"
                >
                  {SKILL_LEVEL_CRITERIA.map((m) => (
                    <option key={m.level} value={m.level}>
                      Lv.{m.level} {m.name} 이상 — {m.summary}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 4. Live Matching Candidate Preview & Tight-Deadline Comparison */}
            <div className="p-4 rounded-2xl bg-[#1F2038] text-white space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#D9F98F]">
                  <Layers className="w-4 h-4" />
                  <span>실시간 매칭 가능 여부 미리보기</span>
                </div>
                <span className="text-xs font-bold tabular-nums">
                  충족 후보 조합 {liveMatching.combinations.length}개 · 마감 내 확보 가능{' '}
                  {liveMatching.maxAvailableHoursBeforeDeadline}시간
                </span>
              </div>

              {liveMatching.combinations.length > 0 ? (
                <p className="text-xs text-slate-200">
                  현재 조건({task.requiredHours}인시, {formatShortDateKR(task.deadlineDate)}{' '}
                  {task.deadlineHour}:00 마감, Lv.{task.minSkillLevel}+)으로 추천 조합{' '}
                  <strong>{liveMatching.combinations[0].label}</strong> 구성이 가능합니다.
                </p>
              ) : (
                <div className="space-y-2 text-xs">
                  <p className="text-amber-300 font-semibold">
                    현재 마감 조건 내에서는 {task.requiredHours}인시 확보가 부족합니다(최대{' '}
                    {liveMatching.maxAvailableHoursBeforeDeadline}시간).
                  </p>
                  {extendedComparison && extendedComparison.combinations.length > 0 && (
                    <div className="p-3 rounded-xl bg-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-slate-200 tabular-nums">
                        비교: 마감일을 모레({formatShortDateKR(addDaysISO(BASE_TODAY_DATE, 2))} 18:00)로 연장하면
                        후보 조합 {extendedComparison.combinations.length}개 확보 가능
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDateQuickMode('custom');
                          onChangeTask({
                            ...task,
                            deadlineDate: addDaysISO(BASE_TODAY_DATE, 2),
                            deadlineHour: 18,
                          });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#D9F98F] text-[#1F2038] font-bold whitespace-nowrap self-start sm:self-auto"
                      >
                        모레 18시로 연장 적용
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-[#1F2038]">
              3단계. 완료 조건 체크리스트 및 자료 보안 분류
            </h3>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-600">
                완료 조건 체크리스트 (검수 단계에 자동 연동됩니다)
              </label>
              <div className="space-y-2">
                {task.checklist.map((item, idx) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#F7F7FC] border border-slate-200"
                  >
                    <span className="text-sm text-[#1F2038]">
                      <span className="font-bold text-[#5B49E0] mr-2 tabular-nums">
                        {idx + 1}.
                      </span>
                      {item.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeChecklistItem(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                      aria-label="완료 조건 삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCheckItem}
                  onChange={(e) => setNewCheckItem(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addChecklistItem()}
                  placeholder="예: 오탈자 검수 및 PDF 변환본 추가 제출"
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-[#1F2038]"
                />
                <button
                  type="button"
                  onClick={addChecklistItem}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F2038] text-white text-xs font-semibold hover:bg-[#5B49E0] whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>조건 추가</span>
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-[#1F2038]">자료 보안 분류 (3등급)</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    선택한 자료 유형에 따라 허용 · 조건부 · 제외 등급이 즉시 판정됩니다.
                  </p>
                </div>
                <SecurityGradeIndicator grade={grade} size="md" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(
                  [
                    {
                      value: 'public' as DataSecurityType,
                      title: '공개 자료 (저위험)',
                      badge: '허용',
                      desc: '웹 공개 카탈로그, 표준 홍보 문구, 일반 제품 규격',
                    },
                    {
                      value: 'internal_pii' as DataSecurityType,
                      title: '내부·개인정보 포함',
                      badge: '조건부',
                      desc: '거래처 내역, 비식별 리뷰 등 식별정보 제거 후 제한적 위탁',
                    },
                    {
                      value: 'confidential' as DataSecurityType,
                      title: '기밀·고위험 자료',
                      badge: '제외',
                      desc: '핵심 설계도면, 원가·영업비밀, 미가공 고객 개인정보 원본',
                    },
                  ] as const
                ).map((opt) => {
                  const active = task.dataType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeTask({ ...task, dataType: opt.value })}
                      className={`p-4 rounded-xl border text-left transition-colors space-y-2 ${
                        active
                          ? opt.value === 'confidential'
                            ? 'border-red-500 bg-red-50/70'
                            : opt.value === 'internal_pii'
                              ? 'border-amber-500 bg-amber-50/60'
                              : 'border-emerald-500 bg-emerald-50/60'
                          : 'border-slate-200 bg-[#F7F7FC] hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#1F2038]">{opt.title}</span>
                        <span
                          className={`text-xs font-bold ${
                            opt.badge === '허용'
                              ? 'text-emerald-700'
                              : opt.badge === '조건부'
                                ? 'text-amber-800'
                                : 'text-red-700'
                          }`}
                        >
                          {opt.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>

              {grade === '조건부' && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                  <div className="flex items-center gap-2 text-amber-900 text-sm font-bold">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>조건부 등급 필수 안전 점검 체크리스트</span>
                  </div>
                  <div className="space-y-2 text-xs text-amber-950">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={task.conditionalChecks.legalBasis}
                        onChange={(e) =>
                          onChangeTask({
                            ...task,
                            conditionalChecks: {
                              ...task.conditionalChecks,
                              legalBasis: e.target.checked,
                            },
                          })
                        }
                        className="rounded accent-[#5B49E0]"
                      />
                      <span>적법한 처리 근거 확인 (위탁 범위 및 내부 승인 완료)</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={task.conditionalChecks.deidentify}
                        onChange={(e) =>
                          onChangeTask({
                            ...task,
                            conditionalChecks: {
                              ...task.conditionalChecks,
                              deidentify: e.target.checked,
                            },
                          })
                        }
                        className="rounded accent-[#5B49E0]"
                      />
                      <span>불필요한 식별정보 제거 완료 (연락처·계좌·고유번호 마스킹)</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={task.conditionalChecks.accessControl}
                        onChange={(e) =>
                          onChangeTask({
                            ...task,
                            conditionalChecks: {
                              ...task.conditionalChecks,
                              accessControl: e.target.checked,
                            },
                          })
                        }
                        className="rounded accent-[#5B49E0]"
                      />
                      <span>승인·권한 제한·접근 기록 설정 및 종료 시 권한 회수·삭제 예정</span>
                    </label>
                  </div>
                </div>
              )}

              {grade === '제외' && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-300 space-y-2">
                  <div className="flex items-center gap-2 text-red-900 text-sm font-bold">
                    <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
                    <span>제외 등급 · 업무 등록 차단됨</span>
                  </div>
                  <p className="text-xs text-red-800 leading-relaxed">
                    기밀·고위험 자료(설계도면, 원가, 미가공 개인정보)는 외부 다수 인력에게 분할 위탁할 수 없습니다.
                    사내 전담 인력으로 내부 처리하거나 기밀 정보를 완전히 분리한 뒤 다시 등록해 주세요.
                  </p>
                </div>
              )}

              {grade === '허용' && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>공개·저위험 자료로 분류되어 외부 시간 조합 위탁이 허용됩니다.</span>
                </div>
              )}

              <p className="text-xs text-slate-500">
                ※ AI는 위험 분류를 보조하고, 최종 판단은 관리자가 확인합니다. 가명처리만으로 외부 제공이 허용되는 것은 아닙니다.
              </p>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-[#1F2038]">4단계. 이용 요금 방식 및 최종 확인</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(
                [
                  {
                    id: 'per_case' as PricingPlan,
                    title: '건별 이용',
                    price: '25,000원 / 건',
                    desc: '월 고정비 없이 필요할 때마다 단건 결제 (인력 보수 별도)',
                  },
                  {
                    id: 'subscription' as PricingPlan,
                    title: '반복 이용 (월 정액형)',
                    price: '월 39,000원 + 건당 18,000원',
                    desc: '월 6건 이상 반복 의뢰 시 유리 (인력 보수 별도)',
                  },
                ] as const
              ).map((p) => {
                const active = task.pricingPlan === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onChangeTask({ ...task, pricingPlan: p.id })}
                    className={`p-5 rounded-2xl border text-left transition-colors space-y-2 ${
                      active
                        ? 'border-[#5B49E0] bg-[#F7F7FC]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-bold text-[#1F2038]">{p.title}</span>
                      {active && (
                        <span className="px-2.5 py-0.5 rounded-md bg-[#5B49E0] text-white text-xs font-semibold">
                          선택됨
                        </span>
                      )}
                    </div>
                    <p className="text-lg font-bold text-[#5B49E0] tabular-nums">{p.price}</p>
                    <p className="text-xs text-slate-600">{p.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-slate-500">업무명</p>
                <p className="text-sm font-bold text-[#1F2038] mt-0.5 truncate">{task.title}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">필요 인시 / 마감</p>
                <p className="text-sm font-bold text-[#1F2038] mt-0.5 tabular-nums">
                  {task.requiredHours}인시 · {formatShortDateKR(task.deadlineDate)} {task.deadlineHour}:00
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">요구 역량 / 예산</p>
                <p className="text-sm font-bold text-[#1F2038] mt-0.5 tabular-nums">
                  Lv.{task.minSkillLevel}+ · {formatKRW(task.budgetCap)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">자료 보안 등급</p>
                <div className="mt-0.5">
                  <SecurityGradeIndicator grade={grade} size="sm" />
                </div>
              </div>
            </div>

            {isBlocked && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-xs text-red-800 font-medium">
                자료 보안 분류가 [제외] 등급이므로 매칭 실행이 차단되었습니다. 3단계에서 자료 유형을 재확인해 주세요.
              </div>
            )}
          </div>
        )}

        {/* Step Navigation Buttons */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>이전 단계</span>
          </button>

          {step < 4 ? (
            <button
              type="button"
              disabled={Boolean(hoursWarning)}
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] disabled:bg-slate-300 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <span>다음 단계</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isBlocked || !canProceedConditional || Boolean(hoursWarning)}
              onClick={onCompleteRegistration}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <span>{task.requiredHours === 1 ? '1인시 단독 매칭 실행' : 'AI 시간 조합 매칭 실행'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
