import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { formatKRW } from '../components/CommonUI';

export const SimulatorView: React.FC = () => {
  const [monthlyCount, setMonthlyCount] = useState<number>(100);

  const payPerTask = 150000;
  const feePerTask = 25000;
  const variableCostPerTask = 15000;
  const fixedCostMonthly = 2000000;

  const clientPaymentPerTask = payPerTask + feePerTask; // 175,000
  const contributionPerTask = feePerTask - variableCostPerTask; // 10,000
  const breakEvenCount = fixedCostMonthly / contributionPerTask; // 200건

  const totalGMV = monthlyCount * clientPaymentPerTask;
  const platformRevenue = monthlyCount * feePerTask;
  const totalContribution = monthlyCount * contributionPerTask;
  const monthlyOperatingProfit = totalContribution - fixedCostMonthly;

  const formatShortProfit = (val: number) => {
    const absMan = Math.abs(val) / 10000;
    if (val === 0) return '0원 (손익분기)';
    return `${val < 0 ? '-' : '+'}${absMan.toLocaleString('ko-KR')}만원 (${formatKRW(val)})`;
  };

  // SVG Profit Graph (X: 0..400, Y: -2,000,000..+2,000,000)
  const chartW = 580;
  const chartH = 240;
  const padL = 68;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const toX = (n: number) => padL + (n / 400) * plotW;
  const toY = (profit: number) => padT + ((2000000 - profit) / 4000000) * plotH;

  const zeroY = toY(0);
  const currentX = toX(monthlyCount);
  const currentY = toY(monthlyOperatingProfit);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2038]">사업성 시뮬레이터 (손익분기 분석)</h2>
          <p className="text-sm font-semibold text-[#5B49E0] mt-1">
            "거래액이 아니라 실제 수익을 봅니다."
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[100, 200, 300].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setMonthlyCount(preset)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border tabular-nums transition-colors ${
                monthlyCount === preset
                  ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                  : 'bg-[#F7F7FC] border-slate-200 text-[#1F2038] hover:border-[#5B49E0]'
              }`}
            >
              {preset}건{preset === 200 ? ' · 손익분기점' : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Slider & Unit Economics Assumptions */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <label htmlFor="sim-slider" className="text-sm font-bold text-[#1F2038]">
              월 거래 건수 시뮬레이션 (0 ~ 400건)
            </label>
            <p className="text-xs text-slate-500">
              건수 변동에 따른 플랫폼 매출, 공헌이익, 고정비 차감 후 월 손익을 즉시 확인합니다.
            </p>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold text-[#5B49E0] tabular-nums">{monthlyCount}</span>
            <span className="text-sm font-semibold text-slate-600">건 / 월</span>
          </div>
        </div>

        <div className="space-y-2">
          <input
            id="sim-slider"
            type="range"
            min={0}
            max={400}
            step={10}
            value={monthlyCount}
            onChange={(e) => setMonthlyCount(Number(e.target.value))}
            className="w-full accent-[#5B49E0] cursor-pointer"
          />
          <div className="flex justify-between text-xs text-slate-400 tabular-nums">
            <span>0건</span>
            <span>100건</span>
            <span className="font-bold text-[#5B49E0]">손익분기점 200건</span>
            <span>300건</span>
            <span>400건</span>
          </div>
        </div>

        {/* Unit Economics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 border-t border-slate-100 text-xs tabular-nums">
          <div className="p-3 rounded-xl bg-[#F7F7FC]">
            <p className="text-slate-500">건당 인력 보수</p>
            <p className="font-bold text-[#1F2038] mt-1">{formatKRW(payPerTask)}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F7FC]">
            <p className="text-slate-500">건당 이용료(매출)</p>
            <p className="font-bold text-[#5B49E0] mt-1">{formatKRW(feePerTask)}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F7FC]">
            <p className="text-slate-500">건당 변동비</p>
            <p className="font-bold text-[#1F2038] mt-1">{formatKRW(variableCostPerTask)}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F7FC]">
            <p className="text-slate-500">건당 공헌이익</p>
            <p className="font-bold text-emerald-700 mt-1">{formatKRW(contributionPerTask)}</p>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F7FC]">
            <p className="text-slate-500">월 고정비</p>
            <p className="font-bold text-[#1F2038] mt-1">{formatKRW(fixedCostMonthly)}</p>
          </div>
        </div>
      </div>

      {/* 3 Output KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-2 tabular-nums">
          <p className="text-xs font-semibold text-slate-500">월 플랫폼 순매출 (이용료 합계)</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#1F2038]">
            {formatKRW(platformRevenue)}
          </p>
          <p className="text-xs text-slate-500">
            참고 기업 총 결제액(보수+이용료): {formatKRW(totalGMV)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-2 tabular-nums">
          <p className="text-xs font-semibold text-slate-500">월 공헌이익 (건당 10,000원)</p>
          <p className="text-2xl sm:text-3xl font-bold text-[#5B49E0]">
            {formatKRW(totalContribution)}
          </p>
          <p className="text-xs text-slate-500">
            {monthlyCount}건 × (이용료 25,000 - 변동비 15,000)
          </p>
        </div>

        <div
          className={`rounded-2xl border p-6 space-y-2 tabular-nums ${
            monthlyOperatingProfit > 0
              ? 'bg-emerald-50/70 border-emerald-200'
              : monthlyOperatingProfit === 0
                ? 'bg-[#F7F7FC] border-[#5B49E0]'
                : 'bg-red-50/60 border-red-200'
          }`}
        >
          <p className="text-xs font-semibold text-slate-600">월 영업손익 (고정비 200만원 차감)</p>
          <p
            className={`text-2xl sm:text-3xl font-bold ${
              monthlyOperatingProfit > 0
                ? 'text-emerald-700'
                : monthlyOperatingProfit === 0
                  ? 'text-[#5B49E0]'
                  : 'text-red-700'
            }`}
          >
            {formatShortProfit(monthlyOperatingProfit)}
          </p>
          <p className="text-xs text-slate-600">손익분기점: 월 {breakEvenCount}건 달성 시 0원</p>
        </div>
      </div>

      {/* Break-even Chart */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#1F2038]">월 거래 건수별 손익 그래프</h3>
          <span className="text-xs font-semibold text-[#5B49E0] tabular-nums">
            현재 {monthlyCount}건 → {formatShortProfit(monthlyOperatingProfit)}
          </span>
        </div>

        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full max-w-[700px] h-auto"
            role="img"
            aria-label="월 거래 건수에 따른 손익분기 그래프"
          >
            {/* Horizontal grid */}
            {[-2000000, -1000000, 0, 1000000, 2000000].map((v) => (
              <g key={v}>
                <line
                  x1={padL}
                  y1={toY(v)}
                  x2={chartW - padR}
                  y2={toY(v)}
                  stroke={v === 0 ? '#64748B' : '#E2E8F0'}
                  strokeWidth={v === 0 ? 1.5 : 1}
                  strokeDasharray={v === 0 ? undefined : '3 3'}
                />
                <text
                  x={padL - 10}
                  y={toY(v) + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748B"
                >
                  {v === 0 ? '0원' : `${v > 0 ? '+' : ''}${v / 10000}만`}
                </text>
              </g>
            ))}

            {/* Break-even vertical guide at 200 */}
            <line
              x1={toX(200)}
              y1={padT}
              x2={toX(200)}
              y2={chartH - padB}
              stroke="#16A34A"
              strokeDasharray="4 3"
              strokeWidth="1.5"
            />
            <text x={toX(200) + 6} y={padT + 14} fontSize="10" fontWeight="700" fill="#15803D">
              손익분기점 (200건)
            </text>

            {/* Profit line from (0, -2M) to (400, +2M) */}
            <line
              x1={toX(0)}
              y1={toY(-2000000)}
              x2={toX(400)}
              y2={toY(2000000)}
              stroke="#5B49E0"
              strokeWidth="3"
            />

            {/* BEP dot */}
            <circle cx={toX(200)} cy={zeroY} r="5" fill="#16A34A" />

            {/* Current slider marker */}
            <line
              x1={currentX}
              y1={padT}
              x2={currentX}
              y2={chartH - padB}
              stroke="#8B7FFB"
              strokeWidth="1.5"
            />
            <circle cx={currentX} cy={currentY} r="6" fill="#1F2038" stroke="#D9F98F" strokeWidth="2" />

            {/* X axis ticks */}
            {[0, 100, 200, 300, 400].map((n) => (
              <text
                key={n}
                x={toX(n)}
                y={chartH - 10}
                textAnchor="middle"
                fontSize="10"
                fill="#64748B"
              >
                {n}건
              </text>
            ))}
          </svg>
        </div>
      </div>

      {/* Assumption Disclaimer */}
      <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-white rounded-xl border border-slate-200/90 px-4 py-3.5">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <span>
          설명용 가정입니다. 세금·초기 개발비 제외. 실제 가격·고객획득비·재구매율·검수비용 검증 후 확정.
        </span>
      </div>
    </div>
  );
};
