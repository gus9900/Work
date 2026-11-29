import React from 'react';
import { Clock, ArrowRight, MapPin } from 'lucide-react';
import { TaskCategory, TaskProduct } from '../types/iljogak';
import { TASK_CATEGORIES } from '../data/mockData';
import {
  formatKRW,
  SecurityGradeIndicator,
  SkillLevelBadge,
  TaskTypeBadge,
} from '../components/CommonUI';

interface StoreViewProps {
  products: TaskProduct[];
  selectedCategories: TaskCategory[];
  onToggleCategory: (category: TaskCategory | 'ALL') => void;
  onSelectProduct: (product: TaskProduct) => void;
}

export const StoreView: React.FC<StoreViewProps> = ({
  products,
  selectedCategories,
  onToggleCategory,
  onSelectProduct,
}) => {
  const isAll = selectedCategories.length === 0;
  const filtered = isAll
    ? products
    : products.filter((p) => selectedCategories.includes(p.category));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2038]">
            업무 상품 스토어 (전체 {products.length}개 표준 상품)
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            원격 5종(사무, 홍보, 온라인 판매)과 현장 방문 5종(포장, 제품 검수, 묶음)을 다중 선택으로 비교하세요.
          </p>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F7F7FC] border border-slate-200 rounded-xl self-start lg:self-auto"
          role="group"
          aria-label="업무 카테고리 다중 필터"
        >
          <button
            type="button"
            aria-pressed={isAll}
            onClick={() => onToggleCategory('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              isAll
                ? 'bg-[#5B49E0] text-white'
                : 'text-slate-600 hover:text-[#1F2038]'
            }`}
          >
            전체 ({products.length})
          </button>
          {TASK_CATEGORIES.map((cat) => {
            const active = selectedCategories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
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
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <TaskTypeBadge
                    category={product.category}
                    taskType={product.taskType}
                    workMode={product.workMode}
                    compact
                  />
                  {product.isPackInspectBundle && (
                    <TaskTypeBadge category="포장" taskType="제품 검수" compact />
                  )}
                </div>
                <SecurityGradeIndicator grade={product.securityGrade} size="sm" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-[#1F2038]">{product.title}</h3>
                {product.isPackInspectBundle && (
                  <p className="text-[11px] font-bold text-[#5B49E0] mt-0.5">
                    교차 검증 묶음 (포장 담당 외 별도 인력이 최종 검수)
                  </p>
                )}
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">{product.shortDesc}</p>

              {product.workMode === '현장 방문' && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-1.5 text-[11px] text-amber-950">
                  <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    {product.onsiteSafetyNotice ??
                      '현장 방문 필요 · 근무 장소(시·군) · 안전수칙 확인 필요'}
                  </span>
                </div>
              )}

              <div className="pt-2 space-y-2 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">예상 소요 시간</span>
                  <span className="font-semibold text-[#1F2038] inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#5B49E0]" />
                    {product.requiredHours === 1
                      ? '1인시 단독'
                      : `${product.requiredHours}인시`}{' '}
                    (기본 마감 {product.defaultDeadlineHour}:00)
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
