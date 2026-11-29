import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Scale,
  Clock,
  Info,
  ArrowRight,
} from 'lucide-react';
import { AssignedMember, ContractType, TaskRequest } from '../types/iljogak';
import { formatKRW } from '../components/CommonUI';

interface ContractViewProps {
  task: TaskRequest;
  assignedMembers: AssignedMember[];
  contractType: ContractType;
  onChangeContractType: (type: ContractType) => void;
  onConfirmAndGoToManagement: () => void;
}

export const ContractView: React.FC<ContractViewProps> = ({
  task,
  assignedMembers,
  contractType,
  onChangeContractType,
  onConfirmAndGoToManagement,
}) => {
  // 4 Substance Check Questions
  const [directSupervision, setDirectSupervision] = useState<'yes' | 'no'>('no');
  const [fixedTimePlace, setFixedTimePlace] = useState<'yes' | 'no'>('no');
  const [companyTools, setCompanyTools] = useState<'yes' | 'no'>('no');
  const [allowSubstitute, setAllowSubstitute] = useState<'yes' | 'no'>('yes');

  // Toggleable simulation for recurring task detection
  const [isRecurringMonthly, setIsRecurringMonthly] = useState<boolean>(false);

  // Checklist acknowledgments
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    c1: true,
    c2: true,
    c3: false,
  });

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

  const inspectionItems =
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

  const totalRecentHours = assignedMembers.reduce(
    (sum, m) => sum + m.talent.recentHoursWithDemoCompany,
    0
  );
  const showLongTermNotice = isRecurringMonthly || totalRecentHours >= 24;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2038]">근로조건 및 계약 형태 점검</h2>
          <p className="text-sm text-slate-600 mt-1">
            업무 실질에 맞는 계약 유형을 선택하고 필수 법정 점검 항목을 사전 확인합니다.
          </p>
        </div>
        <span className="text-xs font-semibold text-slate-600 bg-[#F7F7FC] border border-slate-200 px-3 py-1.5 rounded-xl whitespace-nowrap self-start sm:self-auto">
          대상 업무: {task.title} ({task.requiredHours}인시)
        </span>
      </div>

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
                yesLabel: '예 (실시간 지휘·감독)',
                noLabel: '아니오 (완료 조건만 제시)',
              },
              {
                q: '2. 특정 근무 장소(사업장 출근)나 고정 출퇴근 시각을 강제하나요?',
                val: fixedTimePlace,
                set: setFixedTimePlace,
                yesLabel: '예 (장소·시각 지정)',
                noLabel: '아니오 (마감 내 자율 수행)',
              },
              {
                q: '3. 작업에 필요한 PC·소프트웨어 등 주요 도구를 기업이 전속 제공하나요?',
                val: companyTools,
                set: setCompanyTools,
                yesLabel: '예 (기업 장비 사용)',
                noLabel: '아니오 (수행자 본인 장비)',
              },
              {
                q: '4. 불가피할 때 사전 합의 하에 작업 방식이나 구간 조정이 자유로운가요?',
                val: allowSubstitute,
                set: setAllowSubstitute,
                yesLabel: '예 (결과물 중심 유연 수행)',
                noLabel: '아니오 (본인 전속 고정 근무)',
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

          {/* Mismatch Warning */}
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
              <span>선택한 계약 유형과 응답한 수행 실질이 일치합니다. 세부 점검 항목을 확인해 주세요.</span>
            </div>
          )}
        </div>

        {/* Right Column: AI Pay Range + Checklist + Repeated History */}
        <div className="lg:col-span-5 space-y-6">
          {/* AI Assistant Box */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1F2038]">AI 보조 · 권장 보수 및 점검 항목</h3>
              <span className="text-xs text-[#5B49E0] font-semibold">가안 제안</span>
            </div>

            <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-1.5 tabular-nums">
              <p className="text-xs text-slate-500">
                난이도(역량 {task.requiredSkills.length}종) · {task.requiredHours}인시 기준 권장 보수 범위
              </p>
              <p className="text-xl font-bold text-[#5B49E0]">
                {formatKRW(recMin)} ~ {formatKRW(recMax)}
              </p>
              <p className="text-[11px] text-slate-500">
                현재 매칭 조합 보수 합계:{' '}
                <strong className="text-[#1F2038]">
                  {formatKRW(assignedMembers.reduce((s, m) => s + m.estimatedPay, 0))}
                </strong>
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

          {/* Repeated Contract & Cumulative Hours */}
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
                    <tr key={m.talent.id}>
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

      {/* Bottom Legal Disclaimer & Next Action */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <Info className="w-4 h-4 text-slate-500 shrink-0" />
          <span>법정 기준 우선 · 불명확 시 전문가 검토 · 권장 보수는 시장조사 후 확정</span>
        </div>

        <button
          type="button"
          onClick={onConfirmAndGoToManagement}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <span>점검 확인 후 업무 관리로 이동</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
