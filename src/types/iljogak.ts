export type MenuId =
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

export type UserMode = 'company' | 'talent';

export type TaskCategory = '사무' | '홍보' | '온라인 판매';

export type TaskWorkType = '자료 정리' | '데이터 입력' | '홍보 이미지' | '상품 등록';

export type DataSecurityType = 'public' | 'internal_pii' | 'confidential';

export type SecurityGrade = '허용' | '조건부' | '제외';

export type PricingPlan = 'per_case' | 'subscription';

export type ContractType = 'part_time' | 'independent';

export type ManagementStage = 1 | 2 | 3 | 4 | 5;

export interface TaskProduct {
  id: string;
  title: string;
  category: TaskCategory;
  taskType: TaskWorkType;
  shortDesc: string;
  scopeTemplate: string;
  requiredHours: number;
  requiredSkills: string[];
  dataType: DataSecurityType;
  securityGrade: SecurityGrade;
  estimatedPay: number;
  defaultDeadlineHour: number;
  defaultChecklist: string[];
  featuredOnDashboard?: boolean;
}

export interface TimeWindow {
  start: number;
  end: number;
}

export interface Talent {
  id: string;
  alias: string;
  region: '김해' | '창원' | '양산';
  skills: string[];
  availableWindows: TimeWindow[];
  hourlyRate: number;
  completedCount: number;
  onTimeRate: number;
  rehireRate: number;
  verifiedIdentity: boolean;
  work24Certified: boolean;
  work24CourseName?: string;
  work24Hours?: number;
  work24CompletedDate?: string;
  roleSpecialty: '자료 수집' | '자료 편집' | '검수·통합' | '콘텐츠 제작' | '상품 등록';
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
  scope: string;
  requiredHours: number;
  deadlineDate: string;
  deadlineHour: number;
  budgetCap: number;
  requiredSkills: string[];
  checklist: ChecklistItem[];
  dataType: DataSecurityType;
  pricingPlan: PricingPlan;
  conditionalChecks: {
    legalBasis: boolean;
    deidentify: boolean;
    accessControl: boolean;
  };
}

export type ReviewModerationStatus =
  | 'published'
  | 'masked_published'
  | 'held'
  | 'under_review';

export interface ReviewCriteriaScores {
  accuracy: number;     // 정확도
  punctuality: number;  // 납기 준수
  communication: number;// 소통
  revision: number;     // 수정 대응
  completeness: number; // 결과물 완성도
}

export interface TalentReview {
  id: string;
  talentId: string;
  authorLabel: string; // 예: "김해 제조 소기업"
  taskType: TaskWorkType;
  rating: number;
  criteria: ReviewCriteriaScores;
  comment: string;
  originalComment?: string;
  createdAt: string;
  completedVerified: boolean;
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
  clarity: number;       // 지시 명확성
  paymentSpeed: number;  // 지급 신속성
  scopeCompliance: number; // 요구 범위 준수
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
  startHour: number;
  endHour: number;
  hours: number;
  estimatedPay: number;
  similarTypeAvgRating: number | null;
  similarTypeCount: number;
  aiSummaryOneLiner: string;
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
  completionHour: number;
  totalTalentPay: number;
  platformFee: number;
  totalEstimatedCost: number;
  scoreBreakdown: {
    timeFit: number;          // max 35
    skillMatch: number;       // max 25
    similarReputation: number;// max 15
    history: number;          // max 15
    cost: number;             // max 10
    total: number;            // max 100
  };
}

export interface MatchingAnalysis {
  combinations: MatchingCombination[];
  excludedCandidates: ExcludedCandidate[];
  maxAvailableHoursBeforeDeadline: number;
  suggestedDeadlineHour: number | null;
  soloComparison: {
    feasible: boolean;
    availableHours: number;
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
  role: string;
  timeWindow: string;
  hours: number;
  pay: number;
  dataGrade: SecurityGrade;
  status: '대기' | '수락' | '거절';
}
