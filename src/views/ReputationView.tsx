import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  MessageSquarePlus,
  Filter,
  ShieldCheck,
  Award,
  Flag,
  ChevronDown,
  ChevronUp,
  Info,
  Building2,
  UserCheck,
  Sparkles,
  Layers,
} from 'lucide-react';
import {
  CompanyReview,
  ManagementStage,
  ReviewCriteriaScores,
  Talent,
  TalentReview,
  TalentSkillDetail,
  TaskRequest,
} from '../types/iljogak';
import { SKILL_LEVEL_CRITERIA, TASK_WORK_TYPES } from '../data/mockData';
import { getTalentSkillLevelForTask } from '../utils/matchingEngine';
import {
  classifyReview,
  extractKeywordsFromComment,
  FILTER_DEMO_PRESETS,
  summarizeTalentReputation,
} from '../utils/reviewFilter';
import { SkillLevelBadge } from '../components/CommonUI';

interface ReputationViewProps {
  talents: Talent[];
  selectedTalentId: string;
  onSelectTalentId: (id: string) => void;
  currentTask: TaskRequest;
  managementStage: ManagementStage;
  reviews: TalentReview[];
  onAddReview: (review: TalentReview) => void;
  onReplyReview: (reviewId: string, reply: string) => void;
  onAppealReview: (reviewId: string) => void;
  onReportReview: (reviewId: string) => void;
  companyReviews: CompanyReview[];
  onGoToManagement: () => void;
}

type SortMode = 'latest' | 'similar' | 'highest' | 'lowest';

