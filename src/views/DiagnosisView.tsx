import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, ShieldAlert, ArrowRight, RotateCcw } from 'lucide-react';
import { TaskProduct } from '../types/iljogak';

interface DiagnosisViewProps {
  products: TaskProduct[];
  onSelectRecommendedProduct: (product: TaskProduct) => void;
}

type IndustryType = '제조 소기업' | '온라인 판매' | '행사·서비스';
type RepeatTaskType = '제품 자료·규격 정리' | '홍보 이미지·문구' | '상품 등록·CS 집계' | '핵심 공정·대면 영업';
type MonthlyVolume = '월 5건 이하 (단발)' | '월 6~15건 (반복)' | '월 16건 이상 (상시)';
type StaffStatus = '전담 인력 없음 (대표·현장 겸직)' | '일부 인력 있으나 과부하' | '내부 전담 인력 충분';
type DataSensitivity = '공개 자료 (카탈로그·웹 정보)' | '내부·개인정보 포함 (마스킹 가능)' | '기밀·핵심 설계도면·원가';
type DesiredDeadline = '여유 있음 (24시간 이상)' | '당일 마감 (8시간 내)' | '초긴급 (2시간 이내)';

export const DiagnosisView: React.FC<DiagnosisViewProps> = ({
  products,
  onSelectRecommendedProduct,
}) => {
  const [industry, setIndustry] = useState<IndustryType>('제조 소기업');
  const [repeatTask, setRepeatTask] = useState<RepeatTaskType>('제품 자료·규격 정리');
  const [volume, setVolume] = useState<MonthlyVolume>('월 6~15건 (반복)');
  const [staff, setStaff] = useState<StaffStatus>('전담 인력 없음 (대표·현장 겸직)');
  const [dataType, setDataType] = useState<DataSensitivity>('공개 자료 (카탈로그·웹 정보)');
  const [deadline, setDeadline] = useState<DesiredDeadline>('당일 마감 (8시간 내)');

  const applyPreset = (type: 'external' | 'internal') => {
    if (type === 'external') {
      setIndustry('제조 소기업');
      setRepeatTask('제품 자료·규격 정리');
      setVolume('월 6~15건 (반복)');
      setStaff('전담 인력 없음 (대표·현장 겸직)');
      setDataType('공개 자료 (카탈로그·웹 정보)');
      setDeadline('당일 마감 (8시간 내)');
    } else {
      setIndustry('제조 소기업');
      setRepeatTask('핵심 공정·대면 영업');
      setVolume('월 16건 이상 (상시)');
      setStaff('내부 전담 인력 충분');
      setDataType('기밀·핵심 설계도면·원가');
      setDeadline('초긴급 (2시간 이내)');
    }
  };

  // Rule-based evaluation
  let verdict: '외부 위탁 적합' | '부분 적합' | '내부 처리 권장' = '외부 위탁 적합';
  let reasons: string[] = [];
  let recommendedProduct: TaskProduct | null = products[0];

  if (
    dataType === '기밀·핵심 설계도면·원가' ||
    repeatTask === '핵심 공정·대면 영업' ||
    staff === '내부 전담 인력 충분' ||
    deadline === '초긴급 (2시간 이내)'
  ) {
    verdict = '내부 처리 권장';
    recommendedProduct = null;
    reasons = [
      dataType === '기밀·핵심 설계도면·원가'
        ? '기밀·설계도면·원가 자료는 외부 반출 시 보안 리스크가 커 제외 등급에 해당합니다.'
        : '현재 업무 성격상 외부 전달·검수 커뮤니케이션 비용이 직접 처리 시간보다 크게 발생합니다.',
      staff === '내부 전담 인력 충분'
        ? '내부 가용 인력이 확보되어 있어 추가 외주 수수료 없이 내부 배정이 더 경제적입니다.'
        : '초긴급 마감(2시간 내) 또는 현장 밀착 업무는 외부 시간 조합보다 내부 즉시 대응이 효율적입니다.',
      '일조각은 무리한 외부 위탁을 권하지 않으며, 해당 업무는 내부 배정을 권장합니다.',
    ];
  } else if (
    dataType === '내부·개인정보 포함 (마스킹 가능)' ||
    volume === '월 16건 이상 (상시)'
  ) {
    verdict = '부분 적합';
    recommendedProduct =
      repeatTask === '상품 등록·CS 집계'
        ? products[2]
        : repeatTask === '홍보 이미지·문구'
          ? products[1]
          : products[3];
    reasons = [
      '업무 자체는 표준화가 가능하나, 자료에 식별정보가 포함되거나 상시 물량에 가까워 사전 점검이 필요합니다.',
      '외부 위탁 전 불필요한 개인정보·원가 항목을 제거한 뒤 비식별 시트만 전달해야 합니다.',
      volume === '월 16건 이상 (상시)'
        ? '상시 반복 물량은 단기 위탁과 병행해 장기 시간제 채용 전환도 함께 검토하시길 권장합니다.'
        : '전담 인력 공백 구간에만 부분 위탁해 내부 담당자의 본업 지연을 줄일 수 있습니다.',
    ];
  } else {
    verdict = '외부 위탁 적합';
    recommendedProduct =
      repeatTask === '홍보 이미지·문구'
        ? products[1]
        : repeatTask === '상품 등록·CS 집계'
          ? products[2]
          : products[0];
    reasons = [
      '공개 자료 기반의 표준화된 반복 업무로, 쪼개진 시간 조합(예: 3h+3h+2h)으로 당일 완결이 가능합니다.',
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
            적합 사례 채우기
          </button>
          <button
            type="button"
            onClick={() => applyPreset('internal')}
            className="px-3.5 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
          >
            내부 권장 사례 보기
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 6 Questions Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
          <h3 className="text-base font-bold text-[#1F2038]">업무 현황 질문 (6문항)</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">1. 업종</label>
              <select
                value={industry}
                onChange={(e) => setIndustry(e.target.value as IndustryType)}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-medium text-[#1F2038]"
              >
                <option value="제조 소기업">제조 소기업 (김해·창원)</option>
                <option value="온라인 판매">온라인 판매</option>
                <option value="행사·서비스">행사·서비스</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">2. 반복되는 업무</label>
              <select
                value={repeatTask}
                onChange={(e) => setRepeatTask(e.target.value as RepeatTaskType)}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-medium text-[#1F2038]"
              >
                <option value="제품 자료·규격 정리">제품 자료·규격 정리</option>
                <option value="홍보 이미지·문구">홍보 이미지·문구</option>
                <option value="상품 등록·CS 집계">상품 등록·CS 집계</option>
                <option value="핵심 공정·대면 영업">핵심 공정·대면 영업</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">3. 월 업무량</label>
              <select
                value={volume}
                onChange={(e) => setVolume(e.target.value as MonthlyVolume)}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-medium text-[#1F2038]"
              >
                <option value="월 5건 이하 (단발)">월 5건 이하 (단발)</option>
                <option value="월 6~15건 (반복)">월 6~15건 (반복)</option>
                <option value="월 16건 이상 (상시)">월 16건 이상 (상시)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-600">4. 담당 인력 유무</label>
              <select
                value={staff}
                onChange={(e) => setStaff(e.target.value as StaffStatus)}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-medium text-[#1F2038]"
              >
                <option value="전담 인력 없음 (대표·현장 겸직)">전담 인력 없음 (대표·현장 겸직)</option>
                <option value="일부 인력 있으나 과부하">일부 인력 있으나 과부하</option>
                <option value="내부 전담 인력 충분">내부 전담 인력 충분</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600">5. 다루는 자료 유형</label>
              <select
                value={dataType}
                onChange={(e) => setDataType(e.target.value as DataSensitivity)}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-medium text-[#1F2038]"
              >
                <option value="공개 자료 (카탈로그·웹 정보)">공개 자료 (카탈로그·웹 정보)</option>
                <option value="내부·개인정보 포함 (마스킹 가능)">내부·개인정보 포함 (마스킹 가능)</option>
                <option value="기밀·핵심 설계도면·원가">기밀·핵심 설계도면·원가</option>
              </select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600">6. 희망 마감 수준</label>
              <select
                value={deadline}
                onChange={(e) => setDeadline(e.target.value as DesiredDeadline)}
                className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm font-medium text-[#1F2038]"
              >
                <option value="여유 있음 (24시간 이상)">여유 있음 (24시간 이상)</option>
                <option value="당일 마감 (8시간 내)">당일 마감 (8시간 내)</option>
                <option value="초긴급 (2시간 이내)">초긴급 (2시간 이내)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={() => applyPreset('external')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#1F2038]"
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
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
                  {industry} · {repeatTask} 기준 규칙 판정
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
                <span>추천 업무 상품</span>
                <span>{recommendedProduct.requiredHours}인시</span>
              </div>
              <p className="text-base font-bold text-[#1F2038]">{recommendedProduct.title}</p>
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
              자료 비식별화 또는 마감 여유가 확보되면 업무 상품 스토어에서 표준 업무 단위를 다시 선택할 수 있습니다.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
