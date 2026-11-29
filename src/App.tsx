import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CompanyReview,
  ContractState,
  ContractType,
  InterimSubmission,
  ManagementStage,
  MenuId,
  OfferedTaskItem,
  PricingPlan,
  RevisionEntry,
  Talent,
  TalentMenuId,
  TalentReview,
  TaskCategory,
  TaskProduct,
  TaskRequest,
  TaskWorkType,
  UserMode,
  VisitRegion,
  WorkMode,
} from './types/iljogak';
import {
  addDaysISO,
  BASE_TODAY_DATE,
  DEFAULT_DEMO_TASK,
  getMetaForTaskType,
  INITIAL_OFFERED_TASKS,
  INITIAL_REVISIONS,
  INITIAL_SUBMISSIONS,
  PACK_INSPECT_DEMO_TASK,
  TALENTS,
  TASK_PRODUCTS,
} from './data/mockData';
import { INITIAL_COMPANY_REVIEWS, INITIAL_TALENT_REVIEWS } from './data/reviewData';
import { getTalentSkillLevelForTask, runRuleBasedMatching } from './utils/matchingEngine';
import { VoiceCommandRule } from './utils/voiceCommands';
import { LayoutShell } from './components/LayoutShell';
import { VoiceCommandModal } from './components/VoiceCommandModal';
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

function buildSnapshotKey(task: TaskRequest, contractType: ContractType): string {
  return `${task.title}|${task.requiredHours}|${task.deadlineDate}|${task.deadlineHour}|${contractType}`;
}

function nextVersion(ver: string): string {
  const parts = ver.replace('v', '').split('.').map(Number);
  const minor = (parts[1] ?? 0) + 1;
  return `v${parts[0] ?? 1}.${minor}`;
}