export const ReputationView: React.FC<ReputationViewProps> = ({
  talents,
  selectedTalentId,
  onSelectTalentId,
  currentTask,
  managementStage,
  reviews,
  onAddReview,
  onReplyReview,
  onAppealReview,
  onReportReview,
  companyReviews,
  onGoToManagement,
}) => {
  const [viewTab, setViewTab] = useState<'talent' | 'company'>('talent');
  const [onlySimilarFilter, setOnlySimilarFilter] = useState<boolean>(false);
  const [sortMode, setSortMode] = useState<SortMode>('similar');
  const [expandedChipLabel, setExpandedChipLabel] = useState<string | null>(null);
  const [selectedSkillBasis, setSelectedSkillBasis] = useState<TalentSkillDetail | null>(null);
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState<string>('');

  const [composerCriteria, setComposerCriteria] = useState<ReviewCriteriaScores>({
    accuracy: 5,
    punctuality: 5,
    communication: 4,
    revision: 5,
    completeness: 5,
  });
  const [packSub, setPackSub] = useState({
    condition: 5,
    specCompliance: 5,
    labelAccuracy: 5,
    speed: 4,
  });
  const [inspectSub, setInspectSub] = useState({
    defectDetection: 5,
    criteriaCompliance: 5,
    recordAccuracy: 5,
    alertSpeed: 5,
  });
  const [composerComment, setComposerComment] = useState<string>('');
  const [composerRehire, setComposerRehire] = useState<boolean>(true);
  const [composerFeedback, setComposerFeedback] = useState<string | null>(null);
  const [hasSubmittedForTask, setHasSubmittedForTask] = useState<boolean>(false);

  const [demoInput, setDemoInput] = useState<string>(FILTER_DEMO_PRESETS[0].text);
  const [demoCompletedVerified, setDemoCompletedVerified] = useState<boolean>(true);
  const [demoRepeatedSpam, setDemoRepeatedSpam] = useState<boolean>(false);

  const selectedTalent = talents.find((t) => t.id === selectedTalentId) ?? talents[0];
  const talentReviews = useMemo(
    () => reviews.filter((r) => r.talentId === selectedTalent.id),
    [reviews, selectedTalent.id]
  );

  const summary = useMemo(
    () => summarizeTalentReputation(talentReviews, currentTask.taskType),
    [talentReviews, currentTask.taskType]
  );

  const typeBreakdowns = useMemo(() => {
    return TASK_WORK_TYPES.map((tType) => {
      const list = summary.publicReviews.filter((r) => r.taskType === tType);
      const avg =
        list.length === 0
          ? null
          : Math.round((list.reduce((s, r) => s + r.rating, 0) / list.length) * 10) / 10;
      return { taskType: tType, count: list.length, avg };
    });
  }, [summary.publicReviews]);

  const scopedReviews = onlySimilarFilter ? summary.similarReviews : summary.publicReviews;
  const criteriaAverages = useMemo(() => {
    if (scopedReviews.length === 0) return null;
    const sum = scopedReviews.reduce(
      (acc, r) => ({
        accuracy: acc.accuracy + r.criteria.accuracy,
        punctuality: acc.punctuality + r.criteria.punctuality,
        communication: acc.communication + r.criteria.communication,
        revision: acc.revision + r.criteria.revision,
        completeness: acc.completeness + r.criteria.completeness,
      }),
      { accuracy: 0, punctuality: 0, communication: 0, revision: 0, completeness: 0 }
    );
    const n = scopedReviews.length;
    return [
      { label: '정확도', score: Math.round((sum.accuracy / n) * 10) / 10 },
      { label: '납기 준수', score: Math.round((sum.punctuality / n) * 10) / 10 },
      { label: '소통', score: Math.round((sum.communication / n) * 10) / 10 },
      { label: '수정 대응', score: Math.round((sum.revision / n) * 10) / 10 },
      { label: '결과물 완성도', score: Math.round((sum.completeness / n) * 10) / 10 },
    ];
  }, [scopedReviews]);

  const packSubAverages = useMemo(() => {
    const list = summary.publicReviews.filter((r) => r.taskType === '포장' && r.criteria.packaging);
    if (list.length === 0) return null;
    const n = list.length;
    const tot = list.reduce(
      (acc, r) => ({
        condition: acc.condition + (r.criteria.packaging?.condition ?? 0),
        specCompliance: acc.specCompliance + (r.criteria.packaging?.specCompliance ?? 0),
        labelAccuracy: acc.labelAccuracy + (r.criteria.packaging?.labelAccuracy ?? 0),
        speed: acc.speed + (r.criteria.packaging?.speed ?? 0),
      }),
      { condition: 0, specCompliance: 0, labelAccuracy: 0, speed: 0 }
    );
    return [
      { label: '포장 상태', score: Math.round((tot.condition / n) * 10) / 10 },
      { label: '규격 준수', score: Math.round((tot.specCompliance / n) * 10) / 10 },
      { label: '라벨·송장 정확도', score: Math.round((tot.labelAccuracy / n) * 10) / 10 },
      { label: '작업 속도', score: Math.round((tot.speed / n) * 10) / 10 },
    ];
  }, [summary.publicReviews]);

  const inspectSubAverages = useMemo(() => {
    const list = summary.publicReviews.filter((r) => r.taskType === '제품 검수' && r.criteria.inspection);
    if (list.length === 0) return null;
    const n = list.length;
    const tot = list.reduce(
      (acc, r) => ({
        defectDetection: acc.defectDetection + (r.criteria.inspection?.defectDetection ?? 0),
        criteriaCompliance: acc.criteriaCompliance + (r.criteria.inspection?.criteriaCompliance ?? 0),
        recordAccuracy: acc.recordAccuracy + (r.criteria.inspection?.recordAccuracy ?? 0),
        alertSpeed: acc.alertSpeed + (r.criteria.inspection?.alertSpeed ?? 0),
      }),
      { defectDetection: 0, criteriaCompliance: 0, recordAccuracy: 0, alertSpeed: 0 }
    );
    return [
      { label: '불량 검출 정확도', score: Math.round((tot.defectDetection / n) * 10) / 10 },
      { label: '기준 준수', score: Math.round((tot.criteriaCompliance / n) * 10) / 10 },
      { label: '기록의 정확성', score: Math.round((tot.recordAccuracy / n) * 10) / 10 },
      { label: '이상 보고 신속성', score: Math.round((tot.alertSpeed / n) * 10) / 10 },
    ];
  }, [summary.publicReviews]);

  const talentLevelForCurrentTask = getTalentSkillLevelForTask(selectedTalent, currentTask);

  const fitAssessment = useMemo(() => {
    if (!selectedTalent.work24Certified) {
      return {
        level: '확인 필요' as const,
        lines: [
          '고용24 교육 이수 인증이 아직 완료되지 않아 현재 추천 대상에서 제외됩니다.',
          '인증 완료 후 동일 업무 유형 수행 이력을 확인할 수 있습니다.',
        ],
      };
    }
    if (selectedTalent.isNewNoReviews || summary.publicReviews.length === 0) {
      return {
        level: '확인 필요' as const,
        lines: [
          `고용24 인증 완료 · ${currentTask.taskType} Lv.1(입문) 신규 인재로, 아직 플랫폼 내 완료 평가가 없습니다.`,
          '신규 인재가 불이익을 받지 않도록 중립 점수가 적용되며 소규모 구간 배정을 검토할 수 있습니다.',
        ],
      };
    }
    if (
      talentLevelForCurrentTask >= currentTask.minSkillLevel &&
      summary.similarCount >= 3 &&
      (summary.similarAvg ?? 0) >= 4.5
    ) {
      return {
        level: '적합' as const,
        lines: [
          `${currentTask.taskType} Lv.${talentLevelForCurrentTask}(요구 Lv.${currentTask.minSkillLevel} 이상), ${summary.similarCount}건 평균 ${summary.similarAvg}점, 납기 ${selectedTalent.onTimeRate}% → 이 업무에 적합 가능성이 높습니다.`,
          summary.consChips.length > 0
            ? `참고: "${summary.consChips[0].label}"(${summary.consChips[0].count}건) 의견이 있어 사전 안내 기준을 함께 전달하면 좋습니다.`
            : '유사 업무 기준 반복된 주요 주의 사항이 확인되지 않았습니다.',
        ],
      };
    }
    if (summary.similarCount > 0 && summary.similarCount < 3) {
      return {
        level: '확인 필요' as const,
        lines: [
          `${currentTask.taskType} Lv.${talentLevelForCurrentTask}, 평가 ${summary.similarCount}건(3건 미만)으로 표본이 충분하지 않아 확인이 필요합니다.`,
          '타 업무 유형 역량 레벨 및 고용24 이수 과정 내용을 함께 참고해 최종 판단하시기 바랍니다.',
        ],
      };
    }
    if ((summary.similarAvg ?? 0) >= 3.8) {
      return {
        level: '보통' as const,
        lines: [
          `${currentTask.taskType} Lv.${talentLevelForCurrentTask}(요구 Lv.${currentTask.minSkillLevel}), 평균 ${summary.similarAvg}점(${summary.similarCount}건)으로 무난한 수행 가능성이 확인됩니다.`,
          '단점·주의 키워드 원문을 확인해 업무 특성에 맞는지 검토해 주세요.',
        ],
      };
    }
    return {
      level: '확인 필요' as const,
      lines: [
        `${currentTask.taskType} 유형의 직접 평가가 부족하거나 개선 의견이 있어 사전 확인이 필요합니다.`,
        '유사 업무 역량 레벨·평점이 높은 다른 후보와 비교 후 최종 판단하시기 바랍니다.',
      ],
    };
  }, [selectedTalent, summary, currentTask, talentLevelForCurrentTask]);

  const displayedReviews = useMemo(() => {
    const base = onlySimilarFilter
      ? talentReviews.filter((r) => r.taskType === currentTask.taskType)
      : [...talentReviews];

    return base.sort((a, b) => {
      if (sortMode === 'latest') return b.createdAt.localeCompare(a.createdAt);
      if (sortMode === 'highest') return b.rating - a.rating;
      if (sortMode === 'lowest') return a.rating - b.rating;
      const aSim = a.taskType === currentTask.taskType ? 1 : 0;
      const bSim = b.taskType === currentTask.taskType ? 1 : 0;
      if (bSim !== aSim) return bSim - aSim;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [talentReviews, onlySimilarFilter, currentTask.taskType, sortMode]);

  const demoFilterResult = useMemo(
    () =>
      classifyReview(demoInput, {
        completedVerified: demoCompletedVerified,
        repeatedSpam: demoRepeatedSpam,
      }),
    [demoInput, demoCompletedVerified, demoRepeatedSpam]
  );

  const handleSubmitNewReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerComment.trim()) return;

    const filterRes = classifyReview(composerComment, { completedVerified: true });
    const avg =
      Math.round(
        ((composerCriteria.accuracy +
          composerCriteria.punctuality +
          composerCriteria.communication +
          composerCriteria.revision +
          composerCriteria.completeness) /
          5) *
          10
      ) / 10;

    const newRev: TalentReview = {
      id: `rev-user-${Date.now()}`,
      talentId: selectedTalent.id,
      authorLabel: '김해 정밀부품 제조 소기업 (시범)',
      taskType: currentTask.taskType,
      rating: avg,
      criteria: {
        ...composerCriteria,
        ...(currentTask.taskType === '포장' ? { packaging: packSub } : {}),
        ...(currentTask.taskType === '제품 검수' ? { inspection: inspectSub } : {}),
      },
      comment: filterRes.processedText,
      originalComment:
        filterRes.status === 'masked_published' ? composerComment : undefined,
      createdAt: '2026-11-28',
      completedVerified: true,
      evidenceSubmitted:
        currentTask.taskType === '포장' || currentTask.taskType === '제품 검수',
      wouldRehire: composerRehire,
      status: filterRes.status,
      moderationReason: filterRes.reason,
      keywords: extractKeywordsFromComment(filterRes.processedText),
    };

    onAddReview(newRev);
    setHasSubmittedForTask(true);
    setComposerComment('');
    setComposerFeedback(`리뷰 처리 결과: ${filterRes.statusLabel} — ${filterRes.reason}`);
  };

  return (
    <div className="space-y-6">
      {/* Top Virtual Notice & Bidirectional View Toggle */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-[#5B49E0]">표시된 평점·리뷰는 발표용 가상 데이터입니다.</span>
            <span aria-hidden="true">·</span>
            <span>규칙 기반 AI 요약·필터링 시연 (분류 정확도는 실증 예정)</span>
          </div>
          <h2 className="text-xl font-bold text-[#1F2038]">업무 유형별 인재 평판 · 역량 레벨</h2>
        </div>

        <div className="inline-flex p-1 bg-[#F7F7FC] border border-slate-200 rounded-xl self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setViewTab('talent')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              viewTab === 'talent'
                ? 'bg-[#5B49E0] text-white'
                : 'text-slate-600 hover:text-[#1F2038]'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>인재 평판 보기</span>
          </button>
          <button
            type="button"
            onClick={() => setViewTab('company')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              viewTab === 'company'
                ? 'bg-[#1F2038] text-white'
                : 'text-slate-600 hover:text-[#1F2038]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>기업 평판 보기</span>
          </button>
        </div>
      </div>

      {viewTab === 'company' ? (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
          <div>
            <h3 className="text-lg font-bold text-[#1F2038]">기업 평판 (참여 인재가 작성한 평가)</h3>
            <p className="text-xs text-slate-600 mt-1">
              인재 역시 업무 종료 후 기업의 지시 명확성, 지급 신속성, 요구 범위 준수를 평가합니다.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 tabular-nums">
            <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200">
              <p className="text-xs text-slate-500">지시 명확성 평균</p>
              <p className="text-2xl font-bold text-[#5B49E0] mt-1">
                {(
                  companyReviews.reduce((s, r) => s + r.clarity, 0) /
                  Math.max(1, companyReviews.length)
                ).toFixed(1)}{' '}
                / 5.0
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200">
              <p className="text-xs text-slate-500">지급 신속성 평균</p>
              <p className="text-2xl font-bold text-[#1F2038] mt-1">
                {(
                  companyReviews.reduce((s, r) => s + r.paymentSpeed, 0) /
                  Math.max(1, companyReviews.length)
                ).toFixed(1)}{' '}
                / 5.0
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200">
              <p className="text-xs text-slate-500">요구 범위 준수 평균</p>
              <p className="text-2xl font-bold text-[#1F2038] mt-1">
                {(
                  companyReviews.reduce((s, r) => s + r.scopeCompliance, 0) /
                  Math.max(1, companyReviews.length)
                ).toFixed(1)}{' '}
                / 5.0
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {companyReviews.map((cr) => (
              <div key={cr.id} className="py-4 first:pt-1 last:pb-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                  <span className="font-bold text-[#1F2038]">
                    {cr.companyName} · 작성: {cr.authorAlias} ({cr.taskType})
                  </span>
                  <span>{cr.createdAt}</span>
                </div>
                <p className="text-sm text-slate-700">{cr.comment}</p>
                <p className="text-xs text-slate-500 tabular-nums">
                  지시 명확성 {cr.clarity} · 지급 신속성 {cr.paymentSpeed} · 범위 준수 {cr.scopeCompliance}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <>
          {/* Talent Selector Strip */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              {talents
                .filter((t) =>
                  ['t-a', 't-b', 't-c', 't-d', 't-e', 't-h', 't-i', 't-j', 't-l'].includes(t.id)
                )
                .map((t) => {
                const active = t.id === selectedTalent.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onSelectTalentId(t.id);
                      setExpandedChipLabel(null);
                      setSelectedSkillBasis(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                        : 'bg-[#F7F7FC] border-slate-200 text-[#1F2038] hover:border-[#5B49E0]'
                    }`}
                  >
                    {t.alias}
                    {t.id === 't-h'
                      ? ' · 포장↑'
                      : t.id === 't-i'
                        ? ' · 검수↑'
                        : t.id === 't-d'
                          ? ' · 포장·검수'
                          : t.isNewNoReviews
                            ? ' · 신규'
                            : !t.work24Certified
                              ? ' · 미인증'
                              : ''}
                  </button>
                );
              })}
            </div>
            <select
              value={selectedTalent.id}
              onChange={(e) => {
                onSelectTalentId(e.target.value);
                setExpandedChipLabel(null);
                setSelectedSkillBasis(null);
              }}
              aria-label="전체 인재 목록에서 선택"
              className="rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-1.5 text-xs font-semibold text-[#1F2038] shrink-0"
            >
              {talents.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.alias} · {t.region} · {t.workModes.join('/')}
                  {t.isNewNoReviews ? ' · 신규' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* (1) 인재 프로필 상단 */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-2xl font-bold text-[#1F2038]">{selectedTalent.alias}</h3>
                <span className="text-xs text-slate-500">
                  ({selectedTalent.region} · {selectedTalent.workModes.join('·')}
                  {selectedTalent.visitRegions.length > 0
                    ? ` / 방문: ${selectedTalent.visitRegions.join('·')}`
                    : ''})
                </span>
                {selectedTalent.work24Certified ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                    <Award className="w-3.5 h-3.5 text-emerald-600" />
                    고용24 인증 완료
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-bold">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                    인증 미완료
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600">
                {selectedTalent.work24CourseName
                  ? `${selectedTalent.work24CourseName} · ${selectedTalent.work24Hours}시간 이수`
                  : '고용24 교육 이수 내역 등록 대기'}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {selectedTalent.skillDetails.slice(0, 3).map((sd) => (
                  <SkillLevelBadge key={sd.skill} level={sd.level} skillName={sd.skill} />
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-3 gap-4 tabular-nums lg:border-l lg:border-slate-100 lg:pl-6">
              <div>
                <p className="text-xs text-slate-500 whitespace-nowrap">완료 건수</p>
                <p className="text-2xl font-bold text-[#1F2038] mt-1 whitespace-nowrap">
                  {selectedTalent.completedCount}건
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 whitespace-nowrap">납기 준수율</p>
                <p className="text-2xl font-bold text-[#5B49E0] mt-1 whitespace-nowrap">
                  {selectedTalent.completedCount > 0 ? `${selectedTalent.onTimeRate}%` : '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 whitespace-nowrap">기업 재의뢰율</p>
                <p className="text-2xl font-bold text-[#1F2038] mt-1 whitespace-nowrap">
                  {selectedTalent.completedCount > 0 ? `${selectedTalent.rehireRate}%` : '-'}
                </p>
              </div>
            </div>
          </section>

          {/* (2) 직무별 역량 레벨 섹션 (§5-6(2)) */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#5B49E0]" />
                <h3 className="text-base font-bold text-[#1F2038]">
                  직무별 역량 레벨 (Lv.1~5 · 자동 상승 구조)
                </h3>
              </div>
              <span className="text-xs text-slate-500">
                직무를 클릭하면 교육 이수·완료 건수·평점·납기 산정 근거를 확인할 수 있습니다
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {selectedTalent.skillDetails.map((sd) => {
                const isSelected = selectedSkillBasis?.skill === sd.skill;
                return (
                  <button
                    key={sd.skill}
                    type="button"
                    onClick={() => setSelectedSkillBasis(isSelected ? null : sd)}
                    className={`p-4 rounded-xl border text-left transition-colors space-y-2 ${
                      isSelected
                        ? 'border-[#5B49E0] bg-[#F7F7FC] ring-2 ring-[#5B49E0]/15'
                        : 'border-slate-200 bg-white hover:border-[#5B49E0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1F2038]">{sd.skill}</span>
                      {sd.promotionReady && (
                        <span className="px-2 py-0.5 rounded-md bg-[#D9F98F] text-[#1F2038] text-[10px] font-bold">
                          승급 직전
                        </span>
                      )}
                    </div>
                    <SkillLevelBadge level={sd.level} />
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      수행 {sd.completedCount}건 · 평점 {sd.avgRating !== null ? sd.avgRating.toFixed(1) : '-'} · 납기{' '}
                      {sd.completedCount > 0 ? `${sd.onTimeRate}%` : '-'}
                    </p>
                    {sd.nextLevelRemaining && (
                      <p className="text-[11px] text-[#5B49E0] font-medium leading-snug">
                        {sd.nextLevelRemaining}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {selectedSkillBasis && (
              <div className="p-4 rounded-xl bg-[#F7F7FC] border border-[#5B49E0]/40 space-y-2 text-xs">
                <p className="font-bold text-[#1F2038]">
                  [{selectedSkillBasis.skill}] Lv.{selectedSkillBasis.level} 산정 근거 상세
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <p className="text-slate-500">고용24 교육 이수</p>
                    <p className="font-bold text-[#1F2038] mt-0.5">{selectedSkillBasis.work24Hours}시간</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <p className="text-slate-500">해당 직무 완료</p>
                    <p className="font-bold text-[#1F2038] mt-0.5">{selectedSkillBasis.completedCount}건</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <p className="text-slate-500">해당 직무 평점</p>
                    <p className="font-bold text-[#5B49E0] mt-0.5">
                      {selectedSkillBasis.avgRating !== null ? `${selectedSkillBasis.avgRating}점` : '신규'}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200">
                    <p className="text-slate-500">납기 준수율</p>
                    <p className="font-bold text-[#1F2038] mt-0.5">
                      {selectedSkillBasis.completedCount > 0 ? `${selectedSkillBasis.onTimeRate}%` : '-'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Level 1~5 System Reference */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-1">
              {SKILL_LEVEL_CRITERIA.map((lvl) => (
                <div
                  key={lvl.level}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-[11px]"
                >
                  <p className="font-bold text-[#1F2038]">
                    Lv.{lvl.level} {lvl.name}
                  </p>
                  <p className="text-slate-600 leading-snug">{lvl.summary}</p>
                </div>
              ))}
            </div>

            <div className="text-xs text-slate-500 space-y-0.5">
              <p>
                ※ 레벨 기준은 가안이며 직무별 실증 후 확정됩니다. 레벨은 성실성·인성이 아닌 교육 이수와 수행 기록 기준입니다.
              </p>
              <p>※ 신규 인재는 Lv.1(입문)에서 시작하며 초기 참여에 불이익이 없도록 운영합니다.</p>
            </div>
          </section>

          {/* (3) 업무 유형별 평점 + (4) 적합도 판정 카드 */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#1F2038]">업무 유형별 평점 (핵심)</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    단순 전체 평균이 아니라 내 업무({currentTask.taskType})와 같은 유형의 평가를 분리해 보여줍니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOnlySimilarFilter((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                    onlySimilarFilter
                      ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                      : 'bg-[#F7F7FC] border-slate-200 text-[#1F2038] hover:border-[#5B49E0]'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>내 업무와 유사한 일만 보기</span>
                </button>
              </div>

              {selectedTalent.isNewNoReviews || summary.publicReviews.length === 0 ? (
                <div className="p-5 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-1.5">
                  <p className="text-sm font-bold text-[#1F2038]">신규 · 평가 없음</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    아직 완료된 업무 리뷰가 없습니다. 신규 인재가 불이익을 받지 않도록 평점 대신 고용24 교육 이수
                    인증과 Lv.1(입문) · 중립 매칭 점수를 기준으로 검토합니다.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 tabular-nums">
                    {typeBreakdowns.map((tb) => {
                      const isCurrentType = tb.taskType === currentTask.taskType;
                      const lowSample = tb.count > 0 && tb.count < 3;
                      return (
                        <div
                          key={tb.taskType}
                          className={`p-3.5 rounded-xl border space-y-1 ${
                            isCurrentType
                              ? 'border-[#5B49E0] bg-[#F7F7FC]'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <p className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                            {tb.taskType}
                            {isCurrentType ? ' · 현재' : ''}
                          </p>
                          {tb.count === 0 ? (
                            <p className="text-sm text-slate-400 font-medium pt-1">평가 없음</p>
                          ) : lowSample ? (
                            <>
                              <p className="text-base font-medium text-slate-600 pt-0.5">
                                {tb.avg}점 ({tb.count}건)
                              </p>
                              <p className="text-[11px] font-semibold text-amber-800">
                                평가 3건 미만 · 참고용
                              </p>
                            </>
                          ) : (
                            <p className="text-xl font-bold text-[#1F2038] pt-0.5">
                              {tb.avg} <span className="text-xs font-normal text-slate-500">({tb.count}건)</span>
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {summary.relatedType && summary.relatedCount > 0 && (
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-2 text-xs text-emerald-950">
                      <span>
                        <strong>포장·검수 계열 관련 경험 (보조 지표):</strong>{' '}
                        {summary.relatedType} {summary.relatedAvg?.toFixed(1)}점 ({summary.relatedCount}건)
                      </span>
                      <span className="text-[11px] text-emerald-800 whitespace-nowrap">
                        직접 유형보다 낮은 보조 참고
                      </span>
                    </div>
                  )}

                  {criteriaAverages && (
                    <div className="pt-2 space-y-2.5">
                      <p className="text-xs font-bold text-slate-600">
                        공통 세부 항목 평점 ({onlySimilarFilter ? `${currentTask.taskType} 기준` : '공개 리뷰 전체'})
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 tabular-nums">
                        {criteriaAverages.map((c) => (
                          <div key={c.label} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-slate-600 font-medium">{c.label}</span>
                              <span className="font-bold text-[#1F2038]">{c.score} / 5.0</span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#5B49E0]"
                                style={{ width: `${(c.score / 5) * 100}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {packSubAverages && (
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <p className="text-xs font-bold text-amber-900">
                        포장 전용 세부 지표 평균
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                        {packSubAverages.map((item) => (
                          <div key={item.label} className="p-2.5 rounded-xl bg-[#F7F7FC] border border-slate-200">
                            <p className="text-[11px] text-slate-500">{item.label}</p>
                            <p className="text-sm font-bold text-[#1F2038] mt-0.5">{item.score} / 5</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {inspectSubAverages && (
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <p className="text-xs font-bold text-emerald-900">
                        제품 검수 전용 세부 지표 평균
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                        {inspectSubAverages.map((item) => (
                          <div key={item.label} className="p-2.5 rounded-xl bg-[#F7F7FC] border border-slate-200">
                            <p className="text-[11px] text-slate-500">{item.label}</p>
                            <p className="text-sm font-bold text-[#1F2038] mt-0.5">{item.score} / 5</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col justify-between gap-5">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-[#1F2038]">나와 비슷한 일에 맞을까?</h3>
                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                      fitAssessment.level === '적합'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : fitAssessment.level === '보통'
                          ? 'bg-[#F7F7FC] text-[#5B49E0] border-[#5B49E0]/30'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                    }`}
                  >
                    판정: {fitAssessment.level}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#5B49E0]">
                      비교 기준: {currentTask.title} ({currentTask.taskType})
                    </span>
                    <SkillLevelBadge level={talentLevelForCurrentTask} compact />
                  </div>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {fitAssessment.lines.map((line, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-bold text-[#5B49E0] shrink-0">·</span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-500">
                <p>※ 적합도 안내는 참고용이며, 최종 배정 판단은 기업 담당자가 결정합니다.</p>
                {(currentTask.taskType === '포장' || currentTask.taskType === '제품 검수') && (
                  <p className="font-semibold text-slate-700">
                    ※ 최종 품질 책임은 기업에 있음: 검수·포장 기준표 제시 및 출고 전 최종 승인은 기업 담당자가 확정합니다.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* (5) AI Pros & Cons Summary (Green pros / Amber cons, NEVER red) */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#5B49E0]" />
                <h3 className="text-base font-bold text-[#1F2038]">AI 장단점 요약 (근거 리뷰 연결)</h3>
              </div>
              <span className="text-xs text-slate-500">
                칩을 클릭하면 해당 키워드의 근거가 된 리뷰 원문이 아래에 펼쳐집니다
              </span>
            </div>

            {summary.prosChips.length === 0 && summary.consChips.length === 0 ? (
              <p className="text-xs text-slate-500">
                요약할 공개 리뷰 키워드가 아직 충분하지 않습니다.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-emerald-800">장점 요약 (반복 긍정 키워드)</p>
                  <div className="flex flex-wrap gap-2">
                    {summary.prosChips.map((chip) => {
                      const active = expandedChipLabel === chip.label;
                      return (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() =>
                            setExpandedChipLabel(active ? null : chip.label)
                          }
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          <span>{chip.label} · 리뷰 {chip.count}건</span>
                          {active ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-amber-800">단점 · 주의 요약 (개선 의견)</p>
                  {summary.consChips.length === 0 ? (
                    <p className="text-xs text-slate-500">반복된 주의·개선 키워드가 없습니다.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {summary.consChips.map((chip) => {
                        const active = expandedChipLabel === chip.label;
                        return (
                          <button
                            key={chip.label}
                            type="button"
                            onClick={() =>
                              setExpandedChipLabel(active ? null : chip.label)
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                              active
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            <span>{chip.label} · 리뷰 {chip.count}건</span>
                            {active ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {expandedChipLabel && (
              <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-2.5">
                <p className="text-xs font-bold text-[#1F2038]">
                  "{expandedChipLabel}" 근거 리뷰 원문 목록
                </p>
                {summary.publicReviews
                  .filter((r) => r.keywords.includes(expandedChipLabel))
                  .map((r) => (
                    <div key={r.id} className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-1">
                      <div className="flex justify-between text-slate-500 tabular-nums">
                        <span>
                          {r.authorLabel} · {r.taskType} · {r.rating}점
                        </span>
                        <span>{r.createdAt}</span>
                      </div>
                      <p className="text-[#1F2038]">{r.comment}</p>
                    </div>
                  ))}
              </div>
            )}

            <p className="text-xs text-slate-500">
              AI 요약은 공개된 리뷰를 바탕으로 한 참고 정보이며, 최종 판단은 이용자가 합니다.
            </p>
          </section>

          {/* (6) 리뷰 목록 */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#1F2038]">
                  리뷰 목록 ({displayedReviews.length}건)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  평점이 낮은 정상 리뷰도 숨기지 않고 게시하며, 악의적 의심·미완료 건만 분류 사유와 함께 분리 표시합니다.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'similar', label: '유사 업무순' },
                    { id: 'latest', label: '최신순' },
                    { id: 'highest', label: '평점 높은순' },
                    { id: 'lowest', label: '평점 낮은순' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortMode(s.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap ${
                      sortMode === s.id
                        ? 'bg-[#1F2038] border-[#1F2038] text-white'
                        : 'bg-[#F7F7FC] border-slate-200 text-slate-600'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {displayedReviews.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">표시할 리뷰가 없습니다.</p>
            ) : (
              <div className="space-y-3">
                {displayedReviews.map((rev) => {
                  const isModeratedHidden = rev.status === 'held' || rev.status === 'under_review';
                  return (
                    <article
                      key={rev.id}
                      className={`p-4 rounded-xl border space-y-3 ${
                        isModeratedHidden
                          ? 'bg-slate-50 border-slate-300'
                          : 'bg-[#F7F7FC]/60 border-slate-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2 text-slate-600 tabular-nums">
                          <span className="font-bold text-[#1F2038]">기업 ({rev.authorLabel})</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#5B49E0]">{rev.taskType}</span>
                          <span aria-hidden="true">·</span>
                          <span>{rev.createdAt}</span>
                          {rev.completedVerified && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <ShieldCheck className="w-3.5 h-3.5" /> 업무 완료 인증
                              </span>
                            </>
                          )}
                          {rev.evidenceSubmitted && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-[#5B49E0] font-semibold">
                                수행 증빙 제출
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-2 tabular-nums">
                          {rev.status === 'published' && (
                            <span className="font-bold text-[#1F2038]">평점 {rev.rating.toFixed(1)}</span>
                          )}
                          {rev.status === 'masked_published' && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                              개인정보 마스킹 후 게시 · {rev.rating.toFixed(1)}
                            </span>
                          )}
                          {rev.status === 'held' && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-950 font-bold">
                              {rev.moderationReason?.includes('사실 확인')
                                ? '사실 확인 필요 (게시 보류 · 집계 제외)'
                                : '게시 보류 (집계 제외)'}
                            </span>
                          )}
                          {rev.status === 'under_review' && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-800 font-bold">
                              검토 중 (신뢰도 낮음 · 집계 제외)
                            </span>
                          )}
                        </div>
                      </div>

                      {isModeratedHidden ? (
                        <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1.5 text-xs">
                          <p className="font-bold text-slate-800">
                            분류 안내: {rev.moderationReason}
                          </p>
                          <p className="text-slate-500">원문(관리자·당사자 확인용): {rev.comment}</p>
                        </div>
                      ) : (
                        <>
                          <p className="text-sm text-[#1F2038] leading-relaxed">{rev.comment}</p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 tabular-nums">
                            <span>정확도 {rev.criteria.accuracy}</span>
                            <span>납기 {rev.criteria.punctuality}</span>
                            <span>소통 {rev.criteria.communication}</span>
                            <span>수정 {rev.criteria.revision}</span>
                            <span>완성도 {rev.criteria.completeness}</span>
                            {rev.criteria.packaging && (
                              <>
                                <span>· 포장상태 {rev.criteria.packaging.condition}</span>
                                <span>규격 {rev.criteria.packaging.specCompliance}</span>
                                <span>라벨 {rev.criteria.packaging.labelAccuracy}</span>
                                <span>속도 {rev.criteria.packaging.speed}</span>
                              </>
                            )}
                            {rev.criteria.inspection && (
                              <>
                                <span>· 불량검출 {rev.criteria.inspection.defectDetection}</span>
                                <span>기준준수 {rev.criteria.inspection.criteriaCompliance}</span>
                                <span>기록정확 {rev.criteria.inspection.recordAccuracy}</span>
                                <span>이상보고 {rev.criteria.inspection.alertSpeed}</span>
                              </>
                            )}
                          </div>
                        </>
                      )}

                      {rev.talentReply && (
                        <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs space-y-1">
                          <p className="font-bold text-[#5B49E0]">{selectedTalent.alias} 답글</p>
                          <p className="text-slate-700">{rev.talentReply}</p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                        {!isModeratedHidden && !rev.talentReply && (
                          <button
                            type="button"
                            onClick={() => {
                              setReplyOpenId(replyOpenId === rev.id ? null : rev.id);
                              setReplyDraft('');
                            }}
                            className="font-semibold text-[#5B49E0] hover:underline"
                          >
                            인재 답글 달기
                          </button>
                        )}
                        {!isModeratedHidden && (
                          rev.reportedByTalent ? (
                            <span className="text-amber-800 font-semibold">
                              신고 접수됨 · 담당자 검토 중
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onReportReview(rev.id)}
                              className="inline-flex items-center gap-1 text-slate-500 hover:text-amber-800 font-medium"
                            >
                              <Flag className="w-3 h-3" />
                              <span>부당한 리뷰 신고</span>
                            </button>
                          )
                        )}
                        {isModeratedHidden && (
                          rev.appealedByAuthor ? (
                            <span className="text-[#5B49E0] font-semibold">
                              작성자 이의 제기 완료 · 담당자 검토 중
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onAppealReview(rev.id)}
                              className="px-3 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-semibold text-[#1F2038]"
                            >
                              보류·제외 결정 이의 제기
                            </button>
                          )
                        )}
                      </div>

                      {replyOpenId === rev.id && (
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={replyDraft}
                            onChange={(e) => setReplyDraft(e.target.value)}
                            placeholder="사실 확인 또는 감사 답글을 입력하세요 (1회)"
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!replyDraft.trim()) return;
                              onReplyReview(rev.id, replyDraft.trim());
                              setReplyOpenId(null);
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-[#5B49E0] text-white text-xs font-semibold"
                          >
                            등록
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* (7) 리뷰 작성 */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="w-4 h-4 text-[#5B49E0]" />
                <h3 className="text-base font-bold text-[#1F2038]">
                  완료 업무 리뷰 작성 ({selectedTalent.alias} · {currentTask.taskType})
                </h3>
              </div>
              <span className="text-xs text-slate-500">업무당 1회 · 완료 인증된 건만 작성 가능</span>
            </div>

            {managementStage < 5 ? (
              <div className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-700 leading-relaxed">
                  미수행·허위 리뷰 방지를 위해 <strong>업무 관리의 검수·정산(5단계) 완료 후</strong>에만 리뷰 작성이 활성화됩니다.
                </p>
                <button
                  type="button"
                  onClick={onGoToManagement}
                  className="px-4 py-2 rounded-xl bg-[#1F2038] hover:bg-[#5B49E0] text-white text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  업무 관리에서 검수·정산 완료하기
                </button>
              </div>
            ) : hasSubmittedForTask ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <p className="font-bold">리뷰 작성이 완료되었습니다 (업무당 1회 제한).</p>
                {composerFeedback && <p>{composerFeedback}</p>}
              </div>
            ) : (
              <form onSubmit={handleSubmitNewReview} className="space-y-4">
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
                  사실에 근거해 업무 수행 내용 중심으로 작성해 주세요. 욕설·인신공격·개인정보는 제외됩니다.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {(
                    [
                      { key: 'accuracy', label: '정확도' },
                      { key: 'punctuality', label: '납기 준수' },
                      { key: 'communication', label: '소통' },
                      { key: 'revision', label: '수정 대응' },
                      { key: 'completeness', label: '결과물 완성도' },
                    ] as const
                  ).map((item) => (
                    <label key={item.key} className="space-y-1 text-xs">
                      <span className="block font-semibold text-slate-600">{item.label}</span>
                      <select
                        value={composerCriteria[item.key]}
                        onChange={(e) =>
                          setComposerCriteria((prev) => ({
                            ...prev,
                            [item.key]: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 bg-[#F7F7FC] px-2.5 py-1.5 font-semibold"
                      >
                        {[5, 4, 3, 2, 1].map((v) => (
                          <option key={v} value={v}>
                            {v}점
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>

                {currentTask.taskType === '포장' && (
                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(
                      [
                        { key: 'condition', label: '포장 상태' },
                        { key: 'specCompliance', label: '규격 준수' },
                        { key: 'labelAccuracy', label: '라벨·송장 정확도' },
                        { key: 'speed', label: '작업 속도' },
                      ] as const
                    ).map((item) => (
                      <label key={item.key} className="space-y-1 text-xs">
                        <span className="block font-semibold text-amber-950">{item.label}</span>
                        <select
                          value={packSub[item.key]}
                          onChange={(e) =>
                            setPackSub((prev) => ({
                              ...prev,
                              [item.key]: Number(e.target.value),
                            }))
                          }
                          className="w-full rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 font-semibold"
                        >
                          {[5, 4, 3, 2, 1].map((v) => (
                            <option key={v} value={v}>{v}점</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                )}

                {currentTask.taskType === '제품 검수' && (
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(
                      [
                        { key: 'defectDetection', label: '불량 검출 정확도' },
                        { key: 'criteriaCompliance', label: '기준 준수' },
                        { key: 'recordAccuracy', label: '기록의 정확성' },
                        { key: 'alertSpeed', label: '이상 보고 신속성' },
                      ] as const
                    ).map((item) => (
                      <label key={item.key} className="space-y-1 text-xs">
                        <span className="block font-semibold text-emerald-950">{item.label}</span>
                        <select
                          value={inspectSub[item.key]}
                          onChange={(e) =>
                            setInspectSub((prev) => ({
                              ...prev,
                              [item.key]: Number(e.target.value),
                            }))
                          }
                          className="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 font-semibold"
                        >
                          {[5, 4, 3, 2, 1].map((v) => (
                            <option key={v} value={v}>{v}점</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                )}

                <textarea
                  rows={3}
                  value={composerComment}
                  onChange={(e) => setComposerComment(e.target.value)}
                  placeholder="수행 결과, 납기, 소통 등 구체적인 업무 내용을 작성해 주세요."
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm"
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="font-semibold text-slate-700">
                      이 업무 유형({currentTask.taskType})을 다시 맡기겠습니까?
                    </span>
                    <button
                      type="button"
                      onClick={() => setComposerRehire(true)}
                      className={`px-3 py-1 rounded-lg border font-semibold ${
                        composerRehire
                          ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      예
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposerRehire(false)}
                      className={`px-3 py-1 rounded-lg border font-semibold ${
                        !composerRehire
                          ? 'bg-[#1F2038] border-[#1F2038] text-white'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      아니오
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
                  >
                    AI 필터 점검 후 리뷰 등록
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* (8) AI 리뷰 필터링 + (9) 필터 시연 패널 */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#1F2038]">
                  AI 리뷰 필터링 시연 패널 (규칙 기반 키워드 사전)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  실제 AI 모델 연동이 아닌 JSON 키워드 사전 기반 규칙 시연입니다. 부정적 평가와 악의적 인신공격을 구분합니다.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#5B49E0] whitespace-nowrap">
                분류 정확도는 실증 예정
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {FILTER_DEMO_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setDemoInput(preset.text);
                    setDemoCompletedVerified(preset.completedVerified);
                    setDemoRepeatedSpam(preset.repeatedSpam);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-[#1F2038] whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 space-y-3">
                <label className="block text-xs font-semibold text-slate-600">
                  테스트 리뷰 문장 직접 입력
                </label>
                <textarea
                  rows={3}
                  value={demoInput}
                  onChange={(e) => setDemoInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3.5 py-2.5 text-sm text-[#1F2038]"
                />
                <div className="flex flex-wrap gap-4 text-xs text-slate-700">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={demoCompletedVerified}
                      onChange={(e) => setDemoCompletedVerified(e.target.checked)}
                      className="rounded accent-[#5B49E0]"
                    />
                    <span>업무 완료 이력 있음</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={demoRepeatedSpam}
                      onChange={(e) => setDemoRepeatedSpam(e.target.checked)}
                      className="rounded accent-[#5B49E0]"
                    />
                    <span>동일 작성자 반복 저평점 · 스팸</span>
                  </label>
                </div>
              </div>

              <div className="lg:col-span-6 p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-600">실시간 분류 결과</span>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                      demoFilterResult.status === 'published'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : demoFilterResult.status === 'masked_published' ||
                            demoFilterResult.status === 'held'
                          ? 'bg-amber-50 text-amber-900 border-amber-200'
                          : 'bg-slate-200 text-slate-800 border-slate-300'
                    }`}
                  >
                    {demoFilterResult.statusLabel}
                  </span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">
                  <strong>분류 사유:</strong> {demoFilterResult.reason}
                </p>

                <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-[#1F2038]">
                  <p className="text-[11px] font-semibold text-slate-400 mb-1">표시 결과 미리보기</p>
                  <p>{demoFilterResult.processedText || '(내용을 입력해 주세요)'}</p>
                </div>

                <p className="text-[11px] text-slate-500">
                  평점 집계 반영 여부: {demoFilterResult.countedInRating ? '반영됨' : '집계 제외'} · 탐지 기준:{' '}
                  {demoFilterResult.matchedRules.join(', ')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600 pt-1">
              <Info className="w-4 h-4 text-slate-500 shrink-0" />
              <span>AI는 분류를 보조하고, 최종 판단은 담당자가 확인합니다.</span>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
