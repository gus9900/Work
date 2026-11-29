import React, { useState } from 'react';
import { Check, Info } from 'lucide-react';
import { PricingPlan } from '../types/iljogak';
import { formatKRW } from '../components/CommonUI';

interface PricingViewProps {
  selectedPlan: PricingPlan;
  onSelectPlan: (plan: PricingPlan) => void;
  onApplyAndGoToRegistration: (plan: PricingPlan) => void;
}

export const PricingView: React.FC<PricingViewProps> = ({
  selectedPlan,
  onSelectPlan,
  onApplyAndGoToRegistration,
}) => {
  const [monthlyCount, setMonthlyCount] = useState<number>(8);

  const perCaseFee = 25000;
  const subFixed = 39000;
  const subPerCase = 18000;

  const totalPerCase = monthlyCount * perCaseFee;
  const totalSubscription = monthlyCount === 0 ? subFixed : subFixed + monthlyCount * subPerCase;
  const subscriptionBetter = totalSubscription < totalPerCase;
  const diff = Math.abs(totalPerCase - totalSubscription);

  // Break-even: 25000 * n = 39000 + 18000 * n => 7000 * n = 39000 => n = 5.57 (6건부터 반복 이용 유리)
  const crossoverCount = 6;

  // SVG chart coordinates (0..20 tasks)
  const maxTasks = 20;
  const maxCost = 520000;
  const chartW = 540;
  const chartH = 220;
  const padL = 58;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const toX = (n: number) => padL + (n / maxTasks) * plotW;
  const toY = (cost: number) => padT + plotH - (cost / maxCost) * plotH;

  const currentX = toX(Math.min(maxTasks, monthlyCount));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6">
        <h2 className="text-xl font-bold text-[#1F2038]">이용 요금 및 월간 비교</h2>
        <p className="text-sm text-slate-600 mt-1">
          플랫폼 이용료는 업무 매칭·관리 시스템 이용 대가이며, <strong className="text-[#1F2038]">인력 보수는 별도</strong>입니다.
          월 예상 이용 건수에 따라 유리한 요금제를 비교해 보세요.
        </p>
      </div>

      {/* Interactive Slider & Comparison Result */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <label htmlFor="monthly-task-slider" className="text-sm font-bold text-[#1F2038]">
              월 예상 업무 건수 선택
            </label>
            <p className="text-xs text-slate-500">
              슬라이더를 움직여 건별 이용과 반복 이용의 월 이용료 총액을 실시간 비교합니다.
            </p>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-[#5B49E0] tabular-nums">{monthlyCount}</span>
            <span className="text-sm font-semibold text-slate-600">건 / 월</span>
          </div>
        </div>

        <div className="space-y-2">
          <input
            id="monthly-task-slider"
            type="range"
            min={1}
            max={20}
            value={monthlyCount}
            onChange={(e) => setMonthlyCount(Number(e.target.value))}
            className="w-full accent-[#5B49E0] cursor-pointer"
          />
          <div className="flex justify-between text-xs text-slate-400 tabular-nums">
            <span>1건</span>
            <span className="font-semibold text-[#5B49E0]">교차점: {crossoverCount}건</span>
            <span>10건</span>
            <span>15건</span>
            <span>20건</span>
          </div>
        </div>

        {/* Two Plan Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Plan A: 건별 이용 */}
          <div
            className={`rounded-2xl p-6 border transition-colors flex flex-col justify-between gap-5 ${
              !subscriptionBetter
                ? 'border-[#5B49E0] bg-[#F7F7FC]'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-[#1F2038]">건별 이용</h3>
                {!subscriptionBetter && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#D9F98F] text-[#1F2038] text-xs font-bold whitespace-nowrap">
                    현재 건수 기준 유리
                  </span>
                )}
              </div>
              <p className="text-2xl font-bold text-[#1F2038] tabular-nums">
                25,000원 <span className="text-sm font-normal text-slate-500">/ 건</span>
              </p>
              <p className="text-xs text-slate-600">
                고정 월 회비 없이 단발성·비정기 업무가 발생할 때만 이용료를 부담합니다.
              </p>
              <div className="pt-3 border-t border-slate-200/80 flex items-baseline justify-between">
                <span className="text-xs text-slate-500">월 {monthlyCount}건 예상 이용료</span>
                <span className="text-xl font-bold text-[#1F2038] tabular-nums">
                  {formatKRW(totalPerCase)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectPlan('per_case');
                onApplyAndGoToRegistration('per_case');
              }}
              className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                selectedPlan === 'per_case'
                  ? 'bg-[#5B49E0] text-white'
                  : 'bg-[#1F2038] hover:bg-[#5B49E0] text-white'
              }`}
            >
              {selectedPlan === 'per_case' && <Check className="w-4 h-4" />}
              <span>건별 이용으로 업무 등록</span>
            </button>
          </div>

          {/* Plan B: 반복 이용 */}
          <div
            className={`rounded-2xl p-6 border transition-colors flex flex-col justify-between gap-5 ${
              subscriptionBetter
                ? 'border-[#5B49E0] bg-[#F7F7FC]'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-[#1F2038]">반복 이용 (월 정액형)</h3>
                {subscriptionBetter && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#D9F98F] text-[#1F2038] text-xs font-bold whitespace-nowrap">
                    현재 건수 기준 유리
                  </span>
                )}
              </div>
              <p className="text-2xl font-bold text-[#1F2038] tabular-nums">
                월 39,000원 <span className="text-sm font-normal text-slate-500">+ 건당 18,000원</span>
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                월 6건 이상 정기적으로 업무를 맡기는 기업에 유리합니다. (건당 7,000원 절감)
                <br />
                예: <strong className="text-[#1F2038]">주 2회 출고 포장·검수 반복 기업</strong> (월 8건 기준 건별 대비 17,000원 절감)
              </p>
              <div className="pt-3 border-t border-slate-200/80 flex items-baseline justify-between">
                <span className="text-xs text-slate-500">월 {monthlyCount}건 예상 이용료</span>
                <span className="text-xl font-bold text-[#5B49E0] tabular-nums">
                  {formatKRW(totalSubscription)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectPlan('subscription');
                onApplyAndGoToRegistration('subscription');
              }}
              className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                selectedPlan === 'subscription'
                  ? 'bg-[#5B49E0] text-white'
                  : 'bg-[#1F2038] hover:bg-[#5B49E0] text-white'
              }`}
            >
              {selectedPlan === 'subscription' && <Check className="w-4 h-4" />}
              <span>반복 이용으로 업무 등록</span>
            </button>
          </div>
        </div>

        {/* Crossover Summary & SVG Chart */}
        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-3">
            <h4 className="text-sm font-bold text-[#1F2038]">손익 교차점 분석</h4>
            <p className="text-sm text-slate-700 leading-relaxed tabular-nums">
              월 <strong className="text-[#5B49E0]">{monthlyCount}건</strong> 기준,{' '}
              <strong>{subscriptionBetter ? '반복 이용' : '건별 이용'}</strong>이 월{' '}
              <strong className="text-[#1F2038]">{formatKRW(diff)}</strong> 더 경제적입니다.
            </p>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1 tabular-nums">
              <p>· 교차 계산: 39,000 ÷ (25,000 - 18,000) = 5.57건</p>
              <p>· 월 1~5건: 건별 이용 유리 / 월 6건 이상: 반복 이용 유리</p>
              <p>· 모든 금액은 인력 보수(별도)를 제외한 플랫폼 이용료 기준입니다.</p>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full max-w-[560px] h-auto"
              role="img"
              aria-label="건별 이용 대 반복 이용 월 총액 비교 그래프"
            >
              {/* Grid lines */}
              {[0, 100000, 200000, 300000, 400000, 500000].map((v) => (
                <g key={v}>
                  <line
                    x1={padL}
                    y1={toY(v)}
                    x2={chartW - padR}
                    y2={toY(v)}
                    stroke="#E2E8F0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 8}
                    y={toY(v) + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="#64748B"
                  >
                    {v === 0 ? '0' : `${v / 10000}만`}
                  </text>
                </g>
              ))}

              {/* Per-case line */}
              <line
                x1={toX(0)}
                y1={toY(0)}
                x2={toX(maxTasks)}
                y2={toY(maxTasks * perCaseFee)}
                stroke="#1F2038"
                strokeWidth="2.5"
              />

              {/* Subscription line */}
              <line
                x1={toX(0)}
                y1={toY(subFixed)}
                x2={toX(maxTasks)}
                y2={toY(subFixed + maxTasks * subPerCase)}
                stroke="#5B49E0"
                strokeWidth="2.5"
              />

              {/* Break-even vertical guide */}
              <line
                x1={toX(5.57)}
                y1={padT}
                x2={toX(5.57)}
                y2={chartH - padB}
                stroke="#D97706"
                strokeDasharray="4 3"
                strokeWidth="1.5"
              />
              <text x={toX(5.57) + 4} y={padT + 12} fontSize="10" fontWeight="600" fill="#B45309">
                교차점 (5.6건)
              </text>

              {/* Current selected count marker */}
              <line
                x1={currentX}
                y1={padT}
                x2={currentX}
                y2={chartH - padB}
                stroke="#8B7FFB"
                strokeWidth="1.5"
              />
              <circle cx={currentX} cy={toY(totalPerCase)} r="4.5" fill="#1F2038" />
              <circle cx={currentX} cy={toY(totalSubscription)} r="4.5" fill="#5B49E0" />

              {/* X labels */}
              {[0, 5, 10, 15, 20].map((n) => (
                <text
                  key={n}
                  x={toX(n)}
                  y={chartH - 12}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#64748B"
                >
                  {n}건
                </text>
              ))}
            </svg>
            <div className="flex items-center gap-5 text-xs text-slate-600 pl-14 mt-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#1F2038] inline-block" /> 건별 이용
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#5B49E0] inline-block" /> 반복 이용
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-600 bg-white rounded-xl border border-slate-200/90 px-4 py-3">
        <Info className="w-4 h-4 text-slate-500 shrink-0" />
        <span>가안 · 법적 요금 규제 검토 필요 (직업안정법·플랫폼 중개 수수료 기준 사전 검토 예정)</span>
      </div>
    </div>
  );
};