export default function App() {
  const [activeMenu, setActiveMenu] = useState<MenuId>('dashboard');
  const [userMode, setUserMode] = useState<UserMode>('company');
  const [menuDrawerOpen, setMenuDrawerOpen] = useState<boolean>(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState<boolean>(false);
  const [isAppMode, setIsAppMode] = useState<boolean>(false);

  const [talents, setTalents] = useState<Talent[]>(TALENTS);
  const [task, setTask] = useState<TaskRequest>(DEFAULT_DEMO_TASK);
  const [selectedComboIndex, setSelectedComboIndex] = useState<number>(0);
  const [manualReplacements, setManualReplacements] = useState<Record<string, Talent>>({});
  const [contractType, setContractType] = useState<ContractType>('independent');
  const [managementStage, setManagementStage] = useState<ManagementStage>(4);
  const [submissions] = useState<InterimSubmission[]>(INITIAL_SUBMISSIONS);
  const [revisions, setRevisions] = useState<RevisionEntry[]>(INITIAL_REVISIONS);
  const [offeredTasks, setOfferedTasks] = useState<OfferedTaskItem[]>(INITIAL_OFFERED_TASKS);
  const [reviews, setReviews] = useState<TalentReview[]>(INITIAL_TALENT_REVIEWS);
  const [companyReviews, setCompanyReviews] = useState<CompanyReview[]>(INITIAL_COMPANY_REVIEWS);
  const [selectedReputationTalentId, setSelectedReputationTalentId] = useState<string>('t-a');
  const [storeFilterCategories, setStoreFilterCategories] = useState<TaskCategory[]>([]);
  const [regSelection, setRegSelection] = useState<{
    category: TaskCategory | null;
    taskType: TaskWorkType | null;
  }>({ category: null, taskType: null });
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  const [contractState, setContractState] = useState<ContractState>(() => ({
    version: 'v1.0',
    snapshotKey: buildSnapshotKey(DEFAULT_DEMO_TASK, 'independent'),
    companySignature: null,
    talentSignature: null,
    registered: false,
    invalidatedNotice: null,
    history: [
      {
        timestamp: '2026-11-28 09:10',
        event: '표준 계약서 초안 생성',
        version: 'v1.0',
      },
    ],
  }));

  const activateHiddenDemo = useCallback(() => {
    setTask({ ...DEFAULT_DEMO_TASK });
    setRegSelection({
      category: DEFAULT_DEMO_TASK.category,
      taskType: DEFAULT_DEMO_TASK.taskType,
    });
    setSelectedComboIndex(0);
    setManualReplacements({});
    setContractType('independent');
    setManagementStage(4);
    setRevisions(INITIAL_REVISIONS);
    setReviews(INITIAL_TALENT_REVIEWS);
    setSelectedReputationTalentId('t-a');
    setUserMode('company');
    setActiveMenu('matching');
    setDemoNotice(
      '숨겨진 데모 프리셋("공개 제품 자료 정리 100건 · 8인시 · 당일 18시 마감")이 자동 입력되었습니다.'
    );
    window.setTimeout(() => setDemoNotice(null), 5000);
  }, []);

  const activatePackInspectDemo = useCallback(() => {
    setTask({ ...PACK_INSPECT_DEMO_TASK });
    setRegSelection({
      category: PACK_INSPECT_DEMO_TASK.category,
      taskType: PACK_INSPECT_DEMO_TASK.taskType,
    });
    setSelectedComboIndex(0);
    setManualReplacements({});
    setContractType('independent');
    setManagementStage(4);
    setRevisions(INITIAL_REVISIONS);
    setReviews(INITIAL_TALENT_REVIEWS);
    setSelectedReputationTalentId('t-i');
    setUserMode('company');
    setActiveMenu('matching');
    setDemoNotice(
      '현장 포장+교차 검수 데모("포장 후 최종 검수까지 6인시 · 김해 현장")가 자동 입력되었습니다.'
    );
    window.setTimeout(() => setDemoNotice(null), 5000);
  }, []);

  // Detect ?app=1 / standalone PWA & ?demo=1 / ?demo=pack + Ctrl+Shift+D shortcut (§5-1, §5-14, §8)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const standaloneMatch =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);

    if (params.get('app') === '1' || standaloneMatch) {
      setIsAppMode(true);
    }

    const demoParam = params.get('demo');
    if (demoParam === 'pack') {
      activatePackInspectDemo();
    } else if (demoParam === '1') {
      activateHiddenDemo();
    }

    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toUpperCase() === 'D') {
        e.preventDefault();
        activateHiddenDemo();
      }
    };

    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [activateHiddenDemo, activatePackInspectDemo]);

  // Auto-invalidate electronic signatures if contract terms/task change (§5-8)
  useEffect(() => {
    const nextSnap = buildSnapshotKey(task, contractType);
    setContractState((prev) => {
      if (prev.snapshotKey === nextSnap) return prev;
      if (!prev.companySignature && !prev.talentSignature) {
        return { ...prev, snapshotKey: nextSnap };
      }
      const nextVer = nextVersion(prev.version);
      return {
        version: nextVer,
        snapshotKey: nextSnap,
        companySignature: null,
        talentSignature: null,
        registered: false,
        invalidatedNotice: `업무 조건 또는 계약 유형이 변경되어 기존 서명(${prev.version})이 무효화되었습니다. ${nextVer} 계약서에 다시 서명해 주세요.`,
        history: [
          {
            timestamp: new Date().toLocaleTimeString('ko-KR', {
              hour: '2-digit',
              minute: '2-digit',
            }),
            event: '계약 조건 수정으로 기존 서명 무효화 및 버전 갱신',
            version: nextVer,
          },
          ...prev.history,
        ],
      };
    });
  }, [task, contractType]);

  const featuredProducts = useMemo(
    () => TASK_PRODUCTS.filter((p) => p.featuredOnDashboard),
    []
  );

  const matchingAnalysis = useMemo(
    () => runRuleBasedMatching(task, talents, reviews),
    [task, talents, reviews]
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
        matchedSkillLevel: getTalentSkillLevelForTask(rep, task),
      };
    });
  }, [activeCombo, manualReplacements, task]);

  // Switch user mode -> jump directly to mode's Home (§4-1 & §4-2)
  const handleChangeUserMode = (nextMode: UserMode) => {
    setUserMode(nextMode);
    setMenuDrawerOpen(false);
    setActiveMenu(nextMode === 'company' ? 'dashboard' : 'talent_home');
  };

  const handleSelectProduct = (product: TaskProduct) => {
    const isOnsite = product.workMode === '현장 방문';
    const isPack = product.taskType === '포장' || Boolean(product.isPackInspectBundle);
    const isInspect = product.taskType === '제품 검수' || Boolean(product.isPackInspectBundle);
    setTask({
      productId: product.id,
      title: product.title,
      category: product.category,
      taskType: product.taskType,
      workMode: product.workMode,
      isPackInspectBundle: product.isPackInspectBundle,
      scope: product.scopeTemplate,
      requiredHours: product.requiredHours,
      deadlineDate: isOnsite ? addDaysISO(BASE_TODAY_DATE, 1) : DEFAULT_DEMO_TASK.deadlineDate,
      deadlineHour: product.defaultDeadlineHour,
      workStartHour: 0,
      workEndHour: 24,
      includeWeekends: product.requiredHours === 1 || isOnsite,
      budgetCap: product.estimatedPay + 20000,
      requiredSkills: [...product.requiredSkills],
      minSkillLevel: product.minSkillLevel,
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
      workRegion: isOnsite ? '김해' : undefined,
      onsiteLocationDetail: isOnsite ? '김해시 주촌면 작업장 (상세 주소는 계약 확정 후 공개)' : undefined,
      workEnvironment: isOnsite ? '실내 작업장 · 작업대/조명 구비' : undefined,
      safetyGearProvided: isOnsite ? true : undefined,
      productHandling: isOnsite ? '일반' : undefined,
      packagingQuantity: isPack ? 100 : undefined,
      packingMaterialOwner: isPack ? '기업 제공' : undefined,
      inspectionQuantity: isInspect ? 120 : undefined,
      inspectionCriteriaText: isInspect ? '외관 스크래치·파손·라벨 누락·수량 일치 여부 확인' : undefined,
      defectRuleText: isInspect ? '기준표 외관 훼손·수량 미달 시 불량 분리 기록' : undefined,
      defectRecordMethod: isInspect ? '사진 첨부' : undefined,
      isUnreleasedPrototypePhysical: false,
    });
    setRegSelection({ category: product.category, taskType: product.taskType });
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

  const handleCompanySign = (dataUrl: string) => {
    const nowStr = new Date().toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setContractState((prev) => ({
      ...prev,
      invalidatedNotice: null,
      companySignature: {
        signerRole: 'company',
        signerAlias: '김해 정밀부품 제조 소기업',
        signedAt: nowStr,
        version: prev.version,
        dataUrl,
      },
      history: [
        { timestamp: nowStr, event: '기업 담당자 전자서명 완료', version: prev.version },
        ...prev.history,
      ],
    }));
  };

  const handleRespondOffer = (id: string, status: '수락' | '거절', signatureDataUrl?: string) => {
    setOfferedTasks((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    if (status === '수락' && signatureDataUrl) {
      const nowStr = new Date().toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      setContractState((prev) => ({
        ...prev,
        invalidatedNotice: null,
        talentSignature: {
          signerRole: 'talent',
          signerAlias: '인재 A',
          signedAt: nowStr,
          version: prev.version,
          dataUrl: signatureDataUrl,
        },
        history: [
          { timestamp: nowStr, event: '인재 A 수락 전자서명 완료', version: prev.version },
          ...prev.history,
        ],
      }));
    }
  };

  const handleUpdateTalentWeeklyHours = (talentId: string, dayOfWeek: number, hours: number[]) => {
    setTalents((prev) =>
      prev.map((t) =>
        t.id === talentId
          ? {
              ...t,
              availableHoursByDayOfWeek: {
                ...t.availableHoursByDayOfWeek,
                [dayOfWeek]: hours,
              },
            }
          : t
      )
    );
  };

  const handleUpdateTalentDateException = (
    talentId: string,
    dateStr: string,
    hours: number[] | null
  ) => {
    setTalents((prev) =>
      prev.map((t) => {
        if (t.id !== talentId) return t;
        const nextEx = { ...t.dateExceptions };
        if (hours === null) {
          delete nextEx[dateStr];
        } else {
          nextEx[dateStr] = hours;
        }
        return { ...t, dateExceptions: nextEx };
      })
    );
  };

  const handleUpdateTalentOnsitePrefs = (
    talentId: string,
    workModes: WorkMode[],
    visitRegions: VisitRegion[]
  ) => {
    setTalents((prev) =>
      prev.map((t) => (t.id === talentId ? { ...t, workModes, visitRegions } : t))
    );
  };

  const handleToggleStoreCategory = (cat: TaskCategory | 'ALL') => {
    if (cat === 'ALL') {
      setStoreFilterCategories([]);
      return;
    }
    setStoreFilterCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleOpenStoreCategory = (cat: TaskCategory) => {
    setStoreFilterCategories([cat]);
    setUserMode('company');
    setActiveMenu('store');
  };

  const handleExecuteVoiceRule = (rule: VoiceCommandRule) => {
    if (rule.actionType === 'open_menu') {
      setMenuDrawerOpen(true);
      return;
    }

    if (rule.actionType === 'navigate' && rule.targetMenu) {
      if (rule.id === 'vc-home') {
        setActiveMenu(userMode === 'company' ? 'dashboard' : 'talent_home');
      } else {
        if (rule.requiredMode && rule.requiredMode !== userMode) {
          setUserMode(rule.requiredMode);
        }
        if (rule.targetMenu === 'store' && rule.filterCategory) {
          setStoreFilterCategories([rule.filterCategory]);
        }
        setActiveMenu(rule.targetMenu);
      }
      return;
    }

    if (rule.actionType === 'fill_task_type' && rule.fillTaskType) {
      const nextType = rule.fillTaskType;
      const meta = getMetaForTaskType(nextType);
      const isOnsite = meta.workMode === '현장 방문';
      setTask((prev) => ({
        ...prev,
        category: meta.category,
        taskType: nextType,
        workMode: meta.workMode,
        isPackInspectBundle: false,
        requiredSkills: [...meta.defaultSkills],
        checklist: meta.defaultChecklist.map((label, idx) => ({
          id: `chk-voice-${idx}`,
          label,
          checked: false,
        })),
        workRegion: isOnsite ? (prev.workRegion ?? '김해') : prev.workRegion,
        onsiteLocationDetail: isOnsite
          ? (prev.onsiteLocationDetail ?? '김해시 주촌면 작업장 (상세 주소는 계약 확정 후 공개)')
          : prev.onsiteLocationDetail,
        workEnvironment: isOnsite
          ? (prev.workEnvironment ?? '실내 작업장 · 작업대/조명 구비')
          : prev.workEnvironment,
        safetyGearProvided: isOnsite ? (prev.safetyGearProvided ?? true) : prev.safetyGearProvided,
        productHandling: isOnsite ? (prev.productHandling ?? '일반') : prev.productHandling,
      }));
      setRegSelection({ category: meta.category, taskType: nextType });
      setUserMode('company');
      setActiveMenu('registration');
      setDemoNotice(`음성 명령 적용: 대분류 [${meta.category}] · 업무 유형 [${nextType}]이 설정되었습니다.`);
      window.setTimeout(() => setDemoNotice(null), 4000);
      return;
    }

    if (rule.actionType === 'set_tomorrow_3pm_deadline') {
      const nextDate = addDaysISO(BASE_TODAY_DATE, 1);
      setTask((prev) => ({
        ...prev,
        deadlineDate: nextDate,
        deadlineHour: 15,
      }));
      setUserMode('company');
      setActiveMenu('matching');
      setDemoNotice('음성 명령 적용: 마감 일시가 내일 15:00로 변경되었습니다.');
      window.setTimeout(() => setDemoNotice(null), 4000);
    }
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

  const talentActiveTab: TalentMenuId =
    activeMenu.startsWith('talent_') || activeMenu === 'guide'
      ? (activeMenu as TalentMenuId)
      : 'talent_home';

  return (
    <LayoutShell
      activeMenu={activeMenu}
      onSelectMenu={setActiveMenu}
      userMode={userMode}
      onChangeUserMode={handleChangeUserMode}
      menuDrawerOpen={menuDrawerOpen}
      onSetMenuDrawerOpen={setMenuDrawerOpen}
      isAppMode={isAppMode}
      onOpenVoiceModal={() => setVoiceModalOpen(true)}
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

      {activeMenu === 'guide' ? (
        <GuideView onNavigate={setActiveMenu} />
      ) : userMode === 'talent' ? (
        <TalentWorkspaceView
          activeTab={talentActiveTab}
          onNavigate={setActiveMenu}
          talents={talents}
          onUpdateTalentWeeklyHours={handleUpdateTalentWeeklyHours}
          onUpdateTalentDateException={handleUpdateTalentDateException}
          onUpdateTalentOnsitePrefs={handleUpdateTalentOnsitePrefs}
          offeredTasks={offeredTasks}
          onRespondOffer={handleRespondOffer}
          reviews={reviews}
          onReplyReview={handleReplyReview}
          onReportReview={handleReportReview}
          onAddCompanyReview={handleAddCompanyReview}
          contractState={contractState}
          task={task}
          managementStage={managementStage}
        />
      ) : (
        <>
          {activeMenu === 'dashboard' && (
            <DashboardView
              featuredProducts={featuredProducts}
              currentTask={task}
              managementStage={managementStage}
              isAppMode={isAppMode}
              onOpenVoiceModal={() => setVoiceModalOpen(true)}
              onSelectProduct={handleSelectProduct}
              onOpenStoreCategory={handleOpenStoreCategory}
              onNavigate={setActiveMenu}
            />
          )}

          {activeMenu === 'store' && (
            <StoreView
              products={TASK_PRODUCTS}
              selectedCategories={storeFilterCategories}
              onToggleCategory={handleToggleStoreCategory}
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
              selectedCategory={regSelection.category}
              selectedTaskType={regSelection.taskType}
              onChangeSelection={setRegSelection}
              talents={talents}
              reviews={reviews}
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
              talents={talents}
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
              onGoToEdit={() => {
                setRegSelection({ category: task.category, taskType: task.taskType });
                setActiveMenu('registration');
              }}
              onGoToContract={() => {
                setManagementStage(3);
                setActiveMenu('contract');
              }}
            />
          )}

          {activeMenu === 'reputation' && (
            <ReputationView
              talents={talents}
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
              contractState={contractState}
              onCompanySign={handleCompanySign}
              onConfirmAndGoToManagement={() => {
                setContractState((prev) => ({
                  ...prev,
                  registered: true,
                  history: [
                    {
                      timestamp: new Date().toLocaleTimeString('ko-KR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      }),
                      event: '전자서명 계약서 등록 확정 (업무 관리 전환)',
                      version: prev.version,
                    },
                    ...prev.history,
                  ],
                }));
                setManagementStage(4);
                setActiveMenu('management');
              }}
            />
          )}

          {activeMenu === 'management' && (
            <ManagementView
              task={task}
              talents={talents}
              onToggleChecklist={handleToggleChecklist}
              assignedMembers={activeMembers}
              stage={managementStage}
              onChangeStage={setManagementStage}
              submissions={submissions}
              revisions={revisions}
              onAddRevision={handleAddRevision}
              onApplyAbsenceReplacement={handleApplyAbsenceReplacement}
              contractState={contractState}
              onGoToContract={() => setActiveMenu('contract')}
              onGoToReputationWrite={() => {
                if (activeMembers[0]) {
                  setSelectedReputationTalentId(activeMembers[0].talent.id);
                }
                setActiveMenu('reputation');
              }}
            />
          )}

          {activeMenu === 'simulator' && <SimulatorView />}
        </>
      )}

      <VoiceCommandModal
        isOpen={voiceModalOpen}
        isAppMode={isAppMode}
        onClose={() => setVoiceModalOpen(false)}
        onExecuteRule={handleExecuteVoiceRule}
      />
    </LayoutShell>
  );
}
