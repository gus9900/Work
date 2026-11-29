export type CompanyMenuId =
  | 'dashboard'
  | 'store'
  | 'pricing'
  | 'diagnosis'
  | 'registration'
  | 'matching'
  | 'reputation'
  | 'contract'
  | 'management'
  | 'simulator'
  | 'guide';

export type TalentMenuId =
  | 'talent_home'
  | 'talent_profile'
  | 'talent_levels'
  | 'talent_calendar'
  | 'talent_offers'
  | 'talent_active'
  | 'talent_history'
  | 'talent_reputation'
  | 'talent_company_review'
  | 'talent_settlement'
  | 'guide';

export type MenuId = CompanyMenuId | TalentMenuId;

export type UserMode = 'company' | 'talent';

export type TaskCategory = '사무·자료' | '홍보' | '온라인 판매' | '포장' | '제품 검수';

export type TaskWorkType =
  | '자료 정리'
  | '데이터 입력'
  | '홍보 이미지'
  | '상품 정보 정리·등록'
  | '제품 포장'
  | '제품 검수';

export type WorkMode = '원격' | '현장 방문';

export type VisitRegion = '김해' | '창원' | '양산';

export type OnsiteProductHandling = '일반' | '파손 주의' | '식품·위생 관련';

export type PackingMaterialOwner = '기업 제공' | '별도 협의';

export type DefectRecordMethod = '사진 첨부' | '체크 기록';

export type DataSecurityType = 'public' | 'internal_pii' | 'confidential';

export type SecurityGrade = '허용' | '조건부' | '제외';

export type PricingPlan = 'per_case' | 'subscription';

export type ContractType = 'part_time' | 'independent';

export type ManagementStage = 1 | 2 | 3 | 4 | 5;

export type SkillLevelNum = 1 | 2 | 3 | 4 | 5;

export interface SkillLevelMeta {
  level: SkillLevelNum;
  name: '입문' | '기초' | '숙련' | '전문' | '마스터';
  summary: string;
  criteriaDesc: string;
}

export interface TalentSkillDetail {
  skill: string;
  level: SkillLevelNum;
  completedCount: number;
  avgRating: number | null;
  onTimeRate: number;
  work24Hours: number;
  nextLevelRemaining?: string;
  promotionReady?: boolean;
}

export interface TaskProduct {
  id: string;
  title: string;
  category: TaskCategory;
  taskType: TaskWorkType;
  workMode: WorkMode;
  isPackInspectBundle?: boolean;
  shortDesc: string;
  scopeTemplate: string;
  requiredHours: number;
  requiredSkills: string[];
  minSkillLevel: SkillLevelNum;
  dataType: DataSecurityType;
  securityGrade: SecurityGrade;
  estimatedPay: number;
  defaultDeadlineHour: number;
  defaultChecklist: string[];
  featuredOnDashboard?: boolean;
  onsiteSafetyNotice?: string;
}

export interface TimeWindow {
  date: string; // YYYY-MM-DD
  start: number;
  end: number;
}

export interface Talent {
  id: string;
  alias: string;
  region: VisitRegion;
  workModes: WorkMode[];
  visitRegions: VisitRegion[];
  skills: string[];
  skillDetails: TalentSkillDetail[];
  availableHoursByDayOfWeek: Record<number, number[]>; // 0=Sun..6=Sat -> start hours [9, 10, ...]
  dateExceptions: Record<string, number[]>; // YYYY-MM-DD -> explicit available start hours
  hourlyRate: number;
  completedCount: number;
  onTimeRate: number;
  rehireRate: number;
  verifiedIdentity: boolean;
  work24Certified: boolean;
  work24CourseName?: string;
  work24Hours?: number;
  work24CompletedDate?: string;
  roleSpecialty:
    | '자료 수집'
    | '자료 편집'
    | '검수·통합'
    | '콘텐츠 제작'
    | '상품 등록'
    | '제품 포장'
    | '포장 보조'
    | '제품 검수';
  recentHoursWithDemoCompany: number;
  recentContractsWithDemoCompany: number;
  isNewNoReviews?: boolean;
}

