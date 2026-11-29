import React, { useState } from 'react';
import { Clock, ArrowRight } from 'lucide-react';
import { TaskCategory, TaskProduct } from '../types/iljogak';
import { formatKRW, SecurityGradeIndicator, SkillLevelBadge } from '../components/CommonUI';

interface StoreViewProps {
  products: TaskProduct[];
  onSelectProduct: (product: TaskProduct) => void;
}

const CATEGORIES: ('전체' | TaskCategory)[] = ['전체', '사무', '홍보', '온라인 판매'];

export const StoreView: React.FC<StoreViewProps> = ({ products, onSelectProduct }) => {
  const [selectedCategory, setSelectedCategory] = useState<'전체' | TaskCategory>('전체');

  const filtered =
    selectedCategory === '전체'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2038]">업무 상품 스토어</h2>
          <p className="text-sm text-slate-600 mt-1">
            1인시 소규모 단건 업무부터 8~10인시 팀 조합 업무까지 표준화했습니다. 선택 시 업무 등록 화면에 자동 입력됩니다.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 bg-[#F7F7FC] border border-slate-200 rounded-xl self-start sm:self-auto"
          role="tablist"
          aria-label="업무 카테고리 필터"
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#5B49E0] text-white'
                    : 'text-slate-600 hover:text-[#1F2038]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((product) => (
          <article
            key={product.id}
            className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col justify-between gap-5 hover:border-[#5B49E0] transition-colors"
          >
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#5B49E0]">
                  {product.category} · {product.requiredHours === 1 ? '1인시 단독' : `${product.requiredHours}인시`}
                </span>
                <SecurityGradeIndicator grade={product.securityGrade} size="sm" />
              </div>

              <h3 className="text-lg font-bold text-[#1F2038]">{product.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{product.shortDesc}</p>

              <div className="pt-2 space-y-2 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">예상 소요 시간</span>
                  <span className="font-semibold text-[#1F2038] inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#5B49E0]" />
                    {product.requiredHours}인시 (기본 마감 {product.defaultDeadlineHour}:00)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 shrink-0">필요 역량 · 레벨</span>
                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    <span className="font-medium text-[#1F2038]">
                      {product.requiredSkills.join(' · ')}
                    </span>
                    <SkillLevelBadge level={product.minSkillLevel} compact />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">참고 인력 보수(가안)</span>
                  <span className="font-semibold text-[#1F2038] tabular-nums">
                    {formatKRW(product.estimatedPay)} (이용료 별도)
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectProduct(product)}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#1F2038] hover:bg-[#5B49E0] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <span>이 업무로 등록하기</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
};
