import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  UserMinus,
  Send,
  ShieldCheck,
  Flag,
  Clock,
  Receipt,
  FileSignature,
  MapPin,
  Package,
  ClipboardCheck,
  Upload,
} from 'lucide-react';
import {
  AssignedMember,
  ContractState,
  InterimSubmission,
  ManagementStage,
  RevisionEntry,
  Talent,
  TaskRequest,
} from '../types/iljogak';
import { formatShortDateKR } from '../data/mockData';
import { findReplacementCandidates, getTalentHoursForDate } from '../utils/matchingEngine';
import { formatKRW, SkillLevelBadge, TaskTypeBadge } from '../components/CommonUI';

interface ManagementViewProps {
  task: TaskRequest;
  talents: Talent[];
  onToggleChecklist: (id: string) => void;
  assignedMembers: AssignedMember[];
  stage: ManagementStage;
  onChangeStage: (stage: ManagementStage) => void;
  submissions: InterimSubmission[];
  revisions: RevisionEntry[];
  onAddRevision: (targetAlias: string, note: string) => void;
  onApplyAbsenceReplacement: (absentId: string, replacement: Talent) => void;
  contractState: ContractState;
  onGoToContract: () => void;
  onGoToReputationWrite: () => void;
}

const STAGES: { num: ManagementStage; label: string }[] = [
  { num: 1, label: '1. 업무 등록' },
  { num: 2, label: '2. AI 추천' },
  { num: 3, label: '3. 계약 확정' },
  { num: 4, label: '4. 업무 수행' },
  { num: 5, label: '5. 검수·정산' },
];

