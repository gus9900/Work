import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, ShieldAlert, ArrowRight, RotateCcw } from 'lucide-react';
import { TaskProduct, TaskWorkType } from '../types/iljogak';
import { TASK_WORK_TYPES } from '../data/mockData';

interface DiagnosisViewProps {
  products: TaskProduct[];
  onSelectRecommendedProduct: (product: TaskProduct) => void;
}

type IndustryType = '제조' | '온라인 판매' | '행사 운영' | '기타';
type MonthlyVolume = '월 10건 이하' | '월 11건에서 30건' | '월 31건 이상';
type StaffStatus = '전담 인력 없음 · 대표 및 현장 겸직' | '일부 인력 있으나 과부하' | '내부 전담 인력 충분';
type DataSensitivity = '공개 자료' | '내부 자료' | '개인정보 포함' | '기밀 자료';
type DesiredDeadline = '당일' | '3일 이내' | '1주일 이내' | '1주일 이상';

const INDUSTRY_OPTIONS: IndustryType[] = ['제조', '온라인 판매', '행사 운영', '기타'];
const VOLUME_OPTIONS: MonthlyVolume[] = ['월 10건 이하', '월 11건에서 30건', '월 31건 이상'];
const STAFF_OPTIONS: StaffStatus[] = [
  '전담 인력 없음 · 대표 및 현장 겸직',
  '일부 인력 있으나 과부하',
  '내부 전담 인력 충분',
];
const DATA_OPTIONS: DataSensitivity[] = ['공개 자료', '내부 자료', '개인정보 포함', '기밀 자료'];
const DEADLINE_OPTIONS: DesiredDeadline[] = ['당일', '3일 이내', '1주일 이내', '1주일 이상'];

