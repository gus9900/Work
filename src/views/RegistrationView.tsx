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
  MapPin,
  Package,
  ClipboardCheck,
  Upload,
} from 'lucide-react';
import {
  DataSecurityType,
  DefectRecordMethod,
  OnsiteProductHandling,
  PackingMaterialOwner,
  PricingPlan,
  SkillLevelNum,
  Talent,
  TalentReview,
  TaskCategory,
  TaskRequest,
  TaskWorkType,
  VisitRegion,
  WorkMode,
} from '../types/iljogak';
import {
  addDaysISO,
  AVAILABLE_SKILLS,
  BASE_TODAY_DATE,
  DEFAULT_DEMO_TASK,
  formatShortDateKR,
  generate30DayDates,
  getCategoryForTaskType,
  getMetaForTaskType,
  getNextFridayISO,
  getTaxonomyForCategory,
  IMPOSSIBLE_DEADLINE_TASK,
  MULTI_DAY_DEMO_TASK,
  NIGHT_24H_DEMO_TASK,
  PACK_INSPECT_DEMO_TASK,
  SKILL_LEVEL_CRITERIA,
  SMALL_1H_DEMO_TASK,
  TASK_CATEGORIES,
  TASK_TITLE_EXAMPLES,
  TASK_WORK_TYPES,
} from '../data/mockData';
import { includesNightHours, runRuleBasedMatching } from '../utils/matchingEngine';
import {
  formatKRW,
  getSecurityGrade,
  SecurityGradeIndicator,
  SkillLevelBadge,
  TaskTypeBadge,
} from '../components/CommonUI';

function formatFullDeadlineDateKR(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(`${dateStr}T00:00:00Z`);
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  return `${y}년 ${m}월 ${d}일 (${dayNames[dt.getUTCDay()]})`;
}

