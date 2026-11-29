import {
  CompanyProfile,
  InterimSubmission,
  OfferedTaskItem,
  RevisionEntry,
  SkillLevelMeta,
  SkillLevelNum,
  Talent,
  TaskCategory,
  TaskProduct,
  TaskRequest,
  TaskWorkType,
  WorkMode,
} from '../types/iljogak';

export const BASE_TODAY_DATE = '2026-11-28';

// 2D 시간 조합 타임라인 전용 5색 팔레트 상수 (지정 팔레트 외 색상 사용 금지)
export const TIMELINE_COLORS = {
  panelBg: '#1F2038',
  textLight: '#F7F7FC',
  hourText: '#8B7FFB',
  both: '#D9F98F',
  talentOnly: '#8B7FFB',
  companyOnly: '#5B49E0',
  companyOnlyBorder: 'rgba(247, 247, 252, 0.4)',
  neither: 'rgba(247, 247, 252, 0.08)',
} as const;

export interface TaskTitleExampleChip {
  label: string;
  title: string;
  category: TaskCategory;
  taskType: TaskWorkType;
  productId?: string;
}

export const TASK_TITLE_EXAMPLES: TaskTitleExampleChip[] = [
  {
    label: 'ex: 공개 제품 자료 정리 100건',
    title: '공개 제품 자료 정리 100건',
    category: '사무',
    taskType: '자료 정리',
    productId: 'prod-100-catalog',
  },
  {
    label: 'ex: 엑셀 자료 입력 50건',
    title: '엑셀 자료 입력 50건',
    category: '사무',
    taskType: '데이터 입력',
    productId: 'prod-excel-50',
  },
  {
    label: 'ex: 기본 홍보 이미지 제작',
    title: '기본 홍보 이미지 제작',
    category: '홍보',
    taskType: '홍보 이미지',
    productId: 'prod-promo-image',
  },
  {
    label: 'ex: 상품 정보 10건 정리',
    title: '상품 정보 10건 정리',
    category: '온라인 판매',
    taskType: '상품 등록',
    productId: 'prod-small-10-items',
  },
  {
    label: 'ex: 소량 제품 포장',
    title: '소량 제품 포장 100개',
    category: '포장',
    taskType: '포장',
    productId: 'prod-pack-small',
  },
  {
    label: 'ex: 제품 외관 검수 및 불량 분류',
    title: '제품 외관 검수 및 불량 분류 150개',
    category: '포장',
    taskType: '제품 검수',
    productId: 'prod-inspect-visual',
  },
];

