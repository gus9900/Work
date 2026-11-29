import React, { useState } from 'react';
import {
  Check,
  Plus,
  Trash2,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { DataSecurityType, PricingPlan, TaskRequest, TaskWorkType } from '../types/iljogak';
import {
  AVAILABLE_SKILLS,
  DEFAULT_DEMO_TASK,
  IMPOSSIBLE_DEADLINE_TASK,
  TASK_WORK_TYPES,
} from '../data/mockData';
import { formatKRW, getSecurityGrade, SecurityGradeIndicator } from '../components/CommonUI';

interface RegistrationViewProps {
  task: TaskRequest;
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
  onChangeTask,
  onCompleteRegistration,
}) => {
  const [step, setStep] = useState<number>(1);
  const [newCheckItem, setNewCheckItem] = useState('');

  const grade = getSecurityGrade(task.dataType);
  const isBlocked = grade === '제외';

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

  const loadScenario = (type: 'default' | 'impossible' | 'confidential') => {
    if (type === 'default') {
      onChangeTask({ ...DEFAULT_DEMO_TASK });
      setStep(1);
    } else if (type === 'impossible') {
      onChangeTask({ ...IMPOSSIBLE_DEADLINE_TASK });
      setStep(2);
    } else {
      onChangeTask({
        ...DEFAULT_DEMO_TASK,
        title: '핵심 공정 CAD 설계도면 치수 정리 (기밀)',
        dataType: 'confidential',
      });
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
      {/* Header & Quick Demo Presets */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2038]">업무 단위 등록 (4단계)</h2>
          <p className="text-sm text-slate-600 mt-1">
            채용 공고가 아닌 명확한 업무 범위, 필요 인시, 완료 조건 체크리스트, 자료 보안 등급을 입력합니다.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => loadScenario('default')}
            className="px-3 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
          >
            기본 시나리오 (8인시·18시 마감)
          </button>
          <button
            type="button"
            onClick={() => loadScenario('impossible')}
            className="px-3 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
          >
            마감 불가 테스트 (13시 마감)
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
            <p className="text-xs text-slate-500">
              ※ 선택한 업무 유형({task.taskType})이 매칭 점수의 유사 업무 평판과 인재 평판 화면의 "유사 업무 평가" 필터에 반영됩니다.
            </p>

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

            {/* Data Type Quick Preview */}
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
            <h3 className="text-base font-bold text-[#1F2038]">2단계. 필요 인시 · 마감 · 필수 역량 설정</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">
                  필요 인시 (총 투입 시간)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={2}
                    max={12}
                    value={task.requiredHours}
                    onChange={(e) =>
                      onChangeTask({ ...task, requiredHours: Number(e.target.value) })
                    }
                    className="flex-1 accent-[#5B49E0]"
                  />
                  <span className="text-base font-bold text-[#5B49E0] tabular-nums w-14 text-right">
                    {task.requiredHours}인시
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">
                  희망 마감 시각 (당일 기준)
                </label>
                <select
                  value={task.deadlineHour}
                  onChange={(e) =>
                    onChangeTask({ ...task, deadlineHour: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-medium text-[#1F2038] tabular-nums"
                >
                  {[12, 13, 14, 15, 16, 17, 18, 19, 20].map((h) => (
                    <option key={h} value={h}>
                      당일 {h}:00 마감
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-600">
                  인력 보수 예산 상한 (이용료 별도)
                </label>
                <input
                  type="number"
                  step={10000}
                  min={50000}
                  value={task.budgetCap}
                  onChange={(e) =>
                    onChangeTask({ ...task, budgetCap: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-semibold text-[#1F2038] tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-2.5">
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
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-[#1F2038]">
              3단계. 완료 조건 체크리스트 및 자료 보안 분류
            </h3>

            {/* Completion Checklist */}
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

            {/* Data Security Classification (§5-4 & §5-9) */}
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

              {/* Conditional Checklist */}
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

              {/* Confidential Block Banner */}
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
                  {task.requiredHours}인시 · {task.deadlineHour}:00
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">예산 상한</p>
                <p className="text-sm font-bold text-[#1F2038] mt-0.5 tabular-nums">
                  {formatKRW(task.budgetCap)}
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
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <span>다음 단계</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isBlocked || !canProceedConditional}
              onClick={onCompleteRegistration}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <span>AI 시간 조합 매칭 실행</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