export interface CompanyProfile {
  id: string;
  name: string;
  region: string;
  industry: '제조' | '온라인 판매' | '행사 운영';
  employeeCount: number;
  mainPainPoint: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface TaskRequest {
  productId?: string;
  title: string;
  category: TaskCategory;
  taskType: TaskWorkType;
  workMode: WorkMode;
  isPackInspectBundle?: boolean;
  scope: string;
  requiredHours: number;
  deadlineDate: string; // YYYY-MM-DD
  deadlineHour: number;
  workStartHour: number;
  workEndHour: number;
  includeWeekends: boolean;
  budgetCap: number;
  requiredSkills: string[];
  minSkillLevel: SkillLevelNum;
  checklist: ChecklistItem[];
  dataType: DataSecurityType;
  pricingPlan: PricingPlan;
  conditionalChecks: {
    legalBasis: boolean;
    deidentify: boolean;
    accessControl: boolean;
  };
  // 현장 방문 및 포장·검수 전용 입력 항목
  workRegion?: VisitRegion;
  onsiteLocationDetail?: string;
  workEnvironment?: string;
  safetyGearProvided?: boolean;
  productHandling?: OnsiteProductHandling;
  packagingQuantity?: number;
  packagingGuideFileName?: string;
  packingMaterialOwner?: PackingMaterialOwner;
  inspectionQuantity?: number;
  inspectionCriteriaText?: string;
  defectRuleText?: string;
  defectRecordMethod?: DefectRecordMethod;
  isUnreleasedPrototypePhysical?: boolean;
}

export type ReviewModerationStatus =
  | 'published'
  | 'masked_published'
  | 'held'
  | 'under_review';

export interface PackagingCriteriaScores {
  condition: number;
  specCompliance: number;
  labelAccuracy: number;
  speed: number;
}

export interface InspectionCriteriaScores {
  defectDetection: number;
  criteriaCompliance: number;
  recordAccuracy: number;
  alertSpeed: number;
}

export interface ReviewCriteriaScores {
  accuracy: number;
  punctuality: number;
  communication: number;
  revision: number;
  completeness: number;
  packaging?: PackagingCriteriaScores;
  inspection?: InspectionCriteriaScores;
}

export interface TalentReview {
  id: string;
  talentId: string;
  authorLabel: string;
  taskType: TaskWorkType;
  rating: number;
  criteria: ReviewCriteriaScores;
  comment: string;
  originalComment?: string;
  createdAt: string;
  completedVerified: boolean;
  evidenceSubmitted?: boolean;
  wouldRehire: boolean;
  status: ReviewModerationStatus;
  moderationReason?: string;
  keywords: string[];
  talentReply?: string;
  reportedByTalent?: boolean;
  appealedByAuthor?: boolean;
}

export interface CompanyReview {
  id: string;
  companyName: string;
  authorAlias: string;
  taskType: TaskWorkType;
  clarity: number;
  paymentSpeed: number;
  scopeCompliance: number;
  safetyGuidance?: number;
  comment: string;
  createdAt: string;
}

export interface ReviewFilterResult {
  status: ReviewModerationStatus;
  statusLabel: string;
  processedText: string;
  reason: string;
  matchedRules: string[];
  countedInRating: boolean;
}

export interface AssignedMember {
  talent: Talent;
  assignedRole: string;
  date: string; // YYYY-MM-DD
  startHour: number;
  endHour: number;
  hours: number;
  estimatedPay: number;
  matchedSkillLevel: SkillLevelNum;
  similarTypeAvgRating: number | null;
  similarTypeCount: number;
  aiSummaryOneLiner: string;
  relatedTypeExperience?: string;
}

export interface ExcludedCandidate {
  talent: Talent;
  reason: string;
}

export interface MatchingCombination {
  id: string;
  label: string;
  members: AssignedMember[];
  totalAssignedHours: number;
  requiredHours: number;
  isFulfilled: boolean;
  meetsDeadline: boolean;
  completionDate: string;
  completionHour: number;
  totalTalentPay: number;
  platformFee: number;
  totalEstimatedCost: number;
  scoreBreakdown: {
    timeFit: number;
    skillMatch: number;
    similarReputation: number;
    history: number;
    cost: number;
    total: number;
  };
}

export interface MatchingAnalysis {
  combinations: MatchingCombination[];
  excludedCandidates: ExcludedCandidate[];
  maxAvailableHoursBeforeDeadline: number;
  suggestedDeadlineHour: number | null;
  suggestedNextDayDate: string | null;
  soloComparison: {
    feasible: boolean;
    availableHours: number;
    completionDate: string | null;
    completionHour: number | null;
    totalCost: number;
    note: string;
  };
  internalCostComparison: {
    internalDirectLabor: number;
    internalDelayOpportunityCost: number;
    internalTotal: number;
    externalTalentPay: number;
    externalPlatformFee: number;
    externalReviewAndOnboarding: number;
    externalReworkBuffer: number;
    externalTotal: number;
  };
}

export interface InterimSubmission {
  id: string;
  talentAlias: string;
  role: string;
  submittedAt: string;
  summary: string;
  status: '제출 완료' | '검수 중' | '보완 필요';
}

export interface RevisionEntry {
  id: string;
  timestamp: string;
  targetAlias: string;
  note: string;
  status: '조치 완료' | '진행 중';
}

export interface OfferedTaskItem {
  id: string;
  companyRegion: string;
  title: string;
  taskType: TaskWorkType;
  workMode: WorkMode;
  workRegion?: string;
  role: string;
  timeWindow: string;
  hours: number;
  pay: number;
  requiredSkill: string;
  minLevel: SkillLevelNum;
  dataGrade: SecurityGrade;
  status: '대기' | '수락' | '거절';
}

export interface ContractSignatureRecord {
  signerRole: 'company' | 'talent';
  signerAlias: string;
  signedAt: string;
  version: string;
  dataUrl: string;
}

export interface ContractState {
  version: string;
  snapshotKey: string;
  companySignature: ContractSignatureRecord | null;
  talentSignature: ContractSignatureRecord | null;
  registered: boolean;
  invalidatedNotice: string | null;
  history: {
    timestamp: string;
    event: string;
    version: string;
  }[];
}
