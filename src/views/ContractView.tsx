import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Scale,
  Clock,
  Info,
  ArrowRight,
  FileSignature,
  FileText,
  History,
  Lock,
  MapPin,
} from 'lucide-react';
import {
  AssignedMember,
  ContractState,
  ContractType,
  TaskRequest,
} from '../types/iljogak';
import { formatShortDateKR } from '../data/mockData';
import { includesNightHours } from '../utils/matchingEngine';
import { formatKRW, TaskTypeBadge } from '../components/CommonUI';
import { SignaturePad } from '../components/SignaturePad';

interface ContractViewProps {
  task: TaskRequest;
  assignedMembers: AssignedMember[];
  contractType: ContractType;
  onChangeContractType: (type: ContractType) => void;
  contractState: ContractState;
  onCompanySign: (dataUrl: string) => void;
  onConfirmAndGoToManagement: () => void;
}

export const ContractView: React.FC<ContractViewProps> = ({
  task,
  assignedMembers,
  contractType,
  onChangeContractType,
  contractState,
  onCompanySign,
  onConfirmAndGoToManagement,
}) => {
  // 4 Substance Check Questions
  const [directSupervision, setDirectSupervision] = useState<'yes' | 'no'>('no');
  const [fixedTimePlace, setFixedTimePlace] = useState<'yes' | 'no'>(
    task.workMode === '현장 방문' ? 'yes' : 'no'
  );
  const [companyTools, setCompanyTools] = useState<'yes' | 'no'>('no');
  const [allowSubstitute, setAllowSubstitute] = useState<'yes' | 'no'>('yes');

  // Toggleable simulation for recurring task detection
  const [isRecurringMonthly, setIsRecurringMonthly] = useState<boolean>(false);

  // Checklist acknowledgments
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    c1: true,
    c2: true,
    c3: true,
    night1: true,
    onsite1: true,
    onsite2: true,
    onsite3: true,
    onsite4: true,
  });

  // Contract Preview Confirmation (§5-8)
  const [contractReadConfirmed, setContractReadConfirmed] = useState<boolean>(false);
  const [showReadOnlyView, setShowReadOnlyView] = useState<boolean>(false);

  // Substance determination
  const employmentSignals =
    (directSupervision === 'yes' ? 1 : 0) +
    (fixedTimePlace === 'yes' ? 1 : 0) +
    (companyTools === 'yes' ? 1 : 0) +
    (allowSubstitute === 'no' ? 1 : 0);

  const detectedSubstance: ContractType = employmentSignals >= 2 ? 'part_time' : 'independent';
  const hasMismatch = detectedSubstance !== contractType;

  // Recommended pay range based on hours & difficulty
  const hourlyBase = task.requiredSkills.length >= 3 ? 18500 : 17000;
  const recMin = task.requiredHours * hourlyBase;
  const recMax = task.requiredHours * (hourlyBase + 3500);
  const totalPay = assignedMembers.reduce((s, m) => s + m.estimatedPay, 0);

  const baseInspectionItems =
    contractType === 'part_time'
      ? [
          { id: 'c1', label: '법정 최저임금 이상 시급 책정 여부 (확인 필요)' },
          { id: 'c2', label: '소정근로시간 기록 및 주 15시간 이상 시 주휴수당·4대보험 적용 요건 점검 항목' },
          { id: 'c3', label: '근무 시간·장소·지휘 범위 서면 명시 확인 필요' },
        ]
      : [
          { id: 'c1', label: '업무 범위, 결과물 규격, 보수 총액, 지급일 및 검수 기준 명시 (점검 항목)' },
          { id: 'c2', label: '일방적 과업 변경 금지 및 부당 보수 차감 방지 조항 확인 필요' },
          { id: 'c3', label: '검수 이의 제기 및 분쟁 조정 절차 안내 포함 여부 점검 항목' },
        ];

  const hasNightHours = includesNightHours(task.workStartHour, task.workEndHour);

  const nightChecklistItems = hasNightHours
    ? [
        {
          id: 'night1',
          label: '[야간 점검] 22:00–06:00 야간·새벽 시간 포함 — 야간 근무 관련 법정 요건 확인 필요',
        },
      ]
    : [];

  const onsiteChecklistItems =
    task.workMode === '현장 방문'
      ? [
          { id: 'onsite1', label: '[현장 필수] 안전수칙 사전 안내 및 작업 환경 확인 완료' },
          { id: 'onsite2', label: '[현장 필수] 작업 중 사고 발생 시 처리 절차·비상 연락망 안내' },
          {
            id: 'onsite3',
            label: `[현장 필수] 보호장비(장갑·안전화 등) 제공 주체 명시 (${task.safetyGearProvided !== false ? '기업 제공' : '사전 협의'})`,
          },
          { id: 'onsite4', label: '[현장 필수] 제품 파손·분실 책임 기준 사전 합의 (과도한 전액 배상 전가 금지)' },
        ]
      : [];

  const inspectionItems = [
    ...baseInspectionItems,
    ...nightChecklistItems,
    ...onsiteChecklistItems,
  ];

  const totalRecentHours = assignedMembers.reduce(
    (sum, m) => sum + m.talent.recentHoursWithDemoCompany,
    0
  );
  const showLongTermNotice = isRecurringMonthly || totalRecentHours >= 24;

  const isCompanySigned = Boolean(contractState.companySignature);
  const isTalentSigned = Boolean(contractState.talentSignature);

  const flowSteps = [
    { label: '계약 유형 선택', done: true },
    { label: '점검 항목 확인', done: Object.values(checkedItems).some(Boolean) },
    { label: '계약서 확인', done: contractReadConfirmed || isCompanySigned },
    { label: '기업 전자서명', done: isCompanySigned },
    { label: '인재 서명/대기', done: isTalentSigned },
    { label: '계약서 등록', done: contractState.registered },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Flow Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#1F2038]">근로조건 점검 및 전자서명</h2>
            <p className="text-sm text-slate-600 mt-1">
              계약 실질 판별 후 계약 내용을 확인하고 전자서명 패드로 서명을 완료해야 계약서 등록이 가능합니다.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-semibold text-[#5B49E0] bg-[#F7F7FC] border border-slate-200 px-3 py-1.5 rounded-xl whitespace-nowrap tabular-nums">
              문서 버전 {contractState.version}
            </span>
            <span className="text-xs font-semibold text-slate-600 bg-[#F7F7FC] border border-slate-200 px-3 py-1.5 rounded-xl whitespace-nowrap">
              {task.title} ({task.requiredHours}인시)
            </span>
          </div>
        </div>

        {/* 6-step contract + e-signature progress */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-slate-100">
          {flowSteps.map((s, i) => (
            <div
              key={s.label}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                s.done
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-[#F7F7FC] border-slate-200 text-slate-500'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 tabular-nums ${
                  s.done ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {i + 1}
              </span>
              <span className="truncate">{s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Signature Invalidation Notice when task/contract terms changed */}
      {contractState.invalidatedNotice && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-950"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">계약 내용 변경 감지 · 기존 서명 자동 무효화</p>
            <p className="mt-0.5">{contractState.invalidatedNotice}</p>
          </div>
        </div>
      )}

      {/* Onsite Worker vs Independent Warning */}
      {task.workMode === '현장 방문' && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-950">
          <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">
              현장 방문 업무 안내 ({task.workRegion ?? '지정 작업장'} · {task.taskType})
            </p>
            <p className="leading-relaxed">
              현장 방문 업무 안내: 지정 장소·시각 작업 특성상 근로형(시간제 근로계약)에 가까울 수 있으므로 아래
              계약 실질 판단 문항(4문항)과 현장 안전·파손 책임 점검 항목을 꼭 확인하세요.
            </p>
          </div>
        </div>
      )}

      {/* Night Hours Legal Check Warning */}
      {hasNightHours && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-950">
          <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">야간 근무 관련 법정 요건 확인 필요</p>
            <p className="leading-relaxed">
              작업 허용 시간대({String(task.workStartHour).padStart(2, '0')}:00–
              {String(task.workEndHour).padStart(2, '0')}:00)에 22:00–06:00 야간·새벽 시간이 포함되어 있습니다.
              시간제 근로형으로 계약할 경우 야간근로 가산수당·휴게시간·사전 동의 등 법정 요건을 확인하시기 바랍니다.
            </p>
          </div>
        </div>
      )}

      {/* Contract Type Selector (A vs B) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <button
          type="button"
          onClick={() => onChangeContractType('part_time')}
          className={`p-6 rounded-2xl border text-left transition-colors space-y-3 ${
            contractType === 'part_time'
              ? 'border-[#5B49E0] bg-white ring-2 ring-[#5B49E0]/15'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#5B49E0]">유형 A</span>
            {contractType === 'part_time' && (
              <span className="px-2.5 py-0.5 rounded-md bg-[#5B49E0] text-white text-xs font-semibold">
                선택됨
              </span>
            )}
          </div>
          <h3 className="text-lg font-bold text-[#1F2038]">시간제 근로형 (근로계약)</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            기업의 구체적 지휘·감독 아래 지정된 시간·장소에서 근무하는 형태에 해당합니다.
          </p>
          <div className="pt-2 border-t border-slate-100 text-xs text-slate-700 space-y-1">
            <p className="font-semibold text-[#1F2038]">주요 점검 항목 (확인 필요):</p>
            <p>· 법정 최저임금 준수 여부</p>
            <p>· 주휴수당 등 근로기준법상 적용 요건</p>
            <p>· 소정근로시간 및 실제 근로시간 기록</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onChangeContractType('independent')}
          className={`p-6 rounded-2xl border text-left transition-colors space-y-3 ${
            contractType === 'independent'
              ? 'border-[#5B49E0] bg-white ring-2 ring-[#5B49E0]/15'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#5B49E0]">유형 B</span>
            {contractType === 'independent' && (
              <span className="px-2.5 py-0.5 rounded-md bg-[#5B49E0] text-white text-xs font-semibold">
                선택됨
              </span>
            )}
          </div>
          <h3 className="text-lg font-bold text-[#1F2038]">독립 과업 수행형 (도급·업무위탁)</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            수행자가 작업 시간과 방식을 자율적으로 정해 약정된 결과물을 납품하는 형태입니다.
          </p>
          <div className="pt-2 border-t border-slate-100 text-xs text-slate-700 space-y-1">
            <p className="font-semibold text-[#1F2038]">주요 점검 항목 (확인 필요):</p>
            <p>· 업무 범위, 보수, 지급일, 검수 기준 서면 명시</p>
            <p>· 일방적 변경 및 부당 보수 차감 방지</p>
            <p>· 이의 제기 및 분쟁 처리 절차 명시</p>
          </div>
        </button>
      </section>

      {/* Substance Check Questions + AI Pay Recommendation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#5B49E0]" />
              <h3 className="text-base font-bold text-[#1F2038]">계약 실질 판별 점검 (4문항)</h3>
            </div>
            <span className="text-xs text-slate-500">실질과 계약 형식 불일치 방지</span>
          </div>

          <div className="space-y-4">
            {[
              {
                q: '1. 기업 담당자가 작업 순서·방식을 실시간으로 지휘·감독하나요?',
                val: directSupervision,
                set: setDirectSupervision,
                yesLabel: '예 · 실시간 지휘·감독',
                noLabel: '아니오 · 완료 조건만 제시',
              },
              {
                q: '2. 특정 근무 장소(사업장 출근)나 고정 출퇴근 시각을 강제하나요?',
                val: fixedTimePlace,
                set: setFixedTimePlace,
                yesLabel: '예 · 장소·시각 지정',
                noLabel: '아니오 · 마감 내 자율 수행',
              },
              {
                q: '3. 작업에 필요한 PC·소프트웨어 등 주요 도구를 기업이 전속 제공하나요?',
                val: companyTools,
                set: setCompanyTools,
                yesLabel: '예 · 기업 장비 사용',
                noLabel: '아니오 · 수행자 본인 장비',
              },
              {
                q: '4. 불가피할 때 사전 합의 하에 작업 방식이나 구간 조정이 자유로운가요?',
                val: allowSubstitute,
                set: setAllowSubstitute,
                yesLabel: '예 · 결과물 중심 유연 수행',
                noLabel: '아니오 · 본인 전속 고정 근무',
              },
            ].map((item, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-2.5">
                <p className="text-sm font-semibold text-[#1F2038]">{item.q}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => item.set('yes')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      item.val === 'yes'
                        ? 'bg-[#1F2038] border-[#1F2038] text-white'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {item.yesLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => item.set('no')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      item.val === 'no'
                        ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {item.noLabel}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {hasMismatch ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-2">
              <div className="flex items-center gap-2 text-amber-900 text-sm font-bold">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>계약 유형 불일치 경고 · 확인 필요</span>
              </div>
              <p className="text-xs text-amber-900 leading-relaxed">
                응답하신 실질 수행 방식은{' '}
                <strong>
                  {detectedSubstance === 'part_time'
                    ? '유형 A (시간제 근로형)'
                    : '유형 B (독립 과업 수행형)'}
                </strong>
                에 가깝습니다. 형식상 도급으로 계약하더라도 지휘·감독 실질이 있으면 근로기준법 적용 대상이 될 수 있으므로
                유형 전환 또는 업무 지시 방식 수정 확인이 필요합니다.
              </p>
              <button
                type="button"
                onClick={() => onChangeContractType(detectedSubstance)}
                className="px-3.5 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold"
              >
                실질에 맞춰 {detectedSubstance === 'part_time' ? '시간제 근로형' : '독립 과업 수행형'}으로 변경
              </button>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>선택한 계약 유형과 응답한 수행 실질이 일치합니다. 아래 계약서 미리보기 및 서명을 진행해 주세요.</span>
            </div>
          )}
        </div>

        {/* Right Column: AI Pay Range + Checklist + Repeated History */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1F2038]">AI 보조 · 권장 보수 및 점검 항목</h3>
              <span className="text-xs text-[#5B49E0] font-semibold">가안 제안</span>
            </div>

            <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-1.5 tabular-nums">
              <p className="text-xs text-slate-500">
                난이도(역량 {task.requiredSkills.length}종 · Lv.{task.minSkillLevel}+) · {task.requiredHours}인시 기준 권장 보수
              </p>
              <p className="text-xl font-bold text-[#5B49E0]">
                {formatKRW(recMin)} ~ {formatKRW(recMax)}
              </p>
              <p className="text-[11px] text-slate-500">
                현재 매칭 조합 보수 합계:{' '}
                <strong className="text-[#1F2038]">{formatKRW(totalPay)}</strong>
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-bold text-[#1F2038]">계약 체결 전 점검 항목 (확인 필요)</p>
              {inspectionItems.map((item) => (
                <label
                  key={item.id}
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checkedItems[item.id])}
                    onChange={(e) =>
                      setCheckedItems((prev) => ({ ...prev, [item.id]: e.target.checked }))
                    }
                    className="mt-0.5 rounded accent-[#5B49E0]"
                  />
                  <span className="leading-relaxed">{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#5B49E0]" />
                <h3 className="text-base font-bold text-[#1F2038]">동일 사업주 반복·누적 이력</h3>
              </div>
              <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRecurringMonthly}
                  onChange={(e) => setIsRecurringMonthly(e.target.checked)}
                  className="rounded accent-[#5B49E0]"
                />
                <span>상시 반복 가정</span>
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="pb-2 font-semibold">인재</th>
                    <th className="pb-2 font-semibold text-right">최근 4주 계약</th>
                    <th className="pb-2 font-semibold text-right">누적 시간</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {assignedMembers.map((m) => (
                    <tr key={`${m.talent.id}-${m.date}-${m.startHour}`}>
                      <td className="py-2.5 font-semibold text-[#1F2038]">{m.talent.alias}</td>
                      <td className="py-2.5 text-right text-slate-600">
                        {m.talent.recentContractsWithDemoCompany}건
                      </td>
                      <td className="py-2.5 text-right font-semibold text-[#1F2038]">
                        {m.talent.recentHoursWithDemoCompany}시간
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {showLongTermNotice && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                <p className="font-bold">장기 고용 검토 알림</p>
                <p className="leading-relaxed">
                  동일 사업주와의 반복 계약 또는 상시 반복 업무 패턴이 감지되었습니다. 단기 분할 위탁 대신
                  정식 시간제 채용 또는 장기 근로계약 전환 검토를 권장합니다.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Contract Preview + Canvas Electronic Signature (§5-8) */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileSignature className="w-5 h-5 text-[#5B49E0]" />
            <div>
              <h3 className="text-base font-bold text-[#1F2038]">
                표준 계약서 미리보기 및 전자서명 ({contractState.version})
              </h3>
              <p className="text-xs text-slate-500">
                기업 서명 → 인재 수락 서명 순서로 진행됩니다. 계약 내용 변경 시 기존 서명은 자동 무효화됩니다.
              </p>
            </div>
          </div>

          {isCompanySigned && (
            <button
              type="button"
              onClick={() => setShowReadOnlyView((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-[#F7F7FC] text-xs font-semibold text-[#1F2038]"
            >
              <FileText className="w-3.5 h-3.5 text-[#5B49E0]" />
              <span>{showReadOnlyView ? '서명 요약 접기' : '서명 완료 계약서 열람 · 읽기 전용'}</span>
            </button>
          )}
        </div>

        {/* Contract Terms Summary Box */}
        <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <p className="text-slate-500">계약 형태 · 대상 업무</p>
            <p className="font-bold text-[#1F2038] mt-1">
              {contractType === 'part_time' ? '시간제 근로계약(가안)' : '독립 과업 위탁계약(가안)'}
            </p>
            <p className="text-slate-600 mt-0.5">{task.title}</p>
            <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
              <TaskTypeBadge
                category={task.category}
                taskType={task.taskType}
                workMode={task.workMode}
                compact
              />
              {task.isPackInspectBundle && (
                <TaskTypeBadge category="포장" taskType="제품 검수" compact />
              )}
              {task.workMode === '현장 방문' && (
                <span className="text-[11px] font-semibold text-slate-600">
                  ({task.workRegion ?? '김해·창원'} 작업장)
                </span>
              )}
            </div>
          </div>
          <div>
            <p className="text-slate-500">작업 기간 · 마감</p>
            <p className="font-bold text-[#1F2038] mt-1 tabular-nums">
              {formatShortDateKR(task.deadlineDate)} {task.deadlineHour}:00까지
            </p>
            <p className="text-slate-600 mt-0.5 tabular-nums">
              총 {task.requiredHours}인시 · {assignedMembers.length}개 구간
            </p>
          </div>
          <div>
            <p className="text-slate-500">약정 보수 총액 · 지급일</p>
            <p className="font-bold text-[#5B49E0] mt-1 tabular-nums">{formatKRW(totalPay)}</p>
            <p className="text-slate-600 mt-0.5">검수 완료 확정 후 3영업일 이내 지급(안)</p>
          </div>
          <div>
            <p className="text-slate-500">완료·검수 기준</p>
            <p className="font-bold text-[#1F2038] mt-1 tabular-nums">
              체크리스트 {task.checklist.length}개 항목 충족
            </p>
            <p className="text-slate-600 mt-0.5 truncate">{task.scope}</p>
          </div>
        </div>

        <label className="flex items-center gap-2.5 p-3.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#1F2038] cursor-pointer">
          <input
            type="checkbox"
            checked={contractReadConfirmed || isCompanySigned}
            disabled={isCompanySigned}
            onChange={(e) => setContractReadConfirmed(e.target.checked)}
            className="rounded accent-[#5B49E0]"
          />
          <span>
            위 업무 범위, 보수 총액, 지급 기준, 검수 조건 및 법정 점검 항목을 모두 확인하였으며 전자서명을 진행합니다.
          </span>
        </label>

        {/* Two-sided Signatures: Company + Talent */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#1F2038]">1. 기업 담당자 서명</span>
              {contractState.companySignature ? (
                <span className="text-xs font-bold text-emerald-700 tabular-nums">
                  서명 완료 · {contractState.companySignature.signedAt}
                </span>
              ) : (
                <span className="text-xs font-semibold text-amber-700">서명 필요</span>
              )}
            </div>
            <SignaturePad
              signerLabel="기업 담당자 · 김해 정밀부품 소기업"
              disabled={!contractReadConfirmed}
              existingDataUrl={contractState.companySignature?.dataUrl ?? null}
              onComplete={onCompanySign}
            />
            {!contractReadConfirmed && !isCompanySigned && (
              <p className="text-[11px] text-amber-800">
                ※ 위 "계약 내용 확인 체크박스"를 선택하면 전자서명 패드가 활성화됩니다.
              </p>
            )}
          </div>

          <div className="p-5 rounded-2xl border border-slate-200 bg-[#F7F7FC] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#1F2038]">2. 참여 인재 서명 (개인용 화면 연동)</span>
              {contractState.talentSignature ? (
                <span className="text-xs font-bold text-emerald-700 tabular-nums">
                  서명 완료 · {contractState.talentSignature.signedAt}
                </span>
              ) : (
                <span className="text-xs font-semibold text-[#5B49E0]">
                  {isCompanySigned ? '상대방 서명 대기 중' : '기업 서명 후 진행'}
                </span>
              )}
            </div>

            {contractState.talentSignature ? (
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                <p className="text-xs font-bold text-emerald-900">
                  {contractState.talentSignature.signerAlias} 수락 전자서명이 완료되었습니다.
                </p>
                <div className="bg-white rounded-lg border border-slate-200 p-2 inline-block">
                  <img
                    src={contractState.talentSignature.dataUrl}
                    alt="참여 인재 서명 이미지"
                    className="h-16 w-auto object-contain"
                  />
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-white border border-dashed border-slate-300 space-y-2 text-xs text-slate-600">
                <p className="font-bold text-[#1F2038]">
                  {isCompanySigned
                    ? '상대방 서명 대기 중 (기업 서명 완료)'
                    : '기업 담당자 서명을 먼저 완료해 주세요.'}
                </p>
                <p className="leading-relaxed">
                  상단 토글에서 <strong>[개인용] → 제안 받은 업무</strong> 화면으로 전환해 인재가 "업무 수락" 시
                  동일한 전자서명 패드로 서명하면 양측 서명이 모두 완료됩니다.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Read-only Signed Contract View */}
        {showReadOnlyView && isCompanySigned && (
          <div className="p-5 rounded-2xl bg-[#1F2038] text-white space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#D9F98F]">
                <Lock className="w-4 h-4" />
                <span>서명 완료 계약서 읽기 전용 보기 ({contractState.version})</span>
              </span>
              <span className="text-slate-300">수정 시 서명 자동 무효화 적용</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              대상 업무: {task.title} ({task.requiredHours}인시) · 총 보수 {formatKRW(totalPay)} · 마감{' '}
              {formatShortDateKR(task.deadlineDate)} {task.deadlineHour}:00
            </p>
            <div className="flex flex-wrap gap-6 pt-2">
              <div>
                <p className="text-slate-400 mb-1">기업 서명 ({contractState.companySignature?.signedAt})</p>
                <img
                  src={contractState.companySignature?.dataUrl}
                  alt="기업 서명"
                  className="h-12 bg-white rounded-md p-1"
                />
              </div>
              <div>
                <p className="text-slate-400 mb-1">
                  인재 서명 ({contractState.talentSignature ? contractState.talentSignature.signedAt : '대기 중'})
                </p>
                {contractState.talentSignature ? (
                  <img
                    src={contractState.talentSignature.dataUrl}
                    alt="인재 서명"
                    className="h-12 bg-white rounded-md p-1"
                  />
                ) : (
                  <span className="inline-block px-3 py-2 rounded-md bg-white/10 text-slate-300">
                    상대방 서명 대기 중
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Signature History */}
        {contractState.history.length > 0 && (
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <History className="w-3.5 h-3.5 text-[#5B49E0]" />
              <span>전자서명 및 버전 이력</span>
            </div>
            <div className="space-y-1 text-xs text-slate-600">
              {contractState.history.map((h, idx) => (
                <p key={idx} className="tabular-nums">
                  [{h.version}] {h.timestamp} — {h.event}
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Legal & Privacy Disclaimer (§5-8) */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
          ※ 전자서명은 발표용 시뮬레이션입니다. 실제 서비스에서는 전자서명법상 요건, 본인 확인, 계약서 보관 방식에 대한
          법률·보안 검토가 필요합니다. 서명 데이터는 브라우저 메모리에만 있고 저장·전송되지 않습니다.
        </div>
      </section>

      {/* Bottom Legal Disclaimer & Next Action */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Info className="w-4 h-4 text-slate-500 shrink-0" />
          <span>
            {isCompanySigned
              ? '기업 전자서명이 완료되어 계약서 등록 및 업무 관리 이동이 가능합니다.'
              : '위 전자서명 패드에서 기업 서명을 완료해야 계약서 등록이 활성화됩니다.'}
          </span>
        </div>

        <button
          type="button"
          disabled={!isCompanySigned}
          onClick={onConfirmAndGoToManagement}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <span>
            {isCompanySigned
              ? '계약서 등록 · 업무 관리로 이동'
              : '기업 전자서명 완료 시 등록 가능'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