function formatSingleLineDeadlineKR(dateStr: string, hour: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 ${String(hour).padStart(2, '0')}시 마감`;
}

interface RegistrationViewProps {
  task: TaskRequest;
  selectedCategory: TaskCategory | null;
  selectedTaskType: TaskWorkType | null;
  onChangeSelection: (next: {
    category: TaskCategory | null;
    taskType: TaskWorkType | null;
  }) => void;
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
  selectedCategory,
  selectedTaskType,
  onChangeSelection,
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
  const [categorySwitchNotice, setCategorySwitchNotice] = useState<boolean>(false);
  const [lockedTooltipType, setLockedTooltipType] = useState<TaskWorkType | null>(null);
  const [selectionValidationMsg, setSelectionValidationMsg] = useState<string | null>(null);

  const baseGrade = getSecurityGrade(task.dataType);
  const grade = task.isUnreleasedPrototypePhysical ? '제외' : baseGrade;
  const isBlocked = grade === '제외';

  const maxDate = addDaysISO(BASE_TODAY_DATE, 30);
  const tomorrowDate = addDaysISO(BASE_TODAY_DATE, 1);
  const fridayDate = getNextFridayISO(BASE_TODAY_DATE);

  const valid30Dates = useMemo(() => generate30DayDates(BASE_TODAY_DATE), []);
  const [selYear, selMonth, selDay] = task.deadlineDate.split('-').map(Number);

  const validYears = useMemo(
    () => Array.from(new Set(valid30Dates.map((d) => Number(d.split('-')[0])))),
    [valid30Dates]
  );
  const validMonths = useMemo(
    () =>
      Array.from(
        new Set(
          valid30Dates
            .filter((d) => Number(d.split('-')[0]) === selYear)
            .map((d) => Number(d.split('-')[1]))
        )
      ),
    [valid30Dates, selYear]
  );
  const validDays = useMemo(
    () =>
      valid30Dates
        .filter((d) => {
          const [yy, mm] = d.split('-').map(Number);
          return yy === selYear && mm === selMonth;
        })
        .map((d) => Number(d.split('-')[2])),
    [valid30Dates, selYear, selMonth]
  );

  const updateDeadlineYMD = (nextY: number, nextM: number, nextD: number) => {
    const candidate = `${nextY}-${String(nextM).padStart(2, '0')}-${String(nextD).padStart(2, '0')}`;
    const exact = valid30Dates.find((d) => d === candidate);
    const sameYM = valid30Dates.filter((d) => {
      const [yy, mm] = d.split('-').map(Number);
      return yy === nextY && mm === nextM;
    });
    const fallback = exact ?? sameYM[0] ?? valid30Dates.find((d) => Number(d.split('-')[0]) === nextY) ?? BASE_TODAY_DATE;
    setDateQuickMode('custom');
    onChangeTask({ ...task, deadlineDate: fallback });
  };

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
    type:
      | 'default'
      | 'small1h'
      | 'packinspect'
      | 'night24h'
      | 'multiday'
      | 'impossible'
      | 'confidential'
  ) => {
    setHoursWarning(null);
    setCategorySwitchNotice(false);
    setLockedTooltipType(null);
    setSelectionValidationMsg(null);
    if (type === 'default') {
      onChangeTask({ ...DEFAULT_DEMO_TASK });
      onChangeSelection({
        category: DEFAULT_DEMO_TASK.category,
        taskType: DEFAULT_DEMO_TASK.taskType,
      });
      setHoursInputRaw(String(DEFAULT_DEMO_TASK.requiredHours));
      setDateQuickMode('today');
      setStep(1);
    } else if (type === 'small1h') {
      onChangeTask({ ...SMALL_1H_DEMO_TASK });
      onChangeSelection({
        category: SMALL_1H_DEMO_TASK.category,
        taskType: SMALL_1H_DEMO_TASK.taskType,
      });
      setHoursInputRaw(String(SMALL_1H_DEMO_TASK.requiredHours));
      setDateQuickMode('today');
      setStep(2);
    } else if (type === 'packinspect') {
      onChangeTask({ ...PACK_INSPECT_DEMO_TASK });
      onChangeSelection({
        category: PACK_INSPECT_DEMO_TASK.category,
        taskType: PACK_INSPECT_DEMO_TASK.taskType,
      });
      setHoursInputRaw(String(PACK_INSPECT_DEMO_TASK.requiredHours));
      setDateQuickMode('tomorrow');
      setStep(1);
    } else if (type === 'night24h') {
      onChangeTask({ ...NIGHT_24H_DEMO_TASK });
      onChangeSelection({
        category: NIGHT_24H_DEMO_TASK.category,
        taskType: NIGHT_24H_DEMO_TASK.taskType,
      });
      setHoursInputRaw(String(NIGHT_24H_DEMO_TASK.requiredHours));
      setDateQuickMode('tomorrow');
      setStep(2);
    } else if (type === 'multiday') {
      onChangeTask({ ...MULTI_DAY_DEMO_TASK });
      onChangeSelection({
        category: MULTI_DAY_DEMO_TASK.category,
        taskType: MULTI_DAY_DEMO_TASK.taskType,
      });
      setHoursInputRaw(String(MULTI_DAY_DEMO_TASK.requiredHours));
      setDateQuickMode('custom');
      setStep(2);
    } else if (type === 'impossible') {
      onChangeTask({ ...IMPOSSIBLE_DEADLINE_TASK });
      onChangeSelection({
        category: IMPOSSIBLE_DEADLINE_TASK.category,
        taskType: IMPOSSIBLE_DEADLINE_TASK.taskType,
      });
      setHoursInputRaw(String(IMPOSSIBLE_DEADLINE_TASK.requiredHours));
      setDateQuickMode('today');
      setStep(2);
    } else {
      onChangeTask({
        ...DEFAULT_DEMO_TASK,
        title: '핵심 공정 CAD 설계도면 치수 정리 · 기밀',
        dataType: 'confidential',
      });
      onChangeSelection({
        category: DEFAULT_DEMO_TASK.category,
        taskType: DEFAULT_DEMO_TASK.taskType,
      });
      setHoursInputRaw(String(DEFAULT_DEMO_TASK.requiredHours));
      setStep(3);
    }
  };

  const handleTaskTypeChange = (nextType: TaskWorkType, overrideTitle?: string) => {
    const meta = getMetaForTaskType(nextType);
    const isOnsite = meta.workMode === '현장 방문';
    onChangeTask({
      ...task,
      ...(overrideTitle !== undefined ? { title: overrideTitle } : {}),
      category: meta.category,
      taskType: nextType,
      workMode: meta.workMode,
      isPackInspectBundle: false,
      requiredSkills: [...meta.defaultSkills],
      checklist: meta.defaultChecklist.map((label, idx) => ({
        id: `chk-type-${idx}`,
        label,
        checked: false,
      })),
      workRegion: isOnsite ? (task.workRegion ?? '김해') : task.workRegion,
      onsiteLocationDetail: isOnsite
        ? (task.onsiteLocationDetail ?? '김해시 주촌면 작업장 (상세 주소는 계약 확정 후 공개)')
        : task.onsiteLocationDetail,
      workEnvironment: isOnsite
        ? (task.workEnvironment ?? '실내 작업장 · 작업대/조명 구비')
        : task.workEnvironment,
      safetyGearProvided: isOnsite ? (task.safetyGearProvided ?? true) : task.safetyGearProvided,
      productHandling: isOnsite ? (task.productHandling ?? '일반') : task.productHandling,
      packagingQuantity:
        nextType === '포장' ? (task.packagingQuantity ?? 100) : task.packagingQuantity,
      packingMaterialOwner:
        nextType === '포장' ? (task.packingMaterialOwner ?? '기업 제공') : task.packingMaterialOwner,
      inspectionQuantity:
        nextType === '제품 검수' ? (task.inspectionQuantity ?? 150) : task.inspectionQuantity,
      inspectionCriteriaText:
        nextType === '제품 검수'
          ? (task.inspectionCriteriaText ?? '외관 스크래치·파손·라벨 누락·수량 일치 확인')
          : task.inspectionCriteriaText,
      defectRuleText:
        nextType === '제품 검수'
          ? (task.defectRuleText ?? '기준표 외관 훼손·수량 미달 시 불량 분리 기록')
          : task.defectRuleText,
      defectRecordMethod:
        nextType === '제품 검수' ? (task.defectRecordMethod ?? '사진 첨부') : task.defectRecordMethod,
    });
  };

  const handleSelectCategory = (cat: TaskCategory) => {
    const tax = getTaxonomyForCategory(cat);
    setLockedTooltipType(null);
    setSelectionValidationMsg(null);

    if (tax.subTypes.length === 1) {
      const onlyType = tax.subTypes[0];
      setCategorySwitchNotice(false);
      onChangeSelection({ category: cat, taskType: onlyType });
      handleTaskTypeChange(onlyType);
      return;
    }

    // Multiple sub-types (사무, 포장): keep existing only if it belongs to this new category
    if (selectedTaskType !== null && tax.subTypes.includes(selectedTaskType)) {
      setCategorySwitchNotice(false);
      onChangeSelection({ category: cat, taskType: selectedTaskType });
      return;
    }

    const hadIncompatibleSelection = selectedTaskType !== null;
    setCategorySwitchNotice(hadIncompatibleSelection);
    onChangeSelection({ category: cat, taskType: null });
    onChangeTask({
      ...task,
      category: cat,
      workMode: tax.defaultWorkMode,
      isPackInspectBundle: false,
      requiredSkills: [...tax.defaultSkills],
      checklist: tax.defaultChecklist.map((label, idx) => ({
        id: `chk-cat-${idx}`,
        label,
        checked: false,
      })),
    });
  };

  const handleSelectTaskType = (nextType: TaskWorkType, overrideTitle?: string) => {
    const allowed =
      selectedCategory === null || getCategoryForTaskType(nextType) === selectedCategory;
    if (!allowed) {
      setLockedTooltipType(nextType);
      return;
    }
    const meta = getMetaForTaskType(nextType);
    setCategorySwitchNotice(false);
    setLockedTooltipType(null);
    setSelectionValidationMsg(null);
    onChangeSelection({ category: meta.category, taskType: nextType });
    handleTaskTypeChange(nextType, overrideTitle);
  };

  const handleSelectExampleChip = (ex: (typeof TASK_TITLE_EXAMPLES)[number]) => {
    setCategorySwitchNotice(false);
    setLockedTooltipType(null);
    setSelectionValidationMsg(null);
    onChangeSelection({ category: ex.category, taskType: ex.taskType });
    handleTaskTypeChange(ex.taskType, ex.title);
  };

  const handleResetCategorySelection = () => {
    setCategorySwitchNotice(false);
    setLockedTooltipType(null);
    setSelectionValidationMsg(null);
    onChangeSelection({ category: null, taskType: null });
  };

  const handleStepChange = (targetStep: number) => {
    if (targetStep > 1 && (selectedCategory === null || selectedTaskType === null)) {
      setSelectionValidationMsg(
        categorySwitchNotice
          ? '스토어 대분류가 바뀌어 업무 유형을 다시 선택해 주세요.'
          : '스토어 대분류와 업무 유형을 먼저 선택해 주세요.'
      );
      setStep(1);
      return;
    }
    setSelectionValidationMsg(null);
    setStep(targetStep);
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
            1인시 소규모 단건부터 40인시 다일 분할, 현장 방문(포장·제품 검수)까지 입력합니다.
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
            onClick={() => loadScenario('packinspect')}
            className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-xs font-bold text-amber-900 whitespace-nowrap"
          >
            포장+검수 6인시 현장
          </button>
          <button
            type="button"
            onClick={() => loadScenario('night24h')}
            className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-xs font-bold text-[#4B3AD0] whitespace-nowrap"
          >
            야간·새벽 22–06시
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
            마감 불가 · 13시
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
                onClick={() => handleStepChange(s.num)}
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#1F2038]">1단계. 업무 범위 및 분량 입력</h3>
              <div className="flex items-center gap-1.5 flex-wrap">
                {selectedCategory && selectedTaskType ? (
                  <>
                    <TaskTypeBadge
                      category={selectedCategory}
                      taskType={selectedTaskType}
                      workMode={task.workMode}
                      compact
                    />
                    {task.isPackInspectBundle && (
                      <TaskTypeBadge category="포장" taskType="제품 검수" compact />
                    )}
                  </>
                ) : (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
                    {selectedCategory
                      ? `${selectedCategory} · 업무 유형 선택 대기`
                      : '스토어 대분류·업무 유형 선택 전'}
                  </span>
                )}
              </div>
            </div>

            {/* ① 업무명 (최상단 + 회색 예시 ex: ~ 및 클릭 가능 예시 칩) */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600">업무명</label>
              <input
                type="text"
                value={task.title}
                onChange={(e) => onChangeTask({ ...task, title: e.target.value })}
                placeholder="ex: 공개 제품 자료 정리 100건"
                className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-medium text-[#1F2038] placeholder:text-slate-400"
              />
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {TASK_TITLE_EXAMPLES.map((ex) => (
                  <button
                    key={ex.label}
                    type="button"
                    onClick={() => handleSelectExampleChip(ex)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[11px] font-medium text-slate-600 transition-colors whitespace-nowrap"
                  >
                    {ex.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ② 스토어 대분류 (4개, 단일 선택, 괄호 없이 표기) */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-600">스토어 대분류</label>
                {selectedCategory !== null && (
                  <button
                    type="button"
                    onClick={handleResetCategorySelection}
                    className="text-[11px] font-semibold text-slate-500 hover:text-[#5B49E0] underline whitespace-nowrap"
                  >
                    선택 초기화
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {TASK_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectCategory(cat)}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#1F2038] border-[#1F2038] text-[#D9F98F]'
                          : 'bg-[#F7F7FC] border-slate-200 text-[#1F2038] hover:border-[#5B49E0]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ③ 업무 유형 (6개, 대분류 종속 잠금 + 단일 유형 자동 선택 + 툴팁 안내) */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-600">업무 유형</label>
                <span className="text-[11px] text-slate-500">
                  {selectedCategory === null
                    ? '유형을 먼저 고르면 해당 스토어 대분류가 자동 선택됩니다'
                    : getTaxonomyForCategory(selectedCategory).subTypes.length === 1
                      ? `${selectedCategory} 대분류는 단일 유형이 자동 선택됩니다`
                      : `${selectedCategory} 대분류에서 세부 업무 유형을 선택해 주세요`}
                </span>
              </div>

              {categorySwitchNotice && (
                <div
                  role="status"
                  className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900 flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>스토어 대분류가 바뀌어 업무 유형을 다시 선택해 주세요</span>
                </div>
              )}

              <div
                className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
                onMouseLeave={() => setLockedTooltipType(null)}
              >
                {TASK_WORK_TYPES.map((t) => {
                  const active = selectedTaskType === t;
                  const belongsToCat =
                    selectedCategory === null || getCategoryForTaskType(t) === selectedCategory;
                  const isLocked = !belongsToCat;
                  const showTooltip = isLocked && lockedTooltipType === t;
                  return (
                    <div key={t} className="relative">
                      <button
                        type="button"
                        aria-disabled={isLocked}
                        aria-pressed={active}
                        title={
                          isLocked
                            ? '다른 업무 유형을 선택하려면 스토어 대분류를 먼저 바꿔 주세요'
                            : undefined
                        }
                        onMouseEnter={() => {
                          if (isLocked) setLockedTooltipType(t);
                          else setLockedTooltipType(null);
                        }}
                        onFocus={() => {
                          if (isLocked) setLockedTooltipType(t);
                        }}
                        onBlur={() => {
                          if (lockedTooltipType === t) setLockedTooltipType(null);
                        }}
                        onClick={() => {
                          if (isLocked) {
                            setLockedTooltipType(t);
                            return;
                          }
                          handleSelectTaskType(t);
                        }}
                        className={`w-full px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                            : isLocked
                              ? 'bg-slate-100 border-slate-200 text-slate-400 opacity-45 cursor-not-allowed'
                              : selectedCategory !== null
                                ? 'bg-indigo-50/70 border-[#8B7FFB]/60 text-[#1F2038] hover:border-[#5B49E0]'
                                : 'bg-[#F7F7FC] border-slate-200 text-[#1F2038] hover:border-[#5B49E0]'
                        }`}
                      >
                        {t}
                      </button>

                      {showTooltip && (
                        <div
                          role="tooltip"
                          className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-30 w-56 px-3 py-2 rounded-xl bg-[#1F2038] text-[#F7F7FC] text-[11px] font-medium leading-snug shadow-lg pointer-events-none text-center"
                        >
                          다른 업무 유형을 선택하려면 스토어 대분류를 먼저 바꿔 주세요
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {lockedTooltipType && (
                <p className="text-[11px] font-medium text-slate-500">
                  다른 업무 유형을 선택하려면 스토어 대분류를 먼저 바꿔 주세요
                </p>
              )}

              {selectionValidationMsg && (
                <p className="text-xs font-bold text-red-600">{selectionValidationMsg}</p>
              )}
            </div>

            {/* ④ 업무 범위 · 분량 · 필요 인시 · 예산 상한 */}
            <div className="space-y-4">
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-[#1F2038] whitespace-nowrap">
                      필요 인시
                    </label>
                    <span className="text-[11px] font-semibold text-[#5B49E0]">
                      최소 1인시 ~ 최대 40인시
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => applyHours(task.requiredHours - 1)}
                      className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:border-[#5B49E0] flex items-center justify-center text-[#1F2038]"
                      aria-label="필요 인시 1시간 줄이기"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      min={1}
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
                      className="w-24 text-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-base font-bold text-[#5B49E0] tabular-nums"
                    />
                    <span className="text-sm font-bold text-[#1F2038] whitespace-nowrap">인시</span>
                    <button
                      type="button"
                      onClick={() => applyHours(task.requiredHours + 1)}
                      className="w-9 h-9 rounded-xl bg-white border border-slate-200 hover:border-[#5B49E0] flex items-center justify-center text-[#1F2038]"
                      aria-label="필요 인시 1시간 늘리기"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-bold text-[#1F2038] whitespace-nowrap">
                      인력 보수 예산 상한
                    </label>
                    <span className="text-[11px] text-slate-500">플랫폼 이용료 별도</span>
                  </div>
                  <input
                    type="number"
                    step={10000}
                    min={20000}
                    value={task.budgetCap}
                    onChange={(e) =>
                      onChangeTask({ ...task, budgetCap: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#1F2038] tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* ⑤ 수행 방식 + 포장·검수 묶음 */}
            <div className="p-4 rounded-2xl bg-[#F7F7FC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="block text-xs font-bold text-[#1F2038]">수행 방식</span>
                <div className="inline-flex p-1 bg-white border border-slate-200 rounded-xl">
                  {(['원격', '현장 방문'] as WorkMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        onChangeTask({
                          ...task,
                          workMode: mode,
                          workRegion: mode === '현장 방문' ? (task.workRegion ?? '김해') : task.workRegion,
                        })
                      }
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        task.workMode === mode
                          ? 'bg-[#5B49E0] text-white'
                          : 'text-slate-600 hover:text-[#1F2038]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {(task.taskType === '포장' || task.taskType === '제품 검수') && (
                <label className="inline-flex items-center gap-2 text-xs font-bold text-[#5B49E0] cursor-pointer bg-white px-3.5 py-2 rounded-xl border border-[#8B7FFB]/40">
                  <input
                    type="checkbox"
                    checked={Boolean(task.isPackInspectBundle)}
                    onChange={(e) =>
                      onChangeTask({ ...task, isPackInspectBundle: e.target.checked })
                    }
                    className="rounded accent-[#5B49E0]"
                  />
                  <span>포장 + 별도 인력 교차 검수 묶음 적용</span>
                </label>
              )}
            </div>

            {/* Conditional Onsite Section */}
            {task.workMode === '현장 방문' && (
              <div className="p-5 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#1F2038]">
                    <MapPin className="w-4 h-4 text-[#5B49E0]" />
                    <span>현장 방문 근무 조건 · 안전수칙 입력</span>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-900">
                    상세 주소는 계약 확정 후 공개됩니다
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-700">방문 지역</span>
                    <select
                      value={task.workRegion ?? '김해'}
                      onChange={(e) =>
                        onChangeTask({ ...task, workRegion: e.target.value as VisitRegion })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#1F2038]"
                    >
                      <option value="김해">김해</option>
                      <option value="창원">창원</option>
                      <option value="양산">양산</option>
                    </select>
                  </label>

                  <label className="space-y-1 sm:col-span-2">
                    <span className="block font-semibold text-slate-700">근무 장소 · 시·군 또는 읍·면</span>
                    <input
                      type="text"
                      value={task.onsiteLocationDetail ?? ''}
                      onChange={(e) =>
                        onChangeTask({ ...task, onsiteLocationDetail: e.target.value })
                      }
                      placeholder="예: 김해시 주촌면 일반 작업장"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#1F2038]"
                    />
                  </label>

                  <label className="space-y-1 sm:col-span-2">
                    <span className="block font-semibold text-slate-700">작업 환경</span>
                    <input
                      type="text"
                      value={task.workEnvironment ?? ''}
                      onChange={(e) =>
                        onChangeTask({ ...task, workEnvironment: e.target.value })
                      }
                      placeholder="예: 실내 포장실 · 작업대/조명 구비 · 상온"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#1F2038]"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-700">취급 제품 특성</span>
                    <select
                      value={task.productHandling ?? '일반'}
                      onChange={(e) =>
                        onChangeTask({
                          ...task,
                          productHandling: e.target.value as OnsiteProductHandling,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#1F2038]"
                    >
                      <option value="일반">일반 제품</option>
                      <option value="파손 주의">파손 주의 제품</option>
                      <option value="식품·위생 관련">식품·위생 관련</option>
                    </select>
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F2038] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={task.safetyGearProvided !== false}
                      onChange={(e) =>
                        onChangeTask({ ...task, safetyGearProvided: e.target.checked })
                      }
                      className="rounded accent-[#5B49E0]"
                    />
                    <span>보호장비 · 면장갑 및 안전수칙 안내문 기업 현장 제공 확인</span>
                  </label>
                  <span className="text-[11px] text-slate-600">
                    ※ 위험물·화약류·초고가 귀중품 등은 현장 위탁이 제한됩니다.
                  </span>
                </div>

                {task.productHandling === '식품·위생 관련' && (
                  <div className="p-3 rounded-xl bg-amber-100 border border-amber-300 text-xs text-amber-950 font-semibold">
                    위생·인허가 관련 확인 필요: 식품·위생 관련 품목은 보건증·위생복장·작업장 인허가 기준을 사전 확인해 주세요.
                  </div>
                )}
              </div>
            )}

            {/* Conditional Packaging Inputs */}
            {(task.taskType === '포장' || task.isPackInspectBundle) && (
              <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1F2038]">
                  <Package className="w-4 h-4 text-[#5B49E0]" />
                  <span>포장 업무 전용 설정</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-600">포장 수량</span>
                    <input
                      type="number"
                      min={1}
                      value={task.packagingQuantity ?? 100}
                      onChange={(e) =>
                        onChangeTask({
                          ...task,
                          packagingQuantity: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-[#1F2038] tabular-nums"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-600">포장재 제공 주체</span>
                    <select
                      value={task.packingMaterialOwner ?? '기업 제공'}
                      onChange={(e) =>
                        onChangeTask({
                          ...task,
                          packingMaterialOwner: e.target.value as PackingMaterialOwner,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#1F2038]"
                    >
                      <option value="기업 제공">기업 현장 제공</option>
                      <option value="별도 협의">별도 협의</option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-600">
                      포장 규격·방법 안내 파일 · 파일명 기록
                    </span>
                    <label className="flex items-center justify-center gap-1.5 w-full rounded-xl border border-slate-200 bg-white hover:border-[#5B49E0] px-3 py-2 font-semibold text-[#1F2038] cursor-pointer truncate">
                      <Upload className="w-3.5 h-3.5 text-[#5B49E0] shrink-0" />
                      <span className="truncate">
                        {task.packagingGuideFileName || '안내 파일 선택'}
                      </span>
                      <input
                        type="file"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            onChangeTask({ ...task, packagingGuideFileName: f.name });
                          }
                        }}
                      />
                    </label>
                  </label>
                </div>
              </div>
            )}

            {/* Conditional Inspection Inputs */}
            {(task.taskType === '제품 검수' || task.isPackInspectBundle) && (
              <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1F2038]">
                  <ClipboardCheck className="w-4 h-4 text-[#5B49E0]" />
                  <span>제품 검수 전용 설정</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-600">검수 수량</span>
                    <input
                      type="number"
                      min={1}
                      value={task.inspectionQuantity ?? 120}
                      onChange={(e) =>
                        onChangeTask({
                          ...task,
                          inspectionQuantity: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-[#1F2038] tabular-nums"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-600">불량 기록 방식</span>
                    <select
                      value={task.defectRecordMethod ?? '사진 첨부'}
                      onChange={(e) =>
                        onChangeTask({
                          ...task,
                          defectRecordMethod: e.target.value as DefectRecordMethod,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#1F2038]"
                    >
                      <option value="사진 첨부">사진 첨부</option>
                      <option value="체크 기록">체크 기록</option>
                    </select>
                  </label>

                  <label className="space-y-1 sm:col-span-3">
                    <span className="block font-semibold text-slate-600">검수 기준표</span>
                    <input
                      type="text"
                      value={task.inspectionCriteriaText ?? ''}
                      onChange={(e) =>
                        onChangeTask({ ...task, inspectionCriteriaText: e.target.value })
                      }
                      placeholder="예: 외관 스크래치·찍힘·오염·라벨 일치 및 수량 확인"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#1F2038]"
                    />
                  </label>

                  <label className="space-y-1 sm:col-span-3">
                    <span className="block font-semibold text-slate-600">불량 판정 기준</span>
                    <input
                      type="text"
                      value={task.defectRuleText ?? ''}
                      onChange={(e) =>
                        onChangeTask({ ...task, defectRuleText: e.target.value })
                      }
                      placeholder="예: 스크래치 3mm 이상 또는 바코드 훼손 시 불량 분리"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#1F2038]"
                    />
                  </label>
                </div>
              </div>
            )}

            <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-600">현재 선택된 자료 보안 등급</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  3단계 조건 확인에서 자료 유형 및 미공개 시제품 노출 여부를 상세히 점검합니다.
                </p>
              </div>
              <SecurityGradeIndicator grade={grade} size="md" />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-[#1F2038]">
              2단계. 필요 인시 · 마감 날짜 및 시각 · 역량 레벨 설정
            </h3>

            {/* 1. Required Hours + Budget Cap */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#1F2038]">
                    필요 인시 · 1인시부터 40인시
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
                  인력 보수 예산 상한 · 이용료 별도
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

            {/* 2. Deadline Year / Month / Day / Hour + Time Window */}
            <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#5B49E0]" />
                  <h4 className="text-sm font-bold text-[#1F2038]">마감 날짜 및 작업 가능 시간대 · 30일 이내</h4>
                </div>
                <span className="px-3 py-1 rounded-lg bg-[#1F2038] text-[#D9F98F] text-xs font-bold tabular-nums whitespace-nowrap">
                  {formatSingleLineDeadlineKR(task.deadlineDate, task.deadlineHour)}
                </span>
              </div>

              {/* Quick Date Buttons + Korean day-of-week preview */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'today' as const, label: '오늘', date: BASE_TODAY_DATE },
                    { id: 'tomorrow' as const, label: '내일', date: tomorrowDate },
                    { id: 'friday' as const, label: '이번 주 금요일', date: fridayDate },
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
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                            : 'bg-[#F7F7FC] border-slate-200 text-slate-700 hover:border-[#5B49E0]'
                        }`}
                      >
                        {q.label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-bold text-[#5B49E0] tabular-nums whitespace-nowrap">
                  선택 날짜: {formatFullDeadlineDateKR(task.deadlineDate)}
                </span>
              </div>

              {/* Individual Year / Month / Day / Hour (00-23) Selectors */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-slate-600">마감 연도</span>
                  <select
                    value={selYear}
                    onChange={(e) =>
                      updateDeadlineYMD(Number(e.target.value), selMonth, selDay)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs font-semibold text-[#1F2038] tabular-nums"
                  >
                    {validYears.map((y) => (
                      <option key={y} value={y}>
                        {y}년
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-slate-600">마감 월</span>
                  <select
                    value={selMonth}
                    onChange={(e) =>
                      updateDeadlineYMD(selYear, Number(e.target.value), selDay)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs font-semibold text-[#1F2038] tabular-nums"
                  >
                    {validMonths.map((m) => (
                      <option key={m} value={m}>
                        {m}월
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-slate-600">마감 일</span>
                  <select
                    value={selDay}
                    onChange={(e) =>
                      updateDeadlineYMD(selYear, selMonth, Number(e.target.value))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs font-semibold text-[#1F2038] tabular-nums"
                  >
                    {validDays.map((d) => (
                      <option key={d} value={d}>
                        {d}일
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-slate-600">마감 시각</span>
                  <select
                    value={task.deadlineHour >= 24 ? 23 : task.deadlineHour}
                    onChange={(e) =>
                      onChangeTask({ ...task, deadlineHour: Number(e.target.value) })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs font-semibold text-[#1F2038] tabular-nums"
                  >
                    {Array.from({ length: 24 }, (_, h) => h).map((h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, '0')}시 마감
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Quick Work Window Presets (24h / Day / Night) */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-semibold text-slate-500">작업 가능 시간대 빠른 설정:</span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeTask({ ...task, workStartHour: 0, workEndHour: 24 })
                  }
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                    task.workStartHour === 0 && task.workEndHour === 24
                      ? 'bg-[#1F2038] border-[#1F2038] text-[#D9F98F]'
                      : 'bg-[#F7F7FC] border-slate-200 text-slate-700 hover:border-[#5B49E0]'
                  }`}
                >
                  24시간 전체
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeTask({ ...task, workStartHour: 9, workEndHour: 18 })
                  }
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                    task.workStartHour === 9 && task.workEndHour === 18
                      ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                      : 'bg-[#F7F7FC] border-slate-200 text-slate-700 hover:border-[#5B49E0]'
                  }`}
                >
                  주간 09–18시
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeTask({ ...task, workStartHour: 22, workEndHour: 6 })
                  }
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                    task.workStartHour === 22 && task.workEndHour === 6
                      ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                      : 'bg-[#F7F7FC] border-slate-200 text-slate-700 hover:border-[#5B49E0]'
                  }`}
                >
                  야간·새벽 22–06시
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-slate-600">작업 시작 허용</span>
                  <select
                    value={task.workStartHour}
                    onChange={(e) => {
                      const nextStart = Number(e.target.value);
                      onChangeTask({
                        ...task,
                        workStartHour: nextStart,
                        workEndHour:
                          nextStart === task.workEndHour
                            ? nextStart === 23
                              ? 24
                              : nextStart + 1
                            : task.workEndHour,
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs font-semibold text-[#1F2038] tabular-nums"
                  >
                    {Array.from({ length: 24 }, (_, h) => h).map((h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, '0')}시부터
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="block font-semibold text-slate-600">일일 작업 종료 허용</span>
                  <select
                    value={task.workEndHour}
                    onChange={(e) => {
                      const nextEnd = Number(e.target.value);
                      onChangeTask({
                        ...task,
                        workEndHour: nextEnd,
                        workStartHour:
                          nextEnd === task.workStartHour
                            ? nextEnd === 24
                              ? 0
                              : nextEnd - 1
                            : task.workStartHour,
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs font-semibold text-[#1F2038] tabular-nums"
                  >
                    {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
                      <option key={h} value={h}>
                        {String(h).padStart(2, '0')}시까지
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
                  <span>주말 · 토·일 작업 포함</span>
                </label>
              </div>

              {includesNightHours(task.workStartHour, task.workEndHour) && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">야간 근무 관련 법정 요건 확인 필요</p>
                    <p className="mt-0.5 leading-relaxed">
                      선택하신 작업 가능 시간대(
                      {String(task.workStartHour).padStart(2, '0')}:00–
                      {String(task.workEndHour).padStart(2, '0')}:00)에 야간·새벽 구간(22:00–06:00)이
                      포함되어 있습니다. 시간제 근로형 계약 시 야간근로 가산수당·휴게시간 등 법정 요건을 확인해 주세요.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* 3. Required Skills & Min Skill Level */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 space-y-2.5">
                <label className="block text-xs font-semibold text-slate-600">
                  필수 역량 선택 · 매칭 필터 기준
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
                    요구 직무 역량 레벨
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
                완료 조건 체크리스트 · 검수 단계 자동 연동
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
                      title: '공개 자료 · 저위험',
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
                      <span>적법한 처리 근거 확인 · 위탁 범위 및 내부 승인 완료</span>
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
                      <span>불필요한 식별정보 제거 완료 · 연락처·계좌·고유번호 마스킹</span>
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

              {/* Physical Prototype Exposure Check for Onsite/Product Inspection */}
              <label className="flex items-start gap-2.5 p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 text-xs text-[#1F2038] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(task.isUnreleasedPrototypePhysical)}
                  onChange={(e) =>
                    onChangeTask({
                      ...task,
                      isUnreleasedPrototypePhysical: e.target.checked,
                    })
                  }
                  className="mt-0.5 rounded accent-[#5B49E0]"
                />
                <span>
                  <strong>미공개 시제품·핵심 제조기술 실물 노출 여부</strong>
                  <span className="block text-slate-500 mt-0.5">
                    외부 공개 전 시제품·핵심 공정 부품의 실물 노출이 필요한 경우 자동으로 [제외] 등급으로 차단됩니다.
                  </span>
                </span>
              </label>

              {grade === '제외' && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-300 space-y-2">
                  <div className="flex items-center gap-2 text-red-900 text-sm font-bold">
                    <ShieldAlert className="w-5 h-5 text-red-600 shrink-0" />
                    <span>제외 등급 · 업무 등록 차단됨</span>
                  </div>
                  <p className="text-xs text-red-800 leading-relaxed">
                    {task.isUnreleasedPrototypePhysical
                      ? '미공개 시제품·핵심 기술 노출이 포함된 현장 검수·포장은 외부 위탁 제외 등급입니다. 사내 전담 인력으로 처리해 주세요.'
                      : '기밀·고위험 자료(설계도면, 원가, 미가공 개인정보)는 외부 다수 인력에게 분할 위탁할 수 없습니다. 사내 전담 인력으로 내부 처리하거나 기밀 정보를 완전히 분리한 뒤 다시 등록해 주세요.'}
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
                    title: '반복 이용 · 월 정액형',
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
                <p className="text-xs text-slate-500">업무명 · 수행 방식</p>
                <p className="text-sm font-bold text-[#1F2038] mt-0.5 truncate">{task.title}</p>
                <p className="text-[11px] font-semibold text-[#5B49E0] mt-0.5">
                  {task.workMode}
                  {task.workMode === '현장 방문' && task.workRegion ? ` (${task.workRegion})` : ''}
                </p>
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
              onClick={() => handleStepChange(Math.min(4, step + 1))}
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
