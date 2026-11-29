import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  Calendar,
  Award,
  Check,
  X,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Lock,
  Flag,
  Building2,
} from 'lucide-react';
import {
  CompanyReview,
  OfferedTaskItem,
  Talent,
  TalentReview,
} from '../types/iljogak';
import { TALENTS, TASK_WORK_TYPES } from '../data/mockData';
import { formatKRW, SecurityGradeIndicator } from '../components/CommonUI';
import { summarizeTalentReputation } from '../utils/reviewFilter';

interface TalentWorkspaceViewProps {
  offeredTasks: OfferedTaskItem[];
  onRespondOffer: (id: string, status: '수락' | '거절') => void;
  reviews: TalentReview[];
  onReplyReview: (reviewId: string, reply: string) => void;
  onReportReview: (reviewId: string) => void;
  onAddCompanyReview: (review: CompanyReview) => void;
}

const DAYS = ['월', '화', '수', '목', '금'];
const SLOTS = ['09:00–12:00', '12:00–15:00', '15:00–18:00'];

export const TalentWorkspaceView: React.FC<TalentWorkspaceViewProps> = ({
  offeredTasks,
  onRespondOffer,
  reviews,
  onReplyReview,
  onReportReview,
  onAddCompanyReview,
}) => {
  const [profileMode, setProfileMode] = useState<'existing' | 'new'>('existing');
  const [newApplicantLinked, setNewApplicantLinked] = useState<boolean>(false);
  const [showCourseGuideModal, setShowCourseGuideModal] = useState<boolean>(false);

  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState<string>('');

  // Company evaluation state (bidirectional evaluation)
  const [compClarity, setCompClarity] = useState<number>(5);
  const [compPayment, setCompPayment] = useState<number>(5);
  const [compScope, setCompScope] = useState<number>(5);
  const [compComment, setCompComment] = useState<string>('');
  const [compSubmitted, setCompSubmitted] = useState<boolean>(false);

  const currentTalent: Talent = TALENTS[0]; // 인재 A
  const newTalent: Talent = TALENTS[4]; // 인재 E (신규 · 평가 없음)

  const [availability, setAvailability] = useState<Record<string, boolean>>({
    '월-09:00–12:00': true,
    '화-09:00–12:00': true,
    '수-09:00–12:00': true,
    '목-09:00–12:00': true,
    '금-09:00–12:00': true,
    '수-12:00–15:00': true,
  });

  const toggleSlot = (key: string) => {
    setAvailability((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const completedHistory = [
    {
      id: 'h1',
      date: '2026-11-24',
      title: '공개 카탈로그 80건 규격 정리',
      hours: '3시간',
      pay: 54000,
      result: '납기 준수 완료',
    },
    {
      id: 'h2',
      date: '2026-11-18',
      title: '월간 발주·입고 시트 통합',
      hours: '3시간',
      pay: 54000,
      result: '납기 준수 완료',
    },
    {
      id: 'h3',
      date: '2026-11-11',
      title: '신제품 홍보 문안 오탈자 교정',
      hours: '2시간',
      pay: 36000,
      result: '납기 준수 완료',
    },
  ];

  const isCertified = profileMode === 'existing' || newApplicantLinked;

  const displayedCourse =
    profileMode === 'existing'
      ? {
          name: currentTalent.work24CourseName ?? '소기업 사무·엑셀 데이터 정리 과정 (가상)',
          hours: currentTalent.work24Hours ?? 24,
          date: currentTalent.work24CompletedDate ?? '2026-09-18',
        }
      : newApplicantLinked
        ? {
            name: '소기업 사무·엑셀 데이터 정리 과정 (가상)',
            hours: 24,
            date: '2026-11-12',
          }
        : null;

  const myReviews = useMemo(
    () =>
      profileMode === 'existing'
        ? reviews.filter((r) => r.talentId === currentTalent.id)
        : [],
    [profileMode, reviews, currentTalent.id]
  );

  const mySummary = useMemo(
    () => summarizeTalentReputation(myReviews, '자료 정리'),
    [myReviews]
  );

  const myTypeAverages = useMemo(() => {
    return TASK_WORK_TYPES.map((tType) => {
      const list = mySummary.publicReviews.filter((r) => r.taskType === tType);
      const avg =
        list.length === 0
          ? null
          : Math.round((list.reduce((s, r) => s + r.rating, 0) / list.length) * 10) / 10;
      return { taskType: tType, count: list.length, avg };
    });
  }, [mySummary.publicReviews]);

  const handleSubmitCompanyReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compComment.trim()) return;
    onAddCompanyReview({
      id: `crev-${Date.now()}`,
      companyName: '김해 정밀부품 제조 소기업 (가상)',
      authorAlias: profileMode === 'existing' ? currentTalent.alias : newTalent.alias,
      taskType: '자료 정리',
      clarity: compClarity,
      paymentSpeed: compPayment,
      scopeCompliance: compScope,
      comment: compComment.trim(),
      createdAt: '2026-11-28',
    });
    setCompSubmitted(true);
    setCompComment('');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & Mode Toggle */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1F2038]">개인용 인재 워크스페이스</h2>
          <p className="text-sm text-slate-600 mt-1">
            고용24 교육 이수 인증으로 신분과 기본 역량이 확인된 인재만 참여하며, 별도의 직무 테스트는 두지 않습니다.
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#F7F7FC] border border-slate-200 rounded-xl self-start lg:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setProfileMode('existing')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              profileMode === 'existing'
                ? 'bg-[#5B49E0] text-white'
                : 'text-slate-600 hover:text-[#1F2038]'
            }`}
          >
            인증 인재 (인재 A)
          </button>
          <button
            type="button"
            onClick={() => {
              setProfileMode('new');
              setNewApplicantLinked(false);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              profileMode === 'new'
                ? 'bg-[#5B49E0] text-white'
                : 'text-slate-600 hover:text-[#1F2038]'
            }`}
          >
            신규 인재 (인증 미완료 · 평가 없음)
          </button>
        </div>
      </div>

      {/* Work24 Certification Status Panel */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#5B49E0]" />
              <h3 className="text-base font-bold text-[#1F2038]">
                고용24 교육 이수 인증 연동 (시뮬레이션)
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              고용24 계정 연동 시 교육 과정명·이수 시간·이수일이 자동 반영됩니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {profileMode === 'new' && !newApplicantLinked && (
              <button
                type="button"
                onClick={() => setNewApplicantLinked(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs font-semibold whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>고용24 계정 연동 시뮬레이션</span>
              </button>
            )}
            {profileMode === 'new' && newApplicantLinked && (
              <button
                type="button"
                onClick={() => setNewApplicantLinked(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 whitespace-nowrap"
              >
                <span>연동 전(인증 미완료) 상태로 되돌리기</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowCourseGuideModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-[#F7F7FC] hover:bg-slate-200 text-[#1F2038] text-xs font-semibold whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>고용24 교육 안내</span>
            </button>
          </div>
        </div>

        {isCertified && displayedCourse ? (
          <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-[#5B49E0]/30 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>고용24 교육 이수 인증</span>
              </div>
              <p className="text-base font-bold text-[#1F2038] pt-1">{displayedCourse.name}</p>
            </div>
            <div className="md:col-span-7 grid grid-cols-3 gap-4 text-xs tabular-nums">
              <div>
                <p className="text-slate-500">이수 시간</p>
                <p className="text-sm font-bold text-[#1F2038] mt-0.5">{displayedCourse.hours}시간</p>
              </div>
              <div>
                <p className="text-slate-500">이수일</p>
                <p className="text-sm font-bold text-[#1F2038] mt-0.5">{displayedCourse.date}</p>
              </div>
              <div>
                <p className="text-slate-500">매칭 참여 상태</p>
                <p className="text-sm font-bold text-[#5B49E0] mt-0.5">추천 대상 포함</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-red-50/70 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-100 border border-red-300 text-red-800 text-xs font-bold">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <span>인증 미완료</span>
              </div>
              <p className="text-sm font-bold text-red-950">
                고용24 교육 이수 내역이 확인되지 않아 현재 기업 매칭 추천 대상에서 제외됩니다.
              </p>
              <p className="text-xs text-red-800">
                별도 직무 테스트 대신 고용24 연계 교육 이수 인증 완료 후 즉시 업무 제안을 받을 수 있습니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCourseGuideModal(true)}
              className="px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 self-start sm:self-center"
            >
              고용24 교육 과정 안내 확인
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
          <Lock className="w-4 h-4 text-slate-500 shrink-0" />
          <span>
            개인정보 최소 수집 원칙: 주민등록번호·계좌 사본 등 불필요한 민감 개인정보는 수집 및 표시하지 않습니다.
          </span>
        </div>
      </section>

      {/* Profile Summary + Weekly Availability Calendar */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
          <div>
            <p className="text-xs font-semibold text-[#5B49E0]">
              {profileMode === 'existing' ? '등록 인재 프로필 (가명)' : '신규 인재 프로필 (가명)'}
            </p>
            <h3 className="text-2xl font-bold text-[#1F2038] mt-1">
              {profileMode === 'existing' ? currentTalent.alias : newTalent.alias}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              활동 거점: 경상남도{' '}
              {profileMode === 'existing' ? currentTalent.region : newTalent.region}시 · 희망 시급{' '}
              {formatKRW(
                profileMode === 'existing' ? currentTalent.hourlyRate : newTalent.hourlyRate
              )}
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-600">확인된 검증 배지</p>
            <div className="flex flex-wrap gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                본인 확인 완료
              </span>
              {isCertified ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#5B49E0]">
                  <Award className="w-4 h-4" />
                  고용24 교육 이수 인증
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-semibold text-red-700">
                  <AlertTriangle className="w-4 h-4" />
                  인증 미완료
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <p className="text-xs font-bold text-slate-600">보유 역량</p>
            <p className="text-sm font-semibold text-[#1F2038]">
              {(profileMode === 'existing' ? currentTalent.skills : newTalent.skills).join(' · ')}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 tabular-nums">
            <div>
              <p className="text-xs text-slate-500">완료 건수</p>
              <p className="text-xl font-bold text-[#1F2038] mt-0.5">
                {profileMode === 'existing' ? `${currentTalent.completedCount}건` : '0건'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">납기 준수율</p>
              <p className="text-xl font-bold text-[#5B49E0] mt-0.5">
                {profileMode === 'existing' ? `${currentTalent.onTimeRate}%` : '-'}
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Weekly Availability Calendar */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#5B49E0]" />
              <h3 className="text-base font-bold text-[#1F2038]">가능 시간대 캘린더</h3>
            </div>
            <span className="text-xs text-slate-500">시간 블록을 클릭해 가용 여부를 전환하세요</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr>
                  <th className="py-2 text-left text-slate-500 font-semibold w-28">시간 구간</th>
                  {DAYS.map((d) => (
                    <th key={d} className="py-2 text-center text-[#1F2038] font-bold">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SLOTS.map((slot) => (
                  <tr key={slot}>
                    <td className="py-2.5 font-semibold text-slate-700 tabular-nums">{slot}</td>
                    {DAYS.map((day) => {
                      const key = `${day}-${slot}`;
                      const active = Boolean(availability[key]);
                      return (
                        <td key={key} className="p-1.5 text-center">
                          <button
                            type="button"
                            onClick={() => toggleSlot(key)}
                            className={`w-full py-2 rounded-lg font-semibold transition-colors ${
                              active
                                ? 'bg-[#5B49E0] text-white'
                                : 'bg-[#F7F7FC] text-slate-400 hover:bg-slate-200'
                            }`}
                          >
                            {active ? '가능' : '-'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 내 평판 (업무 유형별 평점 + AI 장단점 + 리뷰 상태 + 답글/신고) */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#1F2038]">내 평판 및 리뷰 상태</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              업무 유형별 평가, AI 장단점 요약, 받은 리뷰(게시됨·보류·검토 중)를 확인하고 답글 또는 부당 리뷰 신고를 할 수 있습니다.
            </p>
          </div>
          {profileMode === 'new' && (
            <span className="px-3 py-1 rounded-lg bg-[#F7F7FC] border border-slate-200 text-xs font-bold text-[#5B49E0] whitespace-nowrap">
              신규 · 평가 없음
            </span>
          )}
        </div>

        {profileMode === 'new' ? (
          <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2">
            <p className="text-sm font-bold text-[#1F2038]">
              신규 · 평가 없음 (초기 참여 불이익 없음)
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              아직 수행 평가가 없는 신규 인재도 불이익을 받지 않도록 평점 대신 <strong>고용24 교육 이수 인증</strong>과
              매칭 중립 점수를 적용해 첫 업무 참여 기회를 제공합니다.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Task type ratings */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
              {myTypeAverages.map((item) => (
                <div key={item.taskType} className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200">
                  <p className="text-xs text-slate-500">{item.taskType}</p>
                  <p className="text-lg font-bold text-[#1F2038] mt-1">
                    {item.avg !== null ? `${item.avg}점 (${item.count}건)` : '평가 없음'}
                  </p>
                </div>
              ))}
            </div>

            {/* AI Pros & Cons */}
            <div className="flex flex-wrap gap-2">
              {mySummary.prosChips.map((p) => (
                <span
                  key={p.label}
                  className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold"
                >
                  장점: {p.label} ({p.count}건)
                </span>
              ))}
              {mySummary.consChips.map((c) => (
                <span
                  key={c.label}
                  className="px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold"
                >
                  주의: {c.label} ({c.count}건)
                </span>
              ))}
            </div>

            {/* Received Reviews with status (게시됨 / 보류 / 검토 중) */}
            <div className="space-y-2.5">
              {myReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#1F2038]">
                      {rev.authorLabel} · {rev.taskType} · {rev.createdAt}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-bold ${
                        rev.status === 'published' || rev.status === 'masked_published'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : rev.status === 'held'
                            ? 'bg-amber-100 text-amber-950 border border-amber-300'
                            : 'bg-slate-200 text-slate-800'
                      }`}
                    >
                      {rev.status === 'published'
                        ? `게시됨 (${rev.rating.toFixed(1)})`
                        : rev.status === 'masked_published'
                          ? `게시됨 · 마스킹 (${rev.rating.toFixed(1)})`
                          : rev.status === 'held'
                            ? '보류 (인신공격 필터링)'
                            : '검토 중 (집계 제외)'}
                    </span>
                  </div>

                  <p className="text-sm text-[#1F2038]">{rev.comment}</p>

                  {rev.talentReply && (
                    <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700">
                      <strong className="text-[#5B49E0]">내 답글:</strong> {rev.talentReply}
                    </div>
                  )}

                  {(rev.status === 'published' || rev.status === 'masked_published') && (
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      {!rev.talentReply && (
                        <button
                          type="button"
                          onClick={() => {
                            setReplyOpenId(replyOpenId === rev.id ? null : rev.id);
                            setReplyDraft('');
                          }}
                          className="font-semibold text-[#5B49E0] hover:underline"
                        >
                          답글 작성 (1회)
                        </button>
                      )}
                      {rev.reportedByTalent ? (
                        <span className="font-semibold text-amber-800">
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
                      )}
                    </div>
                  )}

                  {replyOpenId === rev.id && (
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="답글 내용을 입력하세요"
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!replyDraft.trim()) return;
                          onReplyReview(rev.id, replyDraft.trim());
                          setReplyOpenId(null);
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#5B49E0] text-white font-semibold"
                      >
                        등록
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Offered Tasks, Completed History & Company Evaluation */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <h3 className="text-base font-bold text-[#1F2038]">제안 받은 업무 (당사자 승인 대기)</h3>
          {!isCertified ? (
            <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
              고용24 교육 이수 인증이 완료되어야 기업 업무 제안을 수신하고 수락할 수 있습니다.
            </div>
          ) : (
            <div className="space-y-3">
              {offeredTasks.map((offer) => (
                <div
                  key={offer.id}
                  className="p-4 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500">{offer.companyRegion}</p>
                      <h4 className="text-sm font-bold text-[#1F2038] mt-0.5">{offer.title}</h4>
                      <p className="text-xs text-[#5B49E0] font-semibold mt-0.5">{offer.role}</p>
                    </div>
                    <SecurityGradeIndicator grade={offer.dataGrade} size="sm" />
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums pt-1 border-t border-slate-200/80">
                    <span>{offer.timeWindow}</span>
                    <span className="font-bold text-[#1F2038]">예상 보수 {formatKRW(offer.pay)}</span>
                  </div>

                  {offer.status === '대기' ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onRespondOffer(offer.id, '수락')}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>업무 수락</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondOffer(offer.id, '거절')}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>거절</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>응답 완료: {offer.status} 처리됨</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Completed History & Company Evaluation Form */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1F2038]">내 수행 이력 (가상 데이터)</h3>
              {profileMode === 'existing' && (
                <span className="text-xs font-semibold text-[#5B49E0] tabular-nums">
                  완료 {currentTalent.completedCount}건 · 납기 준수 {currentTalent.onTimeRate}%
                </span>
              )}
            </div>
            {profileMode === 'new' ? (
              <p className="text-xs text-slate-500 py-2">아직 완료된 업무 수행 이력이 없습니다.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="pb-2.5 font-semibold">일자</th>
                      <th className="pb-2.5 font-semibold">수행 업무</th>
                      <th className="pb-2.5 font-semibold">시간</th>
                      <th className="pb-2.5 font-semibold text-right">정산액</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {completedHistory.map((h) => (
                      <tr key={h.id}>
                        <td className="py-3 text-slate-500">{h.date}</td>
                        <td className="py-3 font-semibold text-[#1F2038]">{h.title}</td>
                        <td className="py-3 text-slate-600">{h.hours}</td>
                        <td className="py-3 text-right font-bold text-[#1F2038]">{formatKRW(h.pay)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Bidirectional Company Evaluation */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#5B49E0]" />
              <h3 className="text-base font-bold text-[#1F2038]">완료 업무 기업 평가 작성 (양방향)</h3>
            </div>
            {compSubmitted ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-semibold">
                기업 평가가 저장되어 인재 평판 → 기업 평판 보기에 반영되었습니다.
              </div>
            ) : (
              <form onSubmit={handleSubmitCompanyReview} className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-2.5">
                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-600">지시 명확성</span>
                    <select
                      value={compClarity}
                      onChange={(e) => setCompClarity(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-[#F7F7FC] px-2.5 py-1.5 font-semibold"
                    >
                      {[5, 4, 3, 2, 1].map((v) => (
                        <option key={v} value={v}>{v}점</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-600">지급 신속성</span>
                    <select
                      value={compPayment}
                      onChange={(e) => setCompPayment(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-[#F7F7FC] px-2.5 py-1.5 font-semibold"
                    >
                      {[5, 4, 3, 2, 1].map((v) => (
                        <option key={v} value={v}>{v}점</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-600">요구 범위 준수</span>
                    <select
                      value={compScope}
                      onChange={(e) => setCompScope(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-200 bg-[#F7F7FC] px-2.5 py-1.5 font-semibold"
                    >
                      {[5, 4, 3, 2, 1].map((v) => (
                        <option key={v} value={v}>{v}점</option>
                      ))}
                    </select>
                  </label>
                </div>
                <input
                  type="text"
                  value={compComment}
                  onChange={(e) => setCompComment(e.target.value)}
                  placeholder="완료 조건 명확성, 정산 안내 등 기업에 대한 평가를 입력하세요"
                  className="w-full rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1F2038] hover:bg-[#5B49E0] text-white font-semibold"
                >
                  기업 평가 등록
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Work24 Education Guide Modal */}
      {showCourseGuideModal && (
        <div className="fixed inset-0 z-50 bg-[#1F2038]/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-[#1F2038]">고용24 교육 이수 인증 안내 (시뮬레이션)</h4>
              <button
                type="button"
                onClick={() => setShowCourseGuideModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#1F2038]"
                aria-label="안내 닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
              <p>
                일조각은 별도의 자체 직무 테스트를 운영하지 않고, <strong>고용24 직업능력개발 교육 이수 내역</strong>을
                기준으로 기본 역량을 확인하는 모델을 제안합니다.
              </p>
              <div className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-1">
                <p className="font-bold text-[#1F2038]">참여 권장 분야 예시 (가상 분류)</p>
                <p>· 사무: 데이터 정리·문서 작성·기초 회계 실무 과정</p>
                <p>· 홍보: 디지털 콘텐츠·홍보 문안 편집 과정</p>
                <p>· 온라인 판매: 이커머스 상품 등록·고객응대 실무 과정</p>
              </div>
              <p className="text-[11px] text-slate-500">
                ※ 고용24 연계 인증(가상 데이터). 실제 연동 시 이용 약관·개인정보 제공 동의·기관 협의가 필요합니다.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              {profileMode === 'new' && !newApplicantLinked && (
                <button
                  type="button"
                  onClick={() => {
                    setNewApplicantLinked(true);
                    setShowCourseGuideModal(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#5B49E0] text-white text-xs font-semibold"
                >
                  연동 완료 시뮬레이션 적용
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowCourseGuideModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