export const ManagementView: React.FC<ManagementViewProps> = ({
  task,
  talents,
  onToggleChecklist,
  assignedMembers,
  stage,
  onChangeStage,
  submissions,
  revisions,
  onAddRevision,
  onApplyAbsenceReplacement,
  contractState,
  onGoToContract,
  onGoToReputationWrite,
}) => {
  const [newRevTarget, setNewRevTarget] = useState<string>(
    assignedMembers[1]?.talent.alias ?? assignedMembers[0]?.talent.alias ?? '인재 B'
  );
  const [newRevNote, setNewRevNote] = useState<string>('');

  // Absence simulation state
  const [absenceAlert, setAbsenceAlert] = useState<{
    absentMember: AssignedMember;
    candidates: Talent[];
    selectedCandidateId: string;
  } | null>(null);
  const [absenceResolvedMessage, setAbsenceResolvedMessage] = useState<string | null>(null);

  // Inspection defect surge simulation state
  const [defectAlertOpen, setDefectAlertOpen] = useState(false);
  const [defectResolvedMessage, setDefectResolvedMessage] = useState<string | null>(null);

  // Onsite check-in/out & Packaging / Inspection execution state
  const [onsiteCheckStatus, setOnsiteCheckStatus] = useState<'none' | 'checked_in' | 'checked_out'>('none');
  const [checkInTime, setCheckInTime] = useState<string | null>(null);
  const [checkOutTime, setCheckOutTime] = useState<string | null>(null);
  const [packedCount, setPackedCount] = useState<number>(task.packagingQuantity ?? 120);
  const [packProofFileName, setPackProofFileName] = useState<string>('');
  const [inspectGood, setInspectGood] = useState<number>(112);
  const [inspectDefect, setInspectDefect] = useState<number>(5);
  const [inspectHold, setInspectHold] = useState<number>(3);
  const [inspectIssueMemo, setInspectIssueMemo] = useState<string>('모서리 스크래치 3건, 바코드 인쇄 흐림 2건 분리 보관');

  // Closure security checks (§5-9)
  const [closureRevoked, setClosureRevoked] = useState(false);
  const [closureDeleted, setClosureDeleted] = useState(false);
  const [closureOnsitePhotoDeleted, setClosureOnsitePhotoDeleted] = useState(false);

  // Dispute state
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeStatus, setDisputeStatus] = useState<'none' | 'reviewing'>('none');

  const isOnsiteTask = task.workMode === '현장 방문';
  const showPackagingPanel =
    task.taskType === '포장' || Boolean(task.isPackInspectBundle);
  const showInspectionPanel =
    task.taskType === '제품 검수' || Boolean(task.isPackInspectBundle);

  const triggerAbsenceSimulation = () => {
    const targetMember = assignedMembers[1] ?? assignedMembers[0];
    if (!targetMember) return;
    const assignedIds = assignedMembers.map((m) => m.talent.id);
    const candidates = findReplacementCandidates(
      targetMember.talent.id,
      targetMember.date,
      targetMember.startHour,
      targetMember.endHour,
      task,
      talents,
      assignedIds
    );
    setAbsenceAlert({
      absentMember: targetMember,
      candidates,
      selectedCandidateId: candidates[0]?.id ?? '',
    });
    setAbsenceResolvedMessage(null);
  };

  const triggerDefectSimulation = () => {
    setDefectAlertOpen(true);
    setDefectResolvedMessage(null);
  };

  const resolveDefectSimulation = (action: 'add_inspect_2h' | 'extend_deadline') => {
    const inspectorAlias =
      assignedMembers.find((m) => m.assignedRole.includes('검수'))?.talent.alias ??
      assignedMembers[assignedMembers.length - 1]?.talent.alias ??
      '검수 담당 인재';
    if (action === 'add_inspect_2h') {
      onAddRevision(
        inspectorAlias,
        '[기업 승인] 검수 중 불량률 기준 초과 감지에 따라 정밀 재검수 2시간 추가 배정 확정'
      );
      setDefectResolvedMessage(
        '기업 승인으로 정밀 재검수 2시간 추가 배정이 확정되어 수정 요청 이력 및 정산 예정에 반영되었습니다.'
      );
    } else {
      onAddRevision(
        inspectorAlias,
        '[기업 승인] 불량 다수 발견에 따른 작업 범위 조정(불량 분리·대체품 선별) 및 마감 시간 연장 합의 완료'
      );
      setDefectResolvedMessage(
        '기업 승인으로 불량 선별 범위 조정 및 마감 시간 연장이 확정되어 이력에 기록되었습니다.'
      );
    }
    setDefectAlertOpen(false);
  };

  const approveReplacement = () => {
    if (!absenceAlert) return;
    const chosen = absenceAlert.candidates.find((c) => c.id === absenceAlert.selectedCandidateId);
    if (!chosen) return;
    onApplyAbsenceReplacement(absenceAlert.absentMember.talent.id, chosen);
    setAbsenceResolvedMessage(
      `${absenceAlert.absentMember.talent.alias} 불참에 대해 대체 후보 ${chosen.alias}(${formatShortDateKR(
        absenceAlert.absentMember.date
      )} ${absenceAlert.absentMember.startHour}:00–${absenceAlert.absentMember.endHour}:00) 배정이 기업 승인으로 확정되었습니다.`
    );
    setAbsenceAlert(null);
  };

  const handleRevisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRevNote.trim()) return;
    onAddRevision(newRevTarget, newRevNote.trim());
    setNewRevNote('');
  };

  const handleOnsiteCheckToggle = () => {
    const nowStr = new Date().toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    if (onsiteCheckStatus === 'none') {
      setOnsiteCheckStatus('checked_in');
      setCheckInTime(nowStr);
    } else if (onsiteCheckStatus === 'checked_in') {
      setOnsiteCheckStatus('checked_out');
      setCheckOutTime(nowStr);
    } else {
      setOnsiteCheckStatus('none');
      setCheckInTime(null);
      setCheckOutTime(null);
    }
  };

  const totalTalentPay = assignedMembers.reduce((s, m) => s + m.estimatedPay, 0);
  const platformFee = task.pricingPlan === 'per_case' ? 25000 : 18000;
  const allChecklistDone = task.checklist.every((c) => c.checked);

  return (
    <div className="space-y-6">
      {/* Header + Simulation Triggers */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-[#1F2038]">매칭 이후 업무 관리 및 정산</h2>
            <TaskTypeBadge
              category={task.category}
              taskType={task.taskType}
              workMode={task.workMode}
              compact
            />
            {task.isPackInspectBundle && (
              <TaskTypeBadge category="포장" taskType="제품 검수" compact />
            )}
          </div>
          <p className="text-sm text-slate-600">
            중간 제출, 수정 요청, 완료 조건 검수, 불참·불량 이상 발생 시 대응까지 한 화면에서 관리합니다.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 self-start lg:self-auto">
          <button
            type="button"
            onClick={triggerDefectSimulation}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#1F2038] hover:bg-[#5B49E0] text-white text-xs font-bold transition-colors whitespace-nowrap"
          >
            <ClipboardCheck className="w-4 h-4 text-[#D9F98F]" />
            <span>검수 중 불량 다수 발견 시연</span>
          </button>
          <button
            type="button"
            onClick={triggerAbsenceSimulation}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors whitespace-nowrap"
          >
            <UserMinus className="w-4 h-4" />
            <span>인력 불참 발생 시연</span>
          </button>
        </div>
      </div>

      {/* Electronic Signature Status Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/90 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <FileSignature className="w-4 h-4 text-[#5B49E0]" />
          <span className="font-bold text-[#1F2038]">전자서명 진행 상태 ({contractState.version}):</span>
          {contractState.companySignature && contractState.talentSignature ? (
            <span className="font-semibold text-emerald-700">기업·인재 양측 서명 완료 (등록 확정)</span>
          ) : contractState.companySignature ? (
            <span className="font-semibold text-[#5B49E0]">기업 서명 완료 · 인재 서명 대기 중</span>
          ) : (
            <span className="font-semibold text-amber-800">기업 전자서명 미완료</span>
          )}
        </div>
        <button
          type="button"
          onClick={onGoToContract}
          className="text-xs font-semibold text-[#5B49E0] hover:underline self-start sm:self-auto"
        >
          근로조건·전자서명 화면 확인 →
        </button>
      </div>

      {/* 5-Stage Tracker */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {STAGES.map((s) => {
            const active = stage === s.num;
            const passed = stage > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => onChangeStage(s.num)}
                className={`px-3.5 py-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-[#5B49E0] border-[#5B49E0] text-white'
                    : passed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-[#F7F7FC] border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <span className="text-xs font-bold whitespace-nowrap">{s.label}</span>
                {passed && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Absence Simulation Alert Panel */}
      {absenceAlert && (
        <section className="rounded-2xl bg-amber-50 border border-amber-300 p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-amber-900 text-base font-bold">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>
                  [긴급 알림] {absenceAlert.absentMember.talent.alias} (
                  {formatShortDateKR(absenceAlert.absentMember.date)} {absenceAlert.absentMember.startHour}:00–
                  {absenceAlert.absentMember.endHour}:00 구간) 불참 발생
                </span>
              </div>
              <p className="text-xs text-amber-900">
                동일 역량(Lv.{task.minSkillLevel}+)과 겹치는 시간대를 가진 대체 후보를 자동 탐색했습니다. 기업 승인 후 일정이 즉시 재조정됩니다.
              </p>
            </div>
          </div>

          {absenceAlert.candidates.length > 0 ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {absenceAlert.candidates.map((cand) => {
                  const selected = absenceAlert.selectedCandidateId === cand.id;
                  const dateHours = getTalentHoursForDate(cand, absenceAlert.absentMember.date);
                  return (
                    <button
                      key={cand.id}
                      type="button"
                      onClick={() =>
                        setAbsenceAlert((prev) =>
                          prev ? { ...prev, selectedCandidateId: cand.id } : null
                        )
                      }
                      className={`p-4 rounded-xl border text-left transition-colors space-y-1.5 ${
                        selected
                          ? 'bg-white border-[#5B49E0] ring-2 ring-[#5B49E0]/20'
                          : 'bg-white/70 border-amber-200 hover:bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#1F2038]">
                          대체 추천: {cand.alias} ({cand.region})
                        </span>
                        <span className="text-xs font-bold text-[#5B49E0] tabular-nums">
                          납기 준수 {cand.onTimeRate}%
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 tabular-nums">
                        {formatShortDateKR(absenceAlert.absentMember.date)} 가용:{' '}
                        {dateHours.length > 0
                          ? `${dateHours[0]}:00–${dateHours[dateHours.length - 1] + 1}:00`
                          : '일정 확인'}{' '}
                        · 시급 {formatKRW(cand.hourlyRate)}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={approveReplacement}
                  className="px-5 py-2.5 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
                >
                  대체 후보 기업 승인 · 일정 재조정 확정
                </button>
                <button
                  type="button"
                  onClick={() => setAbsenceAlert(null)}
                  className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  취소
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-red-800 font-semibold">
              현재 날짜·시간대에 즉시 투입 가능한 추가 후보가 없습니다. 후속 구간 시간 연장 또는 마감 재조정이 필요합니다.
            </p>
          )}
        </section>
      )}

      {absenceResolvedMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm text-emerald-900 font-medium">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{absenceResolvedMessage}</span>
        </div>
      )}

      {/* Inspection Defect Surge Alert Panel */}
      {defectAlertOpen && (
        <section className="rounded-2xl bg-amber-50 border border-amber-300 p-6 space-y-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-amber-950 text-base font-bold">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
              <span>[이상 보고 접수] 불량률 기준 초과 감지 · 추가 대응 필요</span>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              현장 검수 결과 허용 불량 기준을 초과하여 <strong>이상 보고</strong>가 접수되었습니다. 추가 검수 시간 배정 또는
              범위 조정·마감 연장은 기업 담당자 승인 후 확정되며, 최종 품질 판단과 책임은 기업에 있습니다.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => resolveDefectSimulation('add_inspect_2h')}
              className="px-4 py-2.5 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
            >
              기업 승인: 검수 2시간 추가 배정
            </button>
            <button
              type="button"
              onClick={() => resolveDefectSimulation('extend_deadline')}
              className="px-4 py-2.5 rounded-xl bg-[#1F2038] hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold whitespace-nowrap"
            >
              범위 조정 후 마감 연장
            </button>
            <button
              type="button"
              onClick={() => setDefectAlertOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
            >
              닫기
            </button>
          </div>
        </section>
      )}

      {defectResolvedMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-sm text-emerald-900 font-medium">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{defectResolvedMessage}</span>
        </div>
      )}

      {/* Onsite / Packaging / Inspection Operational Panel */}
      {(isOnsiteTask || showPackagingPanel || showInspectionPanel) && (
        <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#5B49E0]" />
              <h3 className="text-base font-bold text-[#1F2038]">
                현장 방문 · 포장·검수 수행 관리
              </h3>
            </div>
            {isOnsiteTask && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-600 tabular-nums">
                  {task.workRegion ? `${task.workRegion} 현장` : '현장 방문'}
                  {checkInTime && ` · 체크인 ${checkInTime}`}
                  {checkOutTime && ` · 체크아웃 ${checkOutTime}`}
                </span>
                <button
                  type="button"
                  onClick={handleOnsiteCheckToggle}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                    onsiteCheckStatus === 'none'
                      ? 'bg-[#5B49E0] text-white hover:bg-[#4B3AD0]'
                      : onsiteCheckStatus === 'checked_in'
                        ? 'bg-[#1F2038] text-[#D9F98F] hover:bg-slate-800'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}
                >
                  {onsiteCheckStatus === 'none'
                    ? '현장 체크인 시연'
                    : onsiteCheckStatus === 'checked_in'
                      ? '작업 완료 · 현장 체크아웃'
                      : '체크아웃 완료 · 초기화'}
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {showPackagingPanel && (
              <div className="p-4 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#1F2038]">
                    <Package className="w-4 h-4 text-[#5B49E0]" />
                    <span>포장 완료 수량 및 증빙 등록 (가상)</span>
                  </div>
                  <span className="text-xs font-bold text-[#5B49E0] tabular-nums">
                    {packedCount} / {task.packagingQuantity ?? 120}개
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-600">포장 완료 수량</span>
                    <input
                      type="number"
                      min={0}
                      value={packedCount}
                      onChange={(e) => setPackedCount(Number(e.target.value) || 0)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-[#1F2038] tabular-nums"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-600">
                      포장 완료 증빙 파일 선택 · 파일명만 기록
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:border-[#5B49E0] px-3 py-2 font-semibold text-[#1F2038] cursor-pointer truncate">
                        <Upload className="w-3.5 h-3.5 text-[#5B49E0] shrink-0" />
                        <span className="truncate">
                          {packProofFileName || '증빙 파일 선택'}
                        </span>
                        <input
                          type="file"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setPackProofFileName(f.name);
                          }}
                        />
                      </label>
                    </div>
                  </label>
                </div>
                {packProofFileName && (
                  <p className="text-[11px] text-emerald-700 font-semibold">
                    기록된 증빙 파일명: {packProofFileName} (실제 서버 업로드 없음)
                  </p>
                )}
              </div>
            )}

            {showInspectionPanel && (
              <div className="p-4 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#1F2038]">
                    <ClipboardCheck className="w-4 h-4 text-[#5B49E0]" />
                    <span>제품 검수 분류 결과표</span>
                  </div>
                  <span className="text-xs font-bold text-[#5B49E0] tabular-nums">
                    합계 {inspectGood + inspectDefect + inspectHold}개
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-xs tabular-nums">
                  <label className="space-y-1">
                    <span className="block font-semibold text-emerald-800 whitespace-nowrap">양품 수량</span>
                    <input
                      type="number"
                      min={0}
                      value={inspectGood}
                      onChange={(e) => setInspectGood(Number(e.target.value) || 0)}
                      className="w-full rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 font-bold text-emerald-800"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block font-semibold text-amber-800 whitespace-nowrap">불량 수량</span>
                    <input
                      type="number"
                      min={0}
                      value={inspectDefect}
                      onChange={(e) => setInspectDefect(Number(e.target.value) || 0)}
                      className="w-full rounded-xl border border-amber-300 bg-white px-2.5 py-1.5 font-bold text-amber-900"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="block font-semibold text-slate-600 whitespace-nowrap">보류 수량</span>
                    <input
                      type="number"
                      min={0}
                      value={inspectHold}
                      onChange={(e) => setInspectHold(Number(e.target.value) || 0)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-[#1F2038]"
                    />
                  </label>
                </div>

                <input
                  type="text"
                  value={inspectIssueMemo}
                  onChange={(e) => setInspectIssueMemo(e.target.value)}
                  placeholder="이상 보고 메모를 입력하세요"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-[#1F2038]"
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Assigned Team + Interim Submissions + Revision Requests */}
        <div className="lg:col-span-7 space-y-6">
          {/* Assigned Members Strip */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-3">
            <h3 className="text-base font-bold text-[#1F2038]">배정 인력 및 구간 현황</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {assignedMembers.map((m, idx) => (
                <div
                  key={`${m.talent.id}-${m.date}-${m.startHour}-${idx}`}
                  className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1F2038] whitespace-nowrap">{m.talent.alias}</span>
                    <SkillLevelBadge level={m.matchedSkillLevel} compact />
                  </div>
                  <p className="text-xs text-[#5B49E0] font-semibold">{m.assignedRole}</p>
                  <p className="text-xs text-slate-600 tabular-nums">
                    {formatShortDateKR(m.date)} {m.startHour}:00–{m.endHour}:00 · {m.hours}시간
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Interim Submissions */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#5B49E0]" />
                <h3 className="text-base font-bold text-[#1F2038]">중간 제출 목록</h3>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">총 {submissions.length}건</span>
            </div>

            <div className="divide-y divide-slate-100">
              {submissions.map((sub) => (
                <div
                  key={sub.id}
                  className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                      <span className="font-bold text-[#1F2038]">{sub.talentAlias}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sub.role}</span>
                      <span aria-hidden="true">·</span>
                      <span>{sub.submittedAt}</span>
                    </div>
                    <p className="text-sm text-slate-700">{sub.summary}</p>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg border whitespace-nowrap self-start sm:self-center ${
                      sub.status === '제출 완료'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-[#F7F7FC] text-[#5B49E0] border-slate-200'
                    }`}
                  >
                    {sub.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Revision Request History + Add New */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <h3 className="text-base font-bold text-[#1F2038]">수정 요청 이력</h3>
            <div className="space-y-2.5">
              {revisions.map((rev) => (
                <div
                  key={rev.id}
                  className="p-3.5 rounded-xl bg-[#F7F7FC] border border-slate-200 flex items-start justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <p className="text-xs text-slate-500 tabular-nums">
                      {rev.timestamp} · 대상: <strong className="text-[#1F2038]">{rev.targetAlias}</strong>
                    </p>
                    <p className="text-sm text-[#1F2038]">{rev.note}</p>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      rev.status === '조치 완료' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {rev.status}
                  </span>
                </div>
              ))}
            </div>

            <form onSubmit={handleRevisionSubmit} className="pt-2 flex flex-col sm:flex-row gap-2">
              <select
                value={newRevTarget}
                onChange={(e) => setNewRevTarget(e.target.value)}
                className="rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs font-semibold text-[#1F2038]"
              >
                {assignedMembers.map((m, idx) => (
                  <option key={`${m.talent.id}-${idx}`} value={m.talent.alias}>
                    {m.talent.alias}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newRevNote}
                onChange={(e) => setNewRevNote(e.target.value)}
                placeholder="수정 요청 사항을 입력하세요 (예: 품번 하이픈 제거)"
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm text-[#1F2038]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F2038] hover:bg-[#5B49E0] text-white text-xs font-semibold whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>수정 요청 등록</span>
              </button>
            </form>
          </section>
        </div>

        {/* Right: Synced Inspection Checklist + Security Closure + Settlement + Dispute */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1F2038]">검수 체크리스트 (등록 조건 연동)</h3>
              <span className="text-xs font-bold text-[#5B49E0] tabular-nums">
                {task.checklist.filter((c) => c.checked).length} / {task.checklist.length}
              </span>
            </div>

            <div className="space-y-2">
              {task.checklist.map((item) => (
                <label
                  key={item.id}
                  className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F7F7FC] border border-slate-200 text-xs sm:text-sm text-[#1F2038] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => onToggleChecklist(item.id)}
                    className="mt-0.5 rounded accent-[#5B49E0]"
                  />
                  <span className={item.checked ? 'line-through text-slate-400' : ''}>
                    {item.label}
                  </span>
                </label>
              ))}
            </div>

            {/* Closure Security Check */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1F2038]">
                <ShieldCheck className="w-4 h-4 text-[#5B49E0]" />
                <span>업무 종료 시 자료 보안 확인</span>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={closureRevoked}
                  onChange={(e) => setClosureRevoked(e.target.checked)}
                  className="rounded accent-[#5B49E0]"
                />
                <span>참여 인재 공유 폴더·열람 권한 회수 완료</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={closureDeleted}
                  onChange={(e) => setClosureDeleted(e.target.checked)}
                  className="rounded accent-[#5B49E0]"
                />
                <span>작업용 임시 원본 자료 삭제 확인 완료</span>
              </label>
              {isOnsiteTask && (
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={closureOnsitePhotoDeleted}
                    onChange={(e) => setClosureOnsitePhotoDeleted(e.target.checked)}
                    className="rounded accent-[#5B49E0]"
                  />
                  <span>현장 촬영·작업 증빙 사진 원본 폐기 확인</span>
                </label>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onChangeStage(5)}
                disabled={!allChecklistDone}
                className="w-full py-2.5 px-4 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                {allChecklistDone
                  ? '검수 완료 · 정산 5단계 확정'
                  : '완료 조건을 모두 체크하면 정산 확정 가능'}
              </button>

              {stage === 5 && (
                <button
                  type="button"
                  onClick={onGoToReputationWrite}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#D9F98F] hover:bg-[#cef279] text-[#1F2038] text-xs sm:text-sm font-bold transition-colors"
                >
                  인재 평가 작성하러 가기 →
                </button>
              )}
            </div>
          </section>

          {/* Settlement History & Dispute */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#5B49E0]" />
                <h3 className="text-base font-bold text-[#1F2038]">정산 및 지급 이력</h3>
              </div>
              <span className="text-xs font-bold text-[#1F2038] tabular-nums">
                합계 {formatKRW(totalTalentPay + platformFee)}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="pb-2 font-semibold whitespace-nowrap">항목</th>
                    <th className="pb-2 font-semibold whitespace-nowrap">시간</th>
                    <th className="pb-2 font-semibold text-right whitespace-nowrap">금액</th>
                    <th className="pb-2 font-semibold text-right whitespace-nowrap">상태</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {assignedMembers.map((m, idx) => (
                    <tr key={`${m.talent.id}-${idx}`}>
                      <td className="py-2.5 font-semibold text-[#1F2038] whitespace-nowrap">
                        {m.talent.alias} 보수
                      </td>
                      <td className="py-2.5 text-slate-600 whitespace-nowrap">{m.hours}시간</td>
                      <td className="py-2.5 text-right font-semibold text-[#1F2038] whitespace-nowrap">
                        {formatKRW(m.estimatedPay)}
                      </td>
                      <td className="py-2.5 text-right text-slate-600 whitespace-nowrap">
                        {stage === 5 ? '지급 승인' : '정산 대기'}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td className="py-2.5 font-semibold text-[#5B49E0] whitespace-nowrap">플랫폼 이용료</td>
                    <td className="py-2.5 text-slate-600 whitespace-nowrap">1건</td>
                    <td className="py-2.5 text-right font-semibold text-[#5B49E0] whitespace-nowrap">
                      {formatKRW(platformFee)}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 whitespace-nowrap">
                      {stage === 5 ? '정산 확정' : '예정'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Dispute Action */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              {disputeStatus === 'reviewing' ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <p className="font-bold">이의 제기 접수 상태: 담당자 검토 중</p>
                  <p>접수 사유: {disputeReason || '산출물 검수 기준 재확인 요청'}</p>
                </div>
              ) : !disputeOpen ? (
                <button
                  type="button"
                  onClick={() => setDisputeOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-red-700"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>검수·정산 이의 제기</span>
                </button>
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={disputeReason}
                    onChange={(e) => setDisputeReason(e.target.value)}
                    placeholder="이의 제기 사유를 입력해 주세요"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-[#1F2038]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDisputeStatus('reviewing');
                        setDisputeOpen(false);
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
                    >
                      이의 제기 접수
                    </button>
                    <button
                      type="button"
                      onClick={() => setDisputeOpen(false)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-600"
                    >
                      취소
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