export function addDaysISO(baseDateStr: string, offsetDays: number): string {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatShortDateKR(dateStr: string): string {
  const [, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(`${dateStr}T00:00:00Z`);
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  const dayLabel = dayNames[dt.getUTCDay()];
  if (dateStr === BASE_TODAY_DATE) return `${m}/${d}(오늘·${dayLabel})`;
  if (dateStr === addDaysISO(BASE_TODAY_DATE, 1)) return `${m}/${d}(내일·${dayLabel})`;
  if (dateStr === addDaysISO(BASE_TODAY_DATE, 2)) return `${m}/${d}(모레·${dayLabel})`;
  return `${m}/${d}(${dayLabel})`;
}

export function getNextFridayISO(baseDateStr: string): string {
  const dt = new Date(`${baseDateStr}T00:00:00Z`);
  const day = dt.getUTCDay();
  const delta = day <= 5 ? 5 - day : 6;
  return addDaysISO(baseDateStr, delta === 0 ? 7 : delta);
}

export function rangeHours(startInclusive: number, endExclusive: number): number[] {
  const out: number[] = [];
  for (let h = startInclusive; h < endExclusive; h++) {
    out.push(h);
  }
  return out;
}

function buildWeekdaySchedule(
  weekdayHours: number[],
  saturdayHours: number[] = [],
  sundayHours: number[] = []
): Record<number, number[]> {
  return {
    0: sundayHours,
    1: weekdayHours,
    2: weekdayHours,
    3: weekdayHours,
    4: weekdayHours,
    5: weekdayHours,
    6: saturdayHours,
  };
}

export function generate30DayDates(baseDateStr = BASE_TODAY_DATE): string[] {
  return Array.from({ length: 30 }, (_, i) => addDaysISO(baseDateStr, i));
}

export interface TaskTaxonomyMeta {
  category: TaskCategory;
  subTypes: TaskWorkType[];
  defaultWorkMode: WorkMode;
  shortDesc: string;
  defaultSkills: string[];
  defaultChecklist: string[];
}

export interface TaskSubTypeMeta {
  taskType: TaskWorkType;
  category: TaskCategory;
  workMode: WorkMode;
  shortDesc: string;
  defaultSkills: string[];
  defaultChecklist: string[];
}

// §2-1 & §8 단일 공통 상수 기반 4대 카테고리 × 6개 업무 유형 분류 체계
export const TASK_TYPE_TAXONOMY: TaskTaxonomyMeta[] = [
  {
    category: '사무',
    subTypes: ['자료 정리', '데이터 입력'],
    defaultWorkMode: '원격',
    shortDesc: '규격표 취합, 발주·납품 대조, 엑셀 표준화 등 원격 사무 업무',
    defaultSkills: ['엑셀', '데이터정리', '문서검수'],
    defaultChecklist: [
      '필수 항목 누락 0건 확인',
      '단위·숫자 서식 표준화 완료',
      '중복 제거 및 통합 시트 1부 납품',
    ],
  },
  {
    category: '홍보',
    subTypes: ['홍보 이미지'],
    defaultWorkMode: '원격',
    shortDesc: '카드뉴스, 제품 배너, 리플릿 문안 교정 등 원격 홍보 지원',
    defaultSkills: ['이미지편집', '카드뉴스', '카피정리'],
    defaultChecklist: [
      '가이드 해상도 및 규격 파일 납품',
      '오탈자 및 가격·연락처 교정 완료',
      '수정 요청 반영본 최종 확인',
    ],
  },
  {
    category: '온라인 판매',
    subTypes: ['상품 등록'],
    defaultWorkMode: '원격',
    shortDesc: '상품 옵션표 정리, 대표 이미지 변환, 스토어 등록 시트 구성',
    defaultSkills: ['쇼핑몰등록', '엑셀', '이미지편집'],
    defaultChecklist: [
      '필수 고시정보 및 옵션 코드 입력 확인',
      '대표 이미지 규격 일괄 변환 완료',
      '업로드용 등록 시트 1부 납품',
    ],
  },
  {
    category: '포장',
    subTypes: ['포장', '제품 검수'],
    defaultWorkMode: '현장 방문',
    shortDesc: '소량 제품 완충 포장·송장 부착 및 출고 전 외관·수량 검수 등 현장 작업',
    defaultSkills: ['포장', '완충포장', '라벨·송장부착', '육안검수', '불량분류'],
    defaultChecklist: [
      '포장 규격 및 완충재 기준 준수 확인',
      '라벨·바코드·송장 부착 위치 및 일치 확인',
      '외관 스크래치·파손·수량 점검 및 불량 분리 기록',
      '작업 종료 후 증빙 제출 및 작업장 정리',
    ],
  },
];

export const TASK_SUBTYPE_META: Record<TaskWorkType, TaskSubTypeMeta> = {
  '자료 정리': {
    taskType: '자료 정리',
    category: '사무',
    workMode: '원격',
    shortDesc: '공개 카탈로그·규격표 수집, 열 표준화, 중복 제거 및 통합 시트 작성',
    defaultSkills: ['엑셀', '데이터정리', '문서검수'],
    defaultChecklist: [
      '필수 항목 누락 0건 확인',
      '단위·숫자 서식 표준화 완료',
      '중복 제거 및 통합 시트 1부 납품',
    ],
  },
  '데이터 입력': {
    taskType: '데이터 입력',
    category: '사무',
    workMode: '원격',
    shortDesc: '엑셀 거래처·발주·납품 내역 입력, 수식 검증 및 비식별 대조표 정리',
    defaultSkills: ['엑셀', '회계보조', '데이터정리'],
    defaultChecklist: [
      '입력 행 누락 및 오탈자 0건 확인',
      '합계·차이 수식 검증 완료',
      '개인정보 비식별 상태 최종 확인',
    ],
  },
  '홍보 이미지': {
    taskType: '홍보 이미지',
    category: '홍보',
    workMode: '원격',
    shortDesc: '신제품 카드뉴스, 웹 배너, 안내 이미지 편집 및 문안 교정',
    defaultSkills: ['이미지편집', '카드뉴스', '카피정리'],
    defaultChecklist: [
      '가이드 해상도 및 규격 파일 납품',
      '오탈자 및 가격·연락처 교정 완료',
      '수정 요청 반영본 최종 확인',
    ],
  },
  '상품 등록': {
    taskType: '상품 등록',
    category: '온라인 판매',
    workMode: '원격',
    shortDesc: '온라인 스토어 상품 옵션표 정리, 키워드 매핑 및 등록 시트 완성',
    defaultSkills: ['쇼핑몰등록', '엑셀', '이미지편집'],
    defaultChecklist: [
      '필수 고시정보 및 옵션 코드 입력 확인',
      '대표 이미지 규격 일괄 변환 완료',
      '업로드용 등록 시트 1부 납품',
    ],
  },
  포장: {
    taskType: '포장',
    category: '포장',
    workMode: '현장 방문',
    shortDesc: '소량 제품 완충 포장, 박스 조립, 라벨·송장 부착 등 현장 작업',
    defaultSkills: ['포장', '완충포장', '라벨·송장부착'],
    defaultChecklist: [
      '포장 규격 및 완충재 기준 준수 확인',
      '라벨·바코드·송장 부착 위치 및 일치 확인',
      '박스 봉인 상태 및 모서리 파손 점검',
      '목표 포장 수량 실물 집계 확인',
      '작업 종료 후 포장 완료 증빙 제출 및 작업장 정리',
    ],
  },
  '제품 검수': {
    taskType: '제품 검수',
    category: '포장',
    workMode: '현장 방문',
    shortDesc: '출고 전 외관·파손·수량·라벨 일치 육안 검수 및 불량 분리 기록',
    defaultSkills: ['육안검수', '불량분류', '치수·수량확인'],
    defaultChecklist: [
      '검수 기준표 100% 확인',
      '외관 스크래치·파손·오염 전수 확인',
      '수량 및 라벨·품번 일치 확인',
      '불량 분류 기록 제출 (양품·불량·보류)',
      '검수 완료 증빙 제출 및 현장 정리',
    ],
  },
};

export const TASK_CATEGORIES: TaskCategory[] = TASK_TYPE_TAXONOMY.map((t) => t.category);

export const TASK_WORK_TYPES: TaskWorkType[] = [
  '자료 정리',
  '데이터 입력',
  '홍보 이미지',
  '상품 등록',
  '포장',
  '제품 검수',
];

export function getTaxonomyForCategory(category: TaskCategory): TaskTaxonomyMeta {
  return TASK_TYPE_TAXONOMY.find((t) => t.category === category) ?? TASK_TYPE_TAXONOMY[0];
}

export function getMetaForTaskType(taskType: TaskWorkType): TaskSubTypeMeta {
  return TASK_SUBTYPE_META[taskType] ?? TASK_SUBTYPE_META['자료 정리'];
}

export function getCategoryForTaskType(taskType: TaskWorkType): TaskCategory {
  return getMetaForTaskType(taskType).category;
}

export function getRelatedExperienceLabel(taskType: TaskWorkType): string | null {
  if (taskType === '포장' || taskType === '제품 검수') {
    return '포장·검수 계열';
  }
  return null;
}

export const SKILL_LEVEL_CRITERIA: SkillLevelMeta[] = [
  {
    level: 1,
    name: '입문',
    summary: '고용24 관련 교육 이수 완료, 수행 이력 없음 또는 3건 미만',
    criteriaDesc: '고용24 인증 완료 시 자동 부여 (신규 인재 시작 단계)',
  },
  {
    level: 2,
    name: '기초',
    summary: '교육 이수 + 수행 3건 이상, 검수 통과율 기준 충족',
    criteriaDesc: '동일 직무 3건 완료 + 검수 통과율 90% 이상',
  },
  {
    level: 3,
    name: '숙련',
    summary: '수행 10건 이상, 납기 준수율·평점 기준 충족',
    criteriaDesc: '동일 직무 10건 이상 + 납기 준수 93% + 평점 4.2 이상',
  },
  {
    level: 4,
    name: '전문',
    summary: '수행 25건 이상, 높은 평점과 재의뢰 이력, 복합 업무 수행',
    criteriaDesc: '동일 직무 25건 이상 + 평점 4.6 + 재의뢰율 85% 이상',
  },
  {
    level: 5,
    name: '마스터',
    summary: '장기간 안정적 성과, 검수·통합 등 리드 역할 수행',
    criteriaDesc: '동일 직무 40건 이상 + 검수·통합 리드 이력 10건 이상',
  },
];

export function getSkillLevelMeta(level: SkillLevelNum): SkillLevelMeta {
  return SKILL_LEVEL_CRITERIA.find((m) => m.level === level) ?? SKILL_LEVEL_CRITERIA[0];
}

export const AVAILABLE_SKILLS = [
  '엑셀',
  '데이터정리',
  '문서검수',
  '이미지편집',
  '카드뉴스',
  '카피정리',
  '쇼핑몰등록',
  '회계보조',
  'CS응대문안',
  '포장',
  '완충포장',
  '라벨·송장부착',
  '육안검수',
  '불량분류',
  '치수·수량확인',
];

// §5-2 표준 업무 상품 정확히 10종 (원격 5 + 현장 5, 4대 카테고리)
export const TASK_PRODUCTS: TaskProduct[] = [
  {
    id: 'prod-100-catalog',
    title: '공개 제품 자료 정리 100건',
    category: '사무',
    taskType: '자료 정리',
    workMode: '원격',
    shortDesc: '공개 카탈로그·규격표 100건의 품목명, 규격, 단가를 표준 엑셀 양식으로 취합·검수합니다.',
    scopeTemplate:
      '공개된 제조 제품 규격표 및 웹 카탈로그 100건 데이터 수집, 열 표준화(품번·규격·단가), 중복 제거 및 최종 검수',
    requiredHours: 8,
    requiredSkills: ['엑셀', '데이터정리', '문서검수'],
    minSkillLevel: 2,
    dataType: 'public',
    securityGrade: '허용',
    estimatedPay: 150000,
    defaultDeadlineHour: 18,
    featuredOnDashboard: true,
    defaultChecklist: [
      '제품 100건 품번·규격·단가 누락 0건 확인',
      '단위 표기(mm/kg) 및 숫자 서식 통일 완료',
      '중복 품목 제거 및 통합 시트 1부 납품',
    ],
  },
  {
    id: 'prod-excel-50',
    title: '엑셀 자료 입력 50건',
    category: '사무',
    taskType: '데이터 입력',
    workMode: '원격',
    shortDesc: '비식별 처리된 발주·납품 내역 50건을 표준 엑셀 시트에 입력하고 수량 합계를 대조합니다.',
    scopeTemplate:
      '거래처 비식별 발주·납품 내역 50건 항목별 입력, 수량 차이 표기 및 합계 검증 시트 1부 작성',
    requiredHours: 2,
    requiredSkills: ['엑셀', '회계보조', '데이터정리'],
    minSkillLevel: 2,
    dataType: 'internal_pii',
    securityGrade: '조건부',
    estimatedPay: 38000,
    defaultDeadlineHour: 18,
    defaultChecklist: [
      '50건 입력 누락 및 오탈자 0건 확인',
      '개인 연락처·계좌번호 제거 상태 확인',
      '합계 수식 검증 완료',
    ],
  },
  {
    id: 'prod-promo-img',
    title: '기본 홍보 이미지 제작',
    category: '홍보',
    taskType: '홍보 이미지',
    workMode: '원격',
    shortDesc: '신제품 안내용 상세 배너·카드뉴스 5컷을 가이드 템플릿에 맞춰 제작·정리합니다.',
    scopeTemplate:
      '기업 제공 제품 사진 기반 홍보 카드뉴스 5매 및 웹 배너 2종 레이아웃 편집, 핵심 문구 배치',
    requiredHours: 8,
    requiredSkills: ['이미지편집', '카드뉴스', '카피정리'],
    minSkillLevel: 2,
    dataType: 'public',
    securityGrade: '허용',
    estimatedPay: 170000,
    defaultDeadlineHour: 18,
    featuredOnDashboard: true,
    defaultChecklist: [
      '카드뉴스 1080x1080px 5컷 PNG/원본 파일 납품',
      '오탈자 및 가격·연락처 표기 검수 완료',
      '웹 배너 2종 해상도 기준 충족',
    ],
  },
  {
    id: 'prod-mall-reg',
    title: '상품 정보 정리 및 등록',
    category: '온라인 판매',
    taskType: '상품 등록',
    workMode: '원격',
    shortDesc: '온라인 스토어 신규 상품 30종의 옵션·상세 문구·가격 정보를 양식에 맞춰 등록 준비합니다.',
    scopeTemplate:
      '상품 30종 옵션표 정리, 검색 키워드 5개씩 매핑, 대표 이미지 리사이징 및 등록 시트 완성',
    requiredHours: 8,
    requiredSkills: ['쇼핑몰등록', '엑셀', '이미지편집'],
    minSkillLevel: 2,
    dataType: 'internal_pii',
    securityGrade: '조건부',
    estimatedPay: 160000,
    defaultDeadlineHour: 18,
    featuredOnDashboard: true,
    defaultChecklist: [
      '상품 30종 필수 고시정보·옵션 코드 입력 확인',
      '내부 원가·거래처 식별정보 마스킹 확인',
      '대표 이미지 규격(1000x1000px) 일괄 변환',
    ],
  },
  {
    id: 'prod-small-10-items',
    title: '상품 정보 10건 정리 (1인시 소규모)',
    category: '온라인 판매',
    taskType: '상품 등록',
    workMode: '원격',
    shortDesc: '소량 상품 10건의 품목명·옵션·가격표를 1시간 내 단독으로 정리하는 소규모 단위 업무입니다.',
    scopeTemplate: '신규 입고 상품 10건 기본 사양 및 판매가 표기 정리, 오탈자 자체 검수',
    requiredHours: 1,
    requiredSkills: ['쇼핑몰등록', '엑셀'],
    minSkillLevel: 1,
    dataType: 'public',
    securityGrade: '허용',
    estimatedPay: 19000,
    defaultDeadlineHour: 17,
    defaultChecklist: [
      '상품 10건 옵션·판매가 누락 확인',
      '표준 업로드 시트 1부 납품',
    ],
  },
  {
    id: 'prod-pack-std',
    title: '소량 제품 포장 (100개)',
    category: '포장',
    taskType: '포장',
    workMode: '현장 방문',
    shortDesc: '김해·창원 작업장에서 출고 예정 제품 100개를 규격에 맞춰 완충 포장 및 박스 봉인합니다.',
    scopeTemplate:
      '완제품 100개 에어캡 완충 포장, 단상자 적입, 테이핑 봉인 및 묶음 팔레트 정리 (포장재 기업 제공)',
    requiredHours: 4,
    requiredSkills: ['포장', '완충포장', '라벨·송장부착'],
    minSkillLevel: 1,
    dataType: 'public',
    securityGrade: '허용',
    estimatedPay: 74000,
    defaultDeadlineHour: 18,
    onsiteSafetyNotice: '근무 장소(시·군) · 작업 환경 · 안전수칙 사전 확인 필요',
    defaultChecklist: [
      '포장 규격 및 완충재 기준 준수 확인',
      '라벨·바코드 부착 위치 및 방향 일치 확인',
      '박스 봉인 상태 및 모서리 파손 점검',
      '포장 수량 100개 실물 집계 완료',
      '완료 증빙(수량 기록) 제출 및 작업대 정리',
    ],
  },
  {
    id: 'prod-pack-invoice',
    title: '출고 전 박스 포장 및 송장 부착',
    category: '포장',
    taskType: '포장',
    workMode: '현장 방문',
    shortDesc:
      '당일 출고 예정 40박스의 완충 봉인 및 송장 부착을 처리합니다. 수취인 개인정보 포함 시 조건부 점검이 필요합니다.',
    scopeTemplate:
      '박스 40개 완충 봉인, 비식별 송장번호 대조, 정위치 바코드·송장 부착 및 출고대 적재',
    requiredHours: 2,
    requiredSkills: ['포장', '라벨·송장부착'],
    minSkillLevel: 2,
    dataType: 'internal_pii',
    securityGrade: '조건부',
    estimatedPay: 38000,
    defaultDeadlineHour: 18,
    onsiteSafetyNotice: '근무 장소(시·군) · 송장 내 개인정보 최소 노출(마스킹/열람 권한 제한) 확인 필요',
    defaultChecklist: [
      '송장번호·품목 일치 및 바코드 인식 위치 부착 확인',
      '수취인 연락처·주소 등 개인정보 마스킹/보관 규칙 준수',
      '출고 40박스 적재 및 자체 검수 완료',
    ],
  },
  {
    id: 'prod-inspect-visual',
    title: '제품 외관 검수 및 불량 분류 (150개)',
    category: '포장',
    taskType: '제품 검수',
    workMode: '현장 방문',
    shortDesc: '출고 전 제조 부품·생활용품 150개의 스크래치, 오염, 라벨 누락, 수량을 기준표대로 검수합니다.',
    scopeTemplate:
      '완제품 150개 육안 전수 검수(스크래치·찍힘·오염), 구성품 수량 확인, 양품/불량/보류 분리 및 기록표 작성',
    requiredHours: 3,
    requiredSkills: ['육안검수', '불량분류', '치수·수량확인'],
    minSkillLevel: 2,
    dataType: 'public',
    securityGrade: '허용',
    estimatedPay: 59000,
    defaultDeadlineHour: 18,
    onsiteSafetyNotice: '근무 장소(시·군) · 검수 기준표 · 안전수칙 확인 필요',
    defaultChecklist: [
      '검수 기준표 100% 확인',
      '외관 스크래치·파손·이물질 점검',
      '불량 분류 기록 제출 (양품·불량·보류)',
      '이상 발견 시 기업 담당자 즉시 보고',
    ],
  },
  {
    id: 'prod-inspect-inbound',
    title: '입고 수량·구성품 확인 (1인시)',
    category: '포장',
    taskType: '제품 검수',
    workMode: '현장 방문',
    shortDesc: '신규 입고된 박스·부속품 60세트의 수량 일치와 구성품 누락 여부를 1시간 내 점검합니다.',
    scopeTemplate: '입고 부속품 60세트 수량 대조 및 구성품 누락 점검, 이상 건 체크 기록표 제출',
    requiredHours: 1,
    requiredSkills: ['육안검수', '치수·수량확인'],
    minSkillLevel: 1,
    dataType: 'public',
    securityGrade: '허용',
    estimatedPay: 19500,
    defaultDeadlineHour: 17,
    onsiteSafetyNotice: '근무 장소(시·군) · 검수 기준표 확인 필요 (1인시 단독 현장 방문)',
    defaultChecklist: [
      '입고 수량 및 구성품 목록 100% 대조',
      '누락·파손 이상 건 체크 기록 제출',
    ],
  },
  {
    id: 'prod-pack-inspect-bundle',
    title: '포장 후 최종 검수까지 (6인시 묶음)',
    category: '포장',
    taskType: '포장',
    workMode: '현장 방문',
    isPackInspectBundle: true,
    shortDesc: '제품 포장(4인시)과 별도 인력의 최종 교차 검수(2인시)를 한 흐름으로 연결하는 묶음 상품입니다.',
    scopeTemplate:
      '김해 현장 작업장 출고 제품 120개 완충 포장·라벨 부착(4인시) 후, 다른 인력이 검수 기준표 기반 최종 교차 검수·불량 분리 기록(2인시) 수행',
    requiredHours: 6,
    requiredSkills: ['포장', '라벨·송장부착', '육안검수', '불량분류'],
    minSkillLevel: 2,
    dataType: 'public',
    securityGrade: '허용',
    estimatedPay: 114000,
    defaultDeadlineHour: 18,
    featuredOnDashboard: true,
    onsiteSafetyNotice: '현장 방문 필요 · 포장 담당과 별도 인력 교차 검수 구조 · 안전수칙 확인 필요',
    defaultChecklist: [
      '포장 규격·완충재 기준 준수 확인 (120개)',
      '라벨·송장 정확도 및 박스 봉인 확인',
      '검수 기준표 100% 확인 (별도 검수자 교차 점검)',
      '불량 분류 기록 제출 (양품·불량·보류 집계)',
      '작업 종료 후 증빙 제출 및 작업장 정리',
    ],
  },
];

// §6 정확히 12명의 인재 (인재 A ~ 인재 L)
export const TALENTS: Talent[] = [
  {
    id: 't-a',
    alias: '인재 A',
    region: '김해',
    workModes: ['원격'],
    visitRegions: [],
    skills: ['엑셀', '데이터정리', '회계보조', '이미지편집'],
    skillDetails: [
      {
        skill: '자료 정리',
        level: 4,
        completedCount: 25,
        avgRating: 4.8,
        onTimeRate: 98,
        work24Hours: 24,
        nextLevelRemaining: '검수·통합 리드 이력 4건 더 수행 시 Lv.5 마스터 승급',
      },
      {
        skill: '데이터 입력',
        level: 3,
        completedCount: 12,
        avgRating: 4.6,
        onTimeRate: 97,
        work24Hours: 24,
        nextLevelRemaining: '데이터 입력 13건 더 수행 시 Lv.4 전문 승급',
      },
      {
        skill: '엑셀',
        level: 4,
        completedCount: 26,
        avgRating: 4.8,
        onTimeRate: 98,
        work24Hours: 24,
      },
      {
        skill: '홍보 이미지',
        level: 1,
        completedCount: 2,
        avgRating: 3.2,
        onTimeRate: 95,
        work24Hours: 0,
        nextLevelRemaining: '홍보 이미지 1건 더 수행 + 검수 통과 시 Lv.2 기초 승급',
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      [8, 9, 10, 11, 19, 20],
      [8, 9, 10, 11, 19, 20],
      []
    ),
    dateExceptions: {
      [addDaysISO(BASE_TODAY_DATE, 1)]: [8, 9, 10, 11, 12, 19],
      [addDaysISO(BASE_TODAY_DATE, 2)]: [8, 9, 10, 11, 12, 19],
    },
    hourlyRate: 18000,
    completedCount: 27,
    onTimeRate: 98,
    rehireRate: 92,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '소기업 사무·엑셀 데이터 정리 과정 (가상)',
    work24Hours: 24,
    work24CompletedDate: '2026-09-18',
    roleSpecialty: '자료 수집',
    recentHoursWithDemoCompany: 12,
    recentContractsWithDemoCompany: 2,
  },
  {
    id: 't-b',
    alias: '인재 B',
    region: '창원',
    workModes: ['원격'],
    visitRegions: [],
    skills: ['엑셀', '데이터정리', '문서검수'],
    skillDetails: [
      {
        skill: '자료 정리',
        level: 3,
        completedCount: 14,
        avgRating: 4.3,
        onTimeRate: 95,
        work24Hours: 20,
        nextLevelRemaining: '11건 더 수행 및 평점 4.6 달성 시 Lv.4 전문 승급',
      },
      {
        skill: '데이터 입력',
        level: 3,
        completedCount: 10,
        avgRating: 4.5,
        onTimeRate: 95,
        work24Hours: 20,
      },
      {
        skill: '엑셀',
        level: 3,
        completedCount: 16,
        avgRating: 4.4,
        onTimeRate: 95,
        work24Hours: 20,
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      [12, 13, 14, 18, 19],
      [12, 13, 14, 18, 19],
      []
    ),
    dateExceptions: {
      [addDaysISO(BASE_TODAY_DATE, 1)]: [13, 14, 15, 16, 19, 20],
      [addDaysISO(BASE_TODAY_DATE, 2)]: [13, 14, 15, 16, 19, 20],
    },
    hourlyRate: 18500,
    completedCount: 19,
    onTimeRate: 95,
    rehireRate: 84,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '비즈니스 문서 작성 및 데이터 검증 과정 (가상)',
    work24Hours: 20,
    work24CompletedDate: '2026-10-04',
    roleSpecialty: '자료 편집',
    recentHoursWithDemoCompany: 6,
    recentContractsWithDemoCompany: 1,
  },
  {
    id: 't-c',
    alias: '인재 C',
    region: '김해',
    workModes: ['원격'],
    visitRegions: [],
    skills: ['문서검수', '데이터정리', '엑셀', '카피정리'],
    skillDetails: [
      {
        skill: '자료 정리',
        level: 5,
        completedCount: 42,
        avgRating: 4.9,
        onTimeRate: 99,
        work24Hours: 32,
        nextLevelRemaining: '최상위 단계(Lv.5 마스터) · 검수·통합 리드 가능',
      },
      {
        skill: '문서검수',
        level: 5,
        completedCount: 31,
        avgRating: 4.9,
        onTimeRate: 99,
        work24Hours: 32,
      },
      {
        skill: '엑셀',
        level: 4,
        completedCount: 28,
        avgRating: 4.8,
        onTimeRate: 99,
        work24Hours: 32,
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      [15, 16, 18, 19],
      [15, 16, 18, 19],
      []
    ),
    dateExceptions: {},
    hourlyRate: 20000,
    completedCount: 31,
    onTimeRate: 99,
    rehireRate: 96,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '사무행정 실무 및 품질 검수 과정 (가상)',
    work24Hours: 32,
    work24CompletedDate: '2026-08-29',
    roleSpecialty: '검수·통합',
    recentHoursWithDemoCompany: 8,
    recentContractsWithDemoCompany: 2,
  },
  {
    id: 't-d',
    alias: '인재 D',
    region: '창원',
    workModes: ['원격', '현장 방문'],
    visitRegions: ['창원', '김해'],
    skills: [
      '엑셀',
      '데이터정리',
      '문서검수',
      '쇼핑몰등록',
      '포장',
      '라벨·송장부착',
      '육안검수',
    ],
    // ③ 포장·검수 모두 중간: 포장 Lv.2 (5건 4.2점), 제품 검수 Lv.2 (4건 4.3점)
    skillDetails: [
      {
        skill: '상품 등록',
        level: 3,
        completedCount: 11,
        avgRating: 4.6,
        onTimeRate: 94,
        work24Hours: 28,
      },
      {
        skill: '자료 정리',
        level: 2,
        completedCount: 9,
        avgRating: 4.1,
        onTimeRate: 94,
        work24Hours: 28,
        promotionReady: true,
        nextLevelRemaining: '수행 1건 더 완료 시 Lv.3 숙련으로 자동 승급',
      },
      {
        skill: '포장',
        level: 2,
        completedCount: 5,
        avgRating: 4.2,
        onTimeRate: 94,
        work24Hours: 16,
        nextLevelRemaining: '5건 더 완료 시 Lv.3 숙련 승급',
      },
      {
        skill: '제품 검수',
        level: 2,
        completedCount: 4,
        avgRating: 4.3,
        onTimeRate: 95,
        work24Hours: 16,
        nextLevelRemaining: '6건 더 완료 시 Lv.3 숙련 승급',
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      rangeHours(12, 16),
      rangeHours(12, 16),
      rangeHours(12, 15)
    ),
    dateExceptions: {},
    hourlyRate: 18500,
    completedCount: 20,
    onTimeRate: 94,
    rehireRate: 80,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '온라인 유통·물류 포장 및 검수 실무 과정 (가상)',
    work24Hours: 28,
    work24CompletedDate: '2026-09-25',
    roleSpecialty: '포장 보조',
    recentHoursWithDemoCompany: 4,
    recentContractsWithDemoCompany: 1,
  },
  {
    id: 't-e',
    alias: '인재 E',
    region: '김해',
    workModes: ['원격'],
    visitRegions: [],
    skills: ['엑셀', '데이터정리', '문서검수'],
    skillDetails: [
      {
        skill: '자료 정리',
        level: 1,
        completedCount: 0,
        avgRating: null,
        onTimeRate: 0,
        work24Hours: 24,
        nextLevelRemaining: '수행 3건 완료 시 Lv.2 기초로 자동 승급',
      },
      {
        skill: '엑셀',
        level: 1,
        completedCount: 0,
        avgRating: null,
        onTimeRate: 0,
        work24Hours: 24,
        nextLevelRemaining: '수행 3건 완료 시 Lv.2 기초로 자동 승급',
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      rangeHours(14, 18),
      rangeHours(14, 18),
      []
    ),
    dateExceptions: {},
    hourlyRate: 19500,
    completedCount: 0,
    onTimeRate: 0,
    rehireRate: 0,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '소기업 사무·엑셀 데이터 정리 과정 (가상)',
    work24Hours: 24,
    work24CompletedDate: '2026-11-12',
    roleSpecialty: '검수·통합',
    recentHoursWithDemoCompany: 0,
    recentContractsWithDemoCompany: 0,
    isNewNoReviews: true,
  },
  {
    id: 't-f',
    alias: '인재 F',
    region: '창원',
    workModes: ['원격'],
    visitRegions: [],
    skills: ['이미지편집', '카드뉴스', '카피정리'],
    skillDetails: [
      {
        skill: '홍보 이미지',
        level: 4,
        completedCount: 27,
        avgRating: 4.8,
        onTimeRate: 97,
        work24Hours: 30,
        nextLevelRemaining: '검수·통합 리드 이력 5건 추가 시 Lv.5 마스터 승급',
      },
      {
        skill: '이미지편집',
        level: 4,
        completedCount: 27,
        avgRating: 4.8,
        onTimeRate: 97,
        work24Hours: 30,
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      rangeHours(9, 13),
      rangeHours(9, 13),
      []
    ),
    dateExceptions: {},
    hourlyRate: 21000,
    completedCount: 27,
    onTimeRate: 97,
    rehireRate: 91,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '디지털 홍보 콘텐츠 편집 실무 과정 (가상)',
    work24Hours: 30,
    work24CompletedDate: '2026-09-10',
    roleSpecialty: '콘텐츠 제작',
    recentHoursWithDemoCompany: 0,
    recentContractsWithDemoCompany: 0,
  },
  {
    id: 't-g',
    alias: '인재 G',
    region: '김해',
    workModes: ['원격'],
    visitRegions: [],
    skills: ['이미지편집', '쇼핑몰등록', '카드뉴스', '엑셀', '데이터정리'],
    skillDetails: [
      {
        skill: '상품 등록',
        level: 2,
        completedCount: 4,
        avgRating: 4.4,
        onTimeRate: 92,
        work24Hours: 26,
        nextLevelRemaining: '6건 더 완료 시 Lv.3 숙련으로 자동 승급',
      },
      {
        skill: '자료 정리',
        level: 3,
        completedCount: 11,
        avgRating: 4.5,
        onTimeRate: 94,
        work24Hours: 26,
      },
      {
        skill: '홍보 이미지',
        level: 2,
        completedCount: 4,
        avgRating: 4.2,
        onTimeRate: 92,
        work24Hours: 26,
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      [0, 1, 2, 3, 4, 5, 13, 14, 15, 16, 22, 23],
      [13, 14, 15, 16, 22, 23],
      [0, 1, 2, 3, 4, 5]
    ),
    dateExceptions: {},
    hourlyRate: 17000,
    completedCount: 15,
    onTimeRate: 93,
    rehireRate: 78,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '이커머스 상세페이지·야간 데이터 운영 과정 (가상)',
    work24Hours: 26,
    work24CompletedDate: '2026-10-19',
    roleSpecialty: '상품 등록',
    recentHoursWithDemoCompany: 0,
    recentContractsWithDemoCompany: 0,
  },
  {
    id: 't-h',
    alias: '인재 H',
    region: '김해',
    workModes: ['원격', '현장 방문'],
    visitRegions: ['김해', '창원'],
    skills: ['포장', '완충포장', '라벨·송장부착', '육안검수', '쇼핑몰등록', '엑셀'],
    // ② 포장 우수·검수 적음: 포장 Lv.3 (15건 4.7점), 제품 검수 Lv.1 (1건 4.4점)
    skillDetails: [
      {
        skill: '포장',
        level: 3,
        completedCount: 15,
        avgRating: 4.7,
        onTimeRate: 97,
        work24Hours: 24,
        nextLevelRemaining: '10건 더 수행 시 Lv.4 전문 승급',
      },
      {
        skill: '제품 검수',
        level: 1,
        completedCount: 1,
        avgRating: 4.4,
        onTimeRate: 96,
        work24Hours: 16,
        nextLevelRemaining: '2건 더 수행 시 Lv.2 기초 승급',
      },
      {
        skill: '상품 등록',
        level: 2,
        completedCount: 5,
        avgRating: 4.3,
        onTimeRate: 95,
        work24Hours: 22,
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      [7, 8, 9, 10, 11, 18, 19],
      [7, 8, 9, 10, 11, 18, 19],
      [7, 8, 9, 10, 11, 18, 19]
    ),
    dateExceptions: {
      [addDaysISO(BASE_TODAY_DATE, 1)]: [7, 8, 9, 10, 11, 12, 18, 19],
      [addDaysISO(BASE_TODAY_DATE, 2)]: [7, 8, 9, 10, 11, 12, 18, 19],
    },
    hourlyRate: 18500,
    completedCount: 21,
    onTimeRate: 97,
    rehireRate: 90,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '스마트 물류 완충 포장 및 출고 실무 과정 (가상)',
    work24Hours: 24,
    work24CompletedDate: '2026-09-20',
    roleSpecialty: '포장',
    recentHoursWithDemoCompany: 6,
    recentContractsWithDemoCompany: 2,
  },
  {
    id: 't-i',
    alias: '인재 I',
    region: '김해',
    workModes: ['현장 방문', '원격'],
    visitRegions: ['김해', '창원'],
    skills: ['육안검수', '불량분류', '치수·수량확인', '포장', '문서검수'],
    // ① 검수 우수·포장 적음: 제품 검수 Lv.4 (26건 4.8점), 포장 Lv.1 (1건 4.3점)
    skillDetails: [
      {
        skill: '제품 검수',
        level: 4,
        completedCount: 26,
        avgRating: 4.8,
        onTimeRate: 99,
        work24Hours: 32,
        nextLevelRemaining: '검수 리드 이력 6건 추가 시 Lv.5 마스터 승급',
      },
      {
        skill: '포장',
        level: 1,
        completedCount: 1,
        avgRating: 4.3,
        onTimeRate: 96,
        work24Hours: 18,
        nextLevelRemaining: '2건 더 수행 시 Lv.2 기초 승급',
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      [0, 1, 2, 13, 14, 15, 16, 22, 23],
      [13, 14, 15, 16, 22, 23],
      [0, 1, 2, 13, 14, 15, 16]
    ),
    dateExceptions: {
      [addDaysISO(BASE_TODAY_DATE, 1)]: [0, 1, 2, 13, 14, 15, 16, 22, 23],
    },
    hourlyRate: 20000,
    completedCount: 27,
    onTimeRate: 99,
    rehireRate: 94,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '중소 제조 완제품 품질 검수 및 불량 판정 과정 (가상)',
    work24Hours: 32,
    work24CompletedDate: '2026-08-22',
    roleSpecialty: '제품 검수',
    recentHoursWithDemoCompany: 4,
    recentContractsWithDemoCompany: 1,
  },
  {
    id: 't-j',
    alias: '인재 J',
    region: '김해',
    workModes: ['원격'],
    visitRegions: [],
    skills: ['엑셀', '회계보조', '데이터정리'],
    skillDetails: [
      {
        skill: '데이터 입력',
        level: 1,
        completedCount: 0,
        avgRating: null,
        onTimeRate: 0,
        work24Hours: 0,
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      rangeHours(10, 13),
      rangeHours(10, 13),
      []
    ),
    dateExceptions: {},
    hourlyRate: 19000,
    completedCount: 0,
    onTimeRate: 0,
    rehireRate: 0,
    verifiedIdentity: true,
    work24Certified: false,
    roleSpecialty: '자료 수집',
    recentHoursWithDemoCompany: 0,
    recentContractsWithDemoCompany: 0,
    isNewNoReviews: true,
  },
  {
    id: 't-k',
    alias: '인재 K',
    region: '창원',
    workModes: ['원격', '현장 방문'],
    visitRegions: ['창원', '김해'],
    skills: ['엑셀', '데이터정리', '문서검수', '육안검수', '불량분류', '치수·수량확인'],
    skillDetails: [
      {
        skill: '자료 정리',
        level: 3,
        completedCount: 18,
        avgRating: 4.4,
        onTimeRate: 95,
        work24Hours: 24,
      },
      {
        skill: '데이터 입력',
        level: 3,
        completedCount: 12,
        avgRating: 4.5,
        onTimeRate: 96,
        work24Hours: 24,
      },
      {
        skill: '제품 검수',
        level: 3,
        completedCount: 11,
        avgRating: 4.5,
        onTimeRate: 96,
        work24Hours: 20,
        nextLevelRemaining: '14건 더 완료 시 Lv.4 전문 승급',
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      [0, 1, 2, 3, 4, 18, 19, 20, 22, 23],
      [18, 19, 20, 22, 23],
      [0, 1, 2, 3, 4, 14, 15, 16, 17]
    ),
    dateExceptions: {
      [addDaysISO(BASE_TODAY_DATE, 1)]: [0, 1, 2, 3, 4, 14, 15, 16, 17, 22, 23],
    },
    hourlyRate: 18000,
    completedCount: 22,
    onTimeRate: 96,
    rehireRate: 85,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '제조 품질 검수 및 사무 표준화 과정 (가상)',
    work24Hours: 24,
    work24CompletedDate: '2026-09-14',
    roleSpecialty: '제품 검수',
    recentHoursWithDemoCompany: 0,
    recentContractsWithDemoCompany: 0,
  },
  {
    id: 't-l',
    alias: '인재 L',
    region: '김해',
    workModes: ['현장 방문'],
    visitRegions: ['김해'],
    skills: ['포장', '완충포장', '라벨·송장부착', '육안검수'],
    // ④ 포장·검수 모두 신규: 포장 Lv.1 (0건), 제품 검수 Lv.1 (0건), 고용24 인증 완료
    skillDetails: [
      {
        skill: '포장',
        level: 1,
        completedCount: 0,
        avgRating: null,
        onTimeRate: 0,
        work24Hours: 16,
        nextLevelRemaining: '수행 3건 완료 시 Lv.2 기초로 자동 승급',
      },
      {
        skill: '제품 검수',
        level: 1,
        completedCount: 0,
        avgRating: null,
        onTimeRate: 0,
        work24Hours: 16,
        nextLevelRemaining: '수행 3건 완료 시 Lv.2 기초로 자동 승급',
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      rangeHours(12, 14),
      rangeHours(12, 14),
      rangeHours(12, 14)
    ),
    dateExceptions: {
      [addDaysISO(BASE_TODAY_DATE, 1)]: rangeHours(12, 14),
    },
    hourlyRate: 17500,
    completedCount: 0,
    onTimeRate: 0,
    rehireRate: 0,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '기초 물류 포장 및 품질 검수 입문 과정 (가상)',
    work24Hours: 16,
    work24CompletedDate: '2026-11-15',
    roleSpecialty: '포장 보조',
    recentHoursWithDemoCompany: 0,
    recentContractsWithDemoCompany: 0,
    isNewNoReviews: true,
  },
];

export const COMPANIES: CompanyProfile[] = [
  {
    id: 'comp-gimhae-mfg',
    name: '김해 정밀부품 제조 소기업 (가상)',
    region: '경남 김해시 주촌면',
    industry: '제조',
    employeeCount: 4,
    mainPainPoint: '생산·납품 대응 중 카탈로그·규격표 정리 및 소량 출고 제품 포장·검수 공백 발생',
  },
  {
    id: 'comp-changwon-ec',
    name: '창원 생활용품 온라인 판매사 (가상)',
    region: '경남 창원시 성산구',
    industry: '온라인 판매',
    employeeCount: 3,
    mainPainPoint: '신규 상품 대량 등록과 주간 택배 출고일 소량 포장·불량 선별 인력 부족',
  },
  {
    id: 'comp-gyeongnam-event',
    name: '경남 지역 전시·행사 운영사 (가상)',
    region: '경남 창원시 의창구',
    industry: '행사 운영',
    employeeCount: 2,
    mainPainPoint: '행사 직전 홍보물 교정 및 배포 키트 소량 포장·수량 검수 단기 집중',
  },
];

export const DEFAULT_DEMO_TASK: TaskRequest = {
  productId: 'prod-100-catalog',
  title: '공개 제품 자료 정리 100건',
  category: '사무',
  taskType: '자료 정리',
  workMode: '원격',
  scope:
    '공개된 제조 제품 규격표 및 웹 카탈로그 100건 데이터 수집, 열 표준화(품번·규격·단가), 중복 제거 및 최종 검수',
  requiredHours: 8,
  deadlineDate: BASE_TODAY_DATE,
  deadlineHour: 18,
  workStartHour: 9,
  workEndHour: 18,
  includeWeekends: true,
  budgetCap: 180000,
  requiredSkills: ['엑셀', '데이터정리', '문서검수'],
  minSkillLevel: 2,
  checklist: [
    { id: 'chk-1', label: '제품 100건 품번·규격·단가 누락 0건 확인', checked: false },
    { id: 'chk-2', label: '단위 표기(mm/kg) 및 숫자 서식 통일 완료', checked: false },
    { id: 'chk-3', label: '중복 품목 제거 및 통합 시트 1부 납품', checked: false },
  ],
  dataType: 'public',
  pricingPlan: 'per_case',
  conditionalChecks: {
    legalBasis: true,
    deidentify: true,
    accessControl: true,
  },
};

export const PACK_INSPECT_DEMO_TASK: TaskRequest = {
  productId: 'prod-pack-inspect-bundle',
  title: '포장 후 최종 검수까지 (6인시 · 김해 현장)',
  category: '포장',
  taskType: '포장',
  workMode: '현장 방문',
  isPackInspectBundle: true,
  scope:
    '김해시 주촌면 작업장에서 출고 예정 제품 120개 완충·박스 포장 및 라벨 부착(4인시) 후, 포장 담당과 다른 인력이 검수 기준표에 따라 최종 교차 검수(2인시) 수행',
  requiredHours: 6,
  deadlineDate: addDaysISO(BASE_TODAY_DATE, 1),
  deadlineHour: 18,
  workStartHour: 9,
  workEndHour: 18,
  includeWeekends: true,
  budgetCap: 130000,
  requiredSkills: ['포장', '라벨·송장부착', '육안검수', '불량분류'],
  minSkillLevel: 2,
  checklist: [
    { id: 'chk-pack-1', label: '포장 규격 및 완충재 기준 준수 확인 (120개)', checked: false },
    { id: 'chk-pack-2', label: '라벨·송장 부착 위치 및 바코드 일치 확인', checked: false },
    { id: 'chk-pack-3', label: '검수 기준표 100% 확인 (포장 담당 외 별도 인력 교차 검수)', checked: false },
    { id: 'chk-pack-4', label: '불량 분류 기록 제출 (양품·불량·보류 집계)', checked: false },
    { id: 'chk-pack-5', label: '작업 종료 후 증빙 제출 및 현장 정리', checked: false },
  ],
  dataType: 'public',
  pricingPlan: 'per_case',
  conditionalChecks: {
    legalBasis: true,
    deidentify: true,
    accessControl: true,
  },
  workRegion: '김해',
  onsiteLocationDetail: '김해시 주촌면 일반 작업장 (상세 주소는 계약 확정 후 공개)',
  workEnvironment: '실내 포장실 · 작업대/조명 구비 (상온)',
  safetyGearProvided: true,
  productHandling: '파손 주의',
  packagingQuantity: 120,
  packagingGuideFileName: '출고포장_규격가이드_v2.pdf',
  packingMaterialOwner: '기업 제공',
  inspectionQuantity: 120,
  inspectionCriteriaText: '외관 스크래치·모서리 찍힘·라벨 누락·수량 일치 여부 확인',
  defectRuleText: '스크래치 3mm 이상 또는 라벨 바코드 훼손 시 불량 분리',
  defectRecordMethod: '사진 첨부',
  isUnreleasedPrototypePhysical: false,
};

export const NIGHT_24H_DEMO_TASK: TaskRequest = {
  ...DEFAULT_DEMO_TASK,
  title: '야간·새벽 공개 제품 자료 정리 (6인시 · 22:00–06:00)',
  scope:
    '익일 오전 출고·상담 전까지 완료가 필요한 공개 규격표·데이터 정리 6인시 분량 (22:00–06:00 야간·새벽 구간 집중 배정)',
  requiredHours: 6,
  deadlineDate: addDaysISO(BASE_TODAY_DATE, 1),
  deadlineHour: 6,
  workStartHour: 22,
  workEndHour: 6,
  includeWeekends: true,
  budgetCap: 130000,
};

export const SMALL_1H_DEMO_TASK: TaskRequest = {
  productId: 'prod-small-10-items',
  title: '상품 정보 10건 정리 (1인시 소규모)',
  category: '온라인 판매',
  taskType: '상품 등록',
  workMode: '원격',
  scope: '신규 입고 상품 10건의 품목명, 옵션, 판매가 정리 및 자체 검수',
  requiredHours: 1,
  deadlineDate: BASE_TODAY_DATE,
  deadlineHour: 17,
  workStartHour: 9,
  workEndHour: 18,
  includeWeekends: true,
  budgetCap: 30000,
  requiredSkills: ['쇼핑몰등록', '엑셀'],
  minSkillLevel: 1,
  checklist: [
    { id: 'chk-1h-1', label: '상품 10건 옵션·판매가 누락 확인', checked: false },
    { id: 'chk-1h-2', label: '표준 업로드 시트 1부 납품', checked: false },
  ],
  dataType: 'public',
  pricingPlan: 'per_case',
  conditionalChecks: {
    legalBasis: true,
    deidentify: true,
    accessControl: true,
  },
};

export const MULTI_DAY_DEMO_TASK: TaskRequest = {
  ...DEFAULT_DEMO_TASK,
  title: '공개 제품 자료 정리 100건 (모레 마감 · 2일 배분)',
  deadlineDate: addDaysISO(BASE_TODAY_DATE, 2),
  deadlineHour: 18,
};

export const IMPOSSIBLE_DEADLINE_TASK: TaskRequest = {
  ...DEFAULT_DEMO_TASK,
  title: '긴급 제품 자료 정리 100건 (당일 오후 1시 마감 테스트)',
  deadlineDate: BASE_TODAY_DATE,
  deadlineHour: 13,
  scope: '당일 오전 발주 후 오후 1시(13:00)까지 8인시 분량 전체 완료 요청 (시간 부족 시나리오)',
};

export const INITIAL_SUBMISSIONS: InterimSubmission[] = [
  {
    id: 'sub-1',
    talentAlias: '인재 A',
    role: '자료 수집',
    submittedAt: '11:50',
    summary: '공개 카탈로그 100건 1차 크롤링·추출 원본 CSV (100/100행)',
    status: '제출 완료',
  },
  {
    id: 'sub-2',
    talentAlias: '인재 B',
    role: '자료 편집',
    submittedAt: '14:45',
    summary: '품번·규격 단위(mm/kg) 정규화 및 중복 4건 정리본 업로드',
    status: '검수 중',
  },
  {
    id: 'sub-3',
    talentAlias: '인재 C',
    role: '검수·통합',
    submittedAt: '16:50 (예정)',
    summary: '단가 서식 교정 및 최종 통합본 납품 대기',
    status: '검수 중',
  },
];

export const INITIAL_REVISIONS: RevisionEntry[] = [
  {
    id: 'rev-1',
    timestamp: '12:15',
    targetAlias: '인재 B',
    note: '규격란 인치(inch) 혼용 표기 6건을 mm 단위로 일괄 환산 요청',
    status: '조치 완료',
  },
];

export const INITIAL_OFFERED_TASKS: OfferedTaskItem[] = [
  {
    id: 'offer-1',
    companyRegion: '김해시 주촌면 · 제조 소기업',
    title: '공개 제품 자료 정리 100건',
    taskType: '자료 정리',
    workMode: '원격',
    role: '자료 수집 구간 (3시간)',
    timeWindow: `${formatShortDateKR(BASE_TODAY_DATE)} 09:00–12:00`,
    hours: 3,
    pay: 54000,
    requiredSkill: '자료 정리',
    minLevel: 2,
    dataGrade: '허용',
    status: '대기',
  },
  {
    id: 'offer-2',
    companyRegion: '김해시 주촌면 · 제조 소기업 (현장)',
    title: '소량 제품 포장 (100개)',
    taskType: '포장',
    workMode: '현장 방문',
    workRegion: '경남 김해시 주촌면 (계약 확정 후 상세 주소 공개)',
    role: '포장 작업 (3시간)',
    timeWindow: `${formatShortDateKR(addDaysISO(BASE_TODAY_DATE, 1))} 09:00–12:00`,
    hours: 3,
    pay: 55500,
    requiredSkill: '포장',
    minLevel: 1,
    dataGrade: '허용',
    status: '대기',
  },
];
