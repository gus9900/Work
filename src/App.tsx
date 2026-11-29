import { useMemo, useState } from 'react';
import {
  CompanyReview,
  ContractType,
  InterimSubmission,
  ManagementStage,
  MenuId,
  OfferedTaskItem,
  PricingPlan,
  RevisionEntry,
  Talent,
  TalentReview,
  TaskProduct,
  TaskRequest,
  UserMode,
} from './types/iljogak';
import {
  DEFAULT_DEMO_TASK,
  INITIAL_OFFERED_TASKS,
  INITIAL_REVISIONS,
  INITIAL_SUBMISSIONS,
  TALENTS,
  TASK_PRODUCTS,
} from './data/mockData';
import { INITIAL_COMPANY_REVIEWS, INITIAL_TALENT_REVIEWS } from './data/reviewData';
import { runRuleBasedMatching } from './utils/matchingEngine';
import { LayoutShell } from './components/LayoutShell';
import { DashboardView } from './views/DashboardView';
import { StoreView } from './views/StoreView';
import { PricingView } from './views/PricingView';
import { DiagnosisView } from './views/DiagnosisView';
import { RegistrationView } from './views/RegistrationView';
import { MatchingView } from './views/MatchingView';
import { ReputationView } from './views/ReputationView';
import { ContractView } from './views/ContractView';
import { ManagementView } from './views/ManagementView';
import { SimulatorView } from './views/SimulatorView';
import { GuideView } from './views/GuideView';
import { TalentWorkspaceView } from './views/TalentWorkspaceView';