export const DiagnosisView: React.FC<DiagnosisViewProps> = ({
  products,
  onSelectRecommendedProduct,
}) => {
  const [industry, setIndustry] = useState<IndustryType>('제조');
  const [repeatTasks, setRepeatTasks] = useState<TaskWorkType[]>(['자료 정리']);
  const [includesCoreProcess, setIncludesCoreProcess] = useState<boolean>(false);
  const [volume, setVolume] = useState<MonthlyVolume>('월 11건에서 30건');
  const [staff, setStaff] = useState<StaffStatus>('전담 인력 없음 · 대표 및 현장 겸직');
  const [dataType, setDataType] = useState<DataSensitivity>('공개 자료');
  const [deadline, setDeadline] = useState<DesiredDeadline>('당일');

  const toggleRepeatTask = (t: TaskWorkType) => {
    setIncludesCoreProcess(false);
    setRepeatTasks((prev) => {
      if (prev.includes(t)) {
        return prev.length === 1 ? prev : prev.filter((x) => x !== t);
      }
      return [...prev, t];
    });
  };

  const findProductByRepeatTasks = (selected: TaskWorkType[]): TaskProduct => {
    if (selected.includes('포장') && selected.includes('제품 검수')) {
      return products.find((p) => p.id === 'prod-pack-inspect-bundle') ?? products[0];
    }
    if (selected.includes('포장')) {
      return (
        products.find((p) => p.id === 'prod-pack-inspect-bundle') ??
        products.find((p) => p.taskType === '포장') ??
        products[0]
      );
    }
    if (selected.includes('제품 검수')) {
      return (
        products.find((p) => p.id === 'prod-inspect-visual') ??
        products.find((p) => p.taskType === '제품 검수') ??
        products[0]
      );
    }
    if (selected.includes('홍보 이미지')) {
      return products.find((p) => p.id === 'prod-promo-img') ?? products[0];
    }
    if (selected.includes('상품 등록')) {
      return products.find((p) => p.id === 'prod-mall-reg') ?? products[0];
    }
    if (selected.includes('데이터 입력')) {
      return products.find((p) => p.id === 'prod-excel-entry') ?? products[0];
    }
    return products[0];
  };

  const applyPreset = (type: 'external' | 'pack' | 'internal') => {
    if (type === 'external') {
      setIndustry('제조');
      setRepeatTasks(['자료 정리']);
      setIncludesCoreProcess(false);
      setVolume('월 11건에서 30건');
      setStaff('전담 인력 없음 · 대표 및 현장 겸직');
      setDataType('공개 자료');
      setDeadline('당일');
    } else if (type === 'pack') {
      setIndustry('온라인 판매');
      setRepeatTasks(['포장', '제품 검수']);
      setIncludesCoreProcess(false);
      setVolume('월 11건에서 30건');
      setStaff('일부 인력 있으나 과부하');
      setDataType('내부 자료');
      setDeadline('3일 이내');
    } else {
      setIndustry('제조');
      setRepeatTasks(['자료 정리']);
      setIncludesCoreProcess(true);
      setVolume('월 31건 이상');
      setStaff('내부 전담 인력 충분');
      setDataType('기밀 자료');
      setDeadline('당일');
    }
  };

  // Rule-based evaluation
  let verdict: '외부 위탁 적합' | '부분 적합' | '내부 처리 권장' = '외부 위탁 적합';
  let reasons: string[] = [];
  let recommendedProduct: TaskProduct | null = products[0];
  const isOnsitePackInspect =
    repeatTasks.includes('포장') || repeatTasks.includes('제품 검수');

  if (
    dataType === '기밀 자료' ||
    includesCoreProcess ||
    staff === '내부 전담 인력 충분'
  ) {
    verdict = '내부 처리 권장';
    recommendedProduct = null;
    reasons = [
      dataType === '기밀 자료'
        ? '기밀 자료·설계도면·원가·미공개 시제품은 외부 반출 및 노출 시 보안 리스크가 커 제외 등급에 해당합니다.'
        : '현재 업무 성격상 외부 전달·검수 커뮤니케이션 비용이 직접 처리 시간보다 크게 발생합니다.',
      staff === '내부 전담 인력 충분'
        ? '내부 가용 인력이 확보되어 있어 추가 외주 수수료 없이 내부 배정이 더 경제적입니다.'
        : '핵심 생산 공정이나 대면 영업 성격의 업무는 외부 시간 조합보다 내부 즉시 대응이 효율적입니다.',
      '일조각은 무리한 외부 위탁을 권하지 않으며, 해당 업무는 내부 배정을 권장합니다.',
    ];
  } else if (
    dataType === '개인정보 포함' ||
    dataType === '내부 자료' ||
    volume === '월 31건 이상' ||
    isOnsitePackInspect
  ) {
    verdict =
      isOnsitePackInspect &&
      volume !== '월 31건 이상' &&
      dataType === '공개 자료'
        ? '외부 위탁 적합'
        : '부분 적합';
    recommendedProduct = findProductByRepeatTasks(repeatTasks);
    if (isOnsitePackInspect) {
      reasons = [
        '출고 전 소량 포장·외관 육안 검수는 경남 지역 현장 방문 인력의 시간 조합으로 처리 가능합니다.',
        '작업 장소 시·군, 작업 환경, 안전수칙, 포장재 제공 주체 및 검수 기준표를 사전에 명시해야 안전하게 운영됩니다.',
        volume === '월 31건 이상'
          ? '상시 출고 물량은 단기 현장 지원과 병행해 정식 시간제 채용 전환도 함께 검토하시길 권장합니다.'
          : '최종 출고 승인 및 제품 품질 책임은 기업에 있으므로, 교차 검수 묶음 구성을 권장합니다.',
      ];
    } else {
      reasons = [
        '업무 자체는 표준화가 가능하나, 자료에 식별정보가 포함되거나 상시 물량에 가까워 사전 점검이 필요합니다.',
        '외부 위탁 전 불필요한 개인정보·원가 항목을 제거한 뒤 비식별 시트만 전달해야 합니다.',
        volume === '월 31건 이상'
          ? '월 31건 이상 상시 반복 물량은 단기 위탁과 병행해 장기 시간제 채용 전환도 함께 검토하시길 권장합니다.'
          : '전담 인력 공백 구간에만 부분 위탁해 내부 담당자의 본업 지연을 줄일 수 있습니다.',
      ];
    }
  } else {
    verdict = '외부 위탁 적합';
    recommendedProduct = findProductByRepeatTasks(repeatTasks);
    reasons = [
      '공개 자료 기반의 표준화된 반복 업무로, 쪼개진 시간 조합으로 원하는 마감에 맞춰 완결이 가능합니다.',
      '전담 인력이 없는 상태에서 대표·현장 인력이 직접 처리할 때 발생하는 본업 지연 비용을 줄일 수 있습니다.',
      '완료 조건 체크리스트로 품질 검수가 가능해 위탁 이후 관리 부담이 낮습니다.',
    ];
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2038]">무료 업무 진단</h2>
          <p className="text-sm text-slate-600 mt-1">
            6가지 조건을 점검해 외부 위탁 적합 여부를 판정합니다. 내부 처리가 더 효율적인 경우 솔직하게 내부 배정을 권장합니다.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => applyPreset('external')}
            className="px-3.5 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
          >
            사무 적합 사례
          </button>
          <button
            type="button"
            onClick={() => applyPreset('pack')}
            className="px-3.5 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#5B49E0] whitespace-nowrap"
          >
            포장·검수 사례
          </button>
          <button
            type="button"
            onClick={() => applyPreset('internal')}
            className="px-3.5 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
          >
            내부 권장 사례
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 6 Questions Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
          <h3 className="text-base font-bold text-[#1F2038]">업무 현황 질문 · 6문항</h3>

          {/* 1. 업종 */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">1. 업종</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {INDUSTRY_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setIndustry(opt)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                    industry === opt
                      ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                      : 'bg-[#F7F7FC] border-slate-200 text-[#1F2038] hover:border-[#5B49E0]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* 2. 반복되는 업무 (다중 선택) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-600">2. 반복되는 업무 · 복수 선택 가능</p>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={includesCoreProcess}
                  onChange={(e) => setIncludesCoreProcess(e.target.checked)}
                  className="accent-[#5B49E0]"
                />
                <span>핵심 공정·대면 영업 포함</span>
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TASK_WORK_TYPES.map((t) => {
                const active = repeatTasks.includes(t) && !includesCoreProcess;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleRepeatTask(t)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#1F2038] border-[#1F2038] text-[#D9F98F]'
                        : 'bg-[#F7F7FC] border-slate-200 text-[#1F2038] hover:border-[#5B49E0]'
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. 월 업무량 */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">3. 월 업무량</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {VOLUME_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setVolume(opt)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                    volume === opt
                      ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                      : 'bg-[#F7F7FC] border-slate-200 text-[#1F2038] hover:border-[#5B49E0]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* 4. 담당 인력 유무 */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">4. 담당 인력 유무</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {STAFF_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStaff(opt)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                    staff === opt
                      ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                      : 'bg-[#F7F7FC] border-slate-200 text-[#1F2038] hover:border-[#5B49E0]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* 5. 다루는 자료 유형 */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">5. 다루는 자료 유형</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DATA_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setDataType(opt)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                    dataType === opt
                      ? opt === '기밀 자료'
                        ? 'bg-red-700 border-red-700 text-white'
                        : 'bg-[#5B49E0] border-[#5B49E0] text-white'
                      : 'bg-[#F7F7FC] border-slate-200 text-[#1F2038] hover:border-[#5B49E0]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* 6. 희망 마감 */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">6. 희망 마감</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DEADLINE_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setDeadline(opt)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                    deadline === opt
                      ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                      : 'bg-[#F7F7FC] border-slate-200 text-[#1F2038] hover:border-[#5B49E0]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => applyPreset('external')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#1F2038] whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>기본 진단값으로 초기화</span>
          </button>
        </div>

        {/* Result Card */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">진단 판정 결과</span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap ${
                  verdict === '외부 위탁 적합'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : verdict === '부분 적합'
                      ? 'bg-amber-50 text-amber-900 border-amber-200'
                      : 'bg-red-50 text-red-800 border-red-200'
                }`}
              >
                {verdict === '외부 위탁 적합' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                {verdict === '부분 적합' && <AlertTriangle className="w-4 h-4 text-amber-600" />}
                {verdict === '내부 처리 권장' && <ShieldAlert className="w-4 h-4 text-red-600" />}
                <span>{verdict}</span>
              </span>
            </div>

            {verdict === '내부 처리 권장' ? (
              <div className="p-4 rounded-xl bg-red-50/70 border border-red-200">
                <p className="text-base font-bold text-red-900">내부 배정을 권장합니다</p>
                <p className="text-xs text-red-800 mt-1 leading-relaxed">
                  현재 조건에서는 외부 시간 조합보다 내부 담당자가 직접 처리하는 편이 보안과 비용 면에서 안전합니다.
                </p>
              </div>
            ) : (
              <div>
                <p className="text-2xl font-bold text-[#1F2038]">{verdict}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {industry} · {repeatTasks.join(', ')} 기준 규칙 판정
                </p>
              </div>
            )}

            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <h4 className="text-xs font-bold text-[#1F2038]">판정 근거 3줄</h4>
              <ol className="space-y-2 text-sm text-slate-700 leading-relaxed">
                {reasons.map((r, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-bold text-[#5B49E0] tabular-nums shrink-0">{idx + 1}.</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {recommendedProduct ? (
            <div className="p-4 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>추천 업무 상품 · {recommendedProduct.workMode}</span>
                <span className="whitespace-nowrap">{recommendedProduct.requiredHours}인시</span>
              </div>
              <p className="text-base font-bold text-[#1F2038]">{recommendedProduct.title}</p>
              {(recommendedProduct.taskType === '포장' ||
                recommendedProduct.taskType === '제품 검수') && (
                <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 leading-relaxed">
                  ※ 현장 방문 업무입니다. 안전수칙·포장재/검수 기준표를 사전 준비해 주세요. 최종 품질 책임은 기업에 있습니다.
                </p>
              )}
              <button
                type="button"
                onClick={() => onSelectRecommendedProduct(recommendedProduct!)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <span>추천 상품으로 업무 등록하기</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
              자료 비식별화 또는 내부 여유 확인 후 업무 상품 스토어에서 표준 업무 단위를 다시 선택할 수 있습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