export default function App() {
  const [activeMenu, setActiveMenu] = useState<MenuId>('dashboard');
  const [userMode, setUserMode] = useState<UserMode>('company');
  const [task, setTask] = useState<TaskRequest>(DEFAULT_DEMO_TASK);
  const [selectedComboIndex, setSelectedComboIndex] = useState<number>(0);
  const [manualReplacements, setManualReplacements] = useState<Record<string, Talent>>({});
  const [contractType, setContractType] = useState<ContractType>('independent');
  const [managementStage, setManagementStage] = useState<ManagementStage>(4);
  const [submissions, setSubmissions] = useState<InterimSubmission[]>(INITIAL_SUBMISSIONS);
  const [revisions, setRevisions] = useState<RevisionEntry[]>(INITIAL_REVISIONS);
  const [offeredTasks, setOfferedTasks] = useState<OfferedTaskItem[]>(INITIAL_OFFERED_TASKS);
  const [reviews, setReviews] = useState<TalentReview[]>(INITIAL_TALENT_REVIEWS);
  const [companyReviews, setCompanyReviews] = useState<CompanyReview[]>(INITIAL_COMPANY_REVIEWS);
  const [selectedReputationTalentId, setSelectedReputationTalentId] = useState<string>('t-a');
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  const featuredProducts = useMemo(
    () => TASK_PRODUCTS.filter((p) => p.featuredOnDashboard),
    []
  );

  const matchingAnalysis = useMemo(
    () => runRuleBasedMatching(task, TALENTS, reviews),
    [task, reviews]
  );
  const activeCombo =
    matchingAnalysis.combinations[selectedComboIndex] ?? matchingAnalysis.combinations[0];

  const activeMembers = useMemo(() => {
    if (!activeCombo) return [];
    return activeCombo.members.map((m, idx) => {
      const slotKey = `${activeCombo.id}-${idx}`;
      const rep = manualReplacements[slotKey];
      if (!rep) return m;
      return {
        ...m,
        talent: rep,
        estimatedPay: m.hours * rep.hourlyRate,
      };
    });
  }, [activeCombo, manualReplacements]);

  const handleSelectProduct = (product: TaskProduct) => {
    setTask({
      productId: product.id,
      title: product.title,
      category: product.category,
      taskType: product.taskType,
      scope: product.scopeTemplate,
      requiredHours: product.requiredHours,
      deadlineDate: DEFAULT_DEMO_TASK.deadlineDate,
      deadlineHour: product.defaultDeadlineHour,
      budgetCap: product.estimatedPay + 20000,
      requiredSkills: [...product.requiredSkills],
      checklist: product.defaultChecklist.map((label, idx) => ({
        id: `chk-${product.id}-${idx}`,
        label,
        checked: false,
      })),
      dataType: product.dataType,
      pricingPlan: task.pricingPlan,
      conditionalChecks: {
        legalBasis: product.dataType !== 'internal_pii',
        deidentify: product.dataType !== 'internal_pii',
        accessControl: product.dataType !== 'internal_pii',
      },
    });
    setSelectedComboIndex(0);
    setManualReplacements({});
    setUserMode('company');
    setActiveMenu('registration');
  };

  const handleChangeTask = (updated: TaskRequest) => {
    setTask(updated);
    setSelectedComboIndex(0);
    setManualReplacements({});
  };

  const handleStartDemo = () => {
    setTask({ ...DEFAULT_DEMO_TASK });
    setSelectedComboIndex(0);
    setManualReplacements({});
    setContractType('independent');
    setManagementStage(4);
    setSubmissions(INITIAL_SUBMISSIONS);
    setRevisions(INITIAL_REVISIONS);
    setReviews(INITIAL_TALENT_REVIEWS);
    setSelectedReputationTalentId('t-a');
    setUserMode('company');
    setActiveMenu('matching');
    setDemoNotice(
      '기본 데모 시나리오("공개 제품 자료 정리 100건 · 8인시 · 당일 18시 마감")가 자동 입력되었습니다.'
    );
    window.setTimeout(() => setDemoNotice(null), 5000);
  };

  const handleReplaceMember = (slotKey: string, replacement: Talent) => {
    setManualReplacements((prev) => ({ ...prev, [slotKey]: replacement }));
  };

  const handleApplyAbsenceReplacement = (absentId: string, replacement: Talent) => {
    if (!activeCombo) return;
    const idx = activeMembers.findIndex((m) => m.talent.id === absentId);
    if (idx === -1) return;
    const slotKey = `${activeCombo.id}-${idx}`;
    setManualReplacements((prev) => ({ ...prev, [slotKey]: replacement }));
    setRevisions((prev) => [
      {
        id: `rev-${Date.now()}`,
        timestamp: '방금 전',
        targetAlias: replacement.alias,
        note: `기존 인력 불참으로 ${activeMembers[idx].startHour}:00–${activeMembers[idx].endHour}:00 구간 긴급 인계 및 일정 재조정 승인`,
        status: '진행 중',
      },
      ...prev,
    ]);
  };

  const handleToggleChecklist = (id: string) => {
    setTask((prev) => ({
      ...prev,
      checklist: prev.checklist.map((c) => (c.id === id ? { ...c, checked: !c.checked } : c)),
    }));
  };

  const handleAddRevision = (targetAlias: string, note: string) => {
    setRevisions((prev) => [
      {
        id: `rev-${Date.now()}`,
        timestamp: '방금 전',
        targetAlias,
        note,
        status: '진행 중',
      },
      ...prev,
    ]);
  };

  const handleRespondOffer = (id: string, status: '수락' | '거절') => {
    setOfferedTasks((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
  };

  const handleSelectPlanFromPricing = (plan: PricingPlan) => {
    setTask((prev) => ({ ...prev, pricingPlan: plan }));
  };

  const handleAddReview = (newReview: TalentReview) => {
    setReviews((prev) => [newReview, ...prev]);
  };

  const handleReplyReview = (reviewId: string, reply: string) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId && !r.talentReply ? { ...r, talentReply: reply } : r))
    );
  };

  const handleAppealReview = (reviewId: string) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, appealedByAuthor: true } : r))
    );
  };

  const handleReportReview = (reviewId: string) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, reportedByTalent: true } : r))
    );
  };

  const handleAddCompanyReview = (newCompRev: CompanyReview) => {
    setCompanyReviews((prev) => [newCompRev, ...prev]);
  };

  return (
    <LayoutShell
      activeMenu={activeMenu}
      onSelectMenu={setActiveMenu}
      userMode={userMode}
      onChangeUserMode={setUserMode}
      onStartDemo={handleStartDemo}
    >
      {demoNotice && (
        <div
          role="status"
          className="mb-5 px-4 py-3 rounded-xl bg-[#1F2038] text-white text-xs sm:text-sm font-medium flex items-center justify-between gap-4"
        >
          <span>{demoNotice}</span>
          <button
            type="button"
            onClick={() => setDemoNotice(null)}
            className="text-xs text-[#D9F98F] font-semibold whitespace-nowrap"
          >
            닫기
          </button>
        </div>
      )}

      {userMode === 'talent' ? (
        <TalentWorkspaceView
          offeredTasks={offeredTasks}
          onRespondOffer={handleRespondOffer}
          reviews={reviews}
          onReplyReview={handleReplyReview}
          onReportReview={handleReportReview}
          onAddCompanyReview={handleAddCompanyReview}
        />
      ) : (
        <>
          {activeMenu === 'dashboard' && (
            <DashboardView
              featuredProducts={featuredProducts}
              currentTask={task}
              managementStage={managementStage}
              onSelectProduct={handleSelectProduct}
              onNavigate={setActiveMenu}
              onStartDemo={handleStartDemo}
            />
          )}

          {activeMenu === 'store' && (
            <StoreView
              products={TASK_PRODUCTS}
              onSelectProduct={handleSelectProduct}
            />
          )}

          {activeMenu === 'pricing' && (
            <PricingView
              selectedPlan={task.pricingPlan}
              onSelectPlan={handleSelectPlanFromPricing}
              onApplyAndGoToRegistration={(plan) => {
                handleSelectPlanFromPricing(plan);
                setActiveMenu('registration');
              }}
            />
          )}

          {activeMenu === 'diagnosis' && (
            <DiagnosisView
              products={TASK_PRODUCTS}
              onSelectRecommendedProduct={handleSelectProduct}
            />
          )}

          {activeMenu === 'registration' && (
            <RegistrationView
              task={task}
              onChangeTask={handleChangeTask}
              onCompleteRegistration={() => {
                setManagementStage(2);
                setActiveMenu('matching');
              }}
            />
          )}

          {activeMenu === 'matching' && (
            <MatchingView
              task={task}
              reviews={reviews}
              onChangeTask={handleChangeTask}
              selectedComboIndex={selectedComboIndex}
              onSelectComboIndex={setSelectedComboIndex}
              manualReplacements={manualReplacements}
              onReplaceMember={handleReplaceMember}
              onInspectReputation={(talentId) => {
                setSelectedReputationTalentId(talentId);
                setActiveMenu('reputation');
              }}
              onGoToEdit={() => setActiveMenu('registration')}
              onGoToContract={() => {
                setManagementStage(3);
                setActiveMenu('contract');
              }}
            />
          )}

          {activeMenu === 'reputation' && (
            <ReputationView
              talents={TALENTS}
              selectedTalentId={selectedReputationTalentId}
              onSelectTalentId={setSelectedReputationTalentId}
              currentTask={task}
              managementStage={managementStage}
              reviews={reviews}
              onAddReview={handleAddReview}
              onReplyReview={handleReplyReview}
              onAppealReview={handleAppealReview}
              onReportReview={handleReportReview}
              companyReviews={companyReviews}
              onGoToManagement={() => setActiveMenu('management')}
            />
          )}

          {activeMenu === 'contract' && (
            <ContractView
              task={task}
              assignedMembers={activeMembers}
              contractType={contractType}
              onChangeContractType={setContractType}
              onConfirmAndGoToManagement={() => {
                setManagementStage(4);
                setActiveMenu('management');
              }}
            />
          )}

          {activeMenu === 'management' && (
            <ManagementView
              task={task}
              onToggleChecklist={handleToggleChecklist}
              assignedMembers={activeMembers}
              stage={managementStage}
              onChangeStage={setManagementStage}
              submissions={submissions}
              revisions={revisions}
              onAddRevision={handleAddRevision}
              onApplyAbsenceReplacement={handleApplyAbsenceReplacement}
              onGoToReputationWrite={() => {
                if (activeMembers[0]) {
                  setSelectedReputationTalentId(activeMembers[0].talent.id);
                }
                setActiveMenu('reputation');
              }}
            />
          )}

          {activeMenu === 'simulator' && <SimulatorView />}

          {activeMenu === 'guide' && <GuideView onNavigate={setActiveMenu} />}
        </>
      )}
    </LayoutShell>
  );
}
