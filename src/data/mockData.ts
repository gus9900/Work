import {
  CompanyProfile,
  InterimSubmission,
  OfferedTaskItem,
  RevisionEntry,
  SkillLevelMeta,
  SkillLevelNum,
  Talent,
  TaskProduct,
  TaskRequest,
  TaskWorkType,
} from '../types/iljogak';

export const BASE_TODAY_DATE = '2026-11-28';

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
  const day = dt.getUTCDay(); // 0=Sun..6=Sat (2026-11-28 is Sat=6)
  const delta = day <= 5 ? 5 - day : 6; // next Friday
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
];

export const TASK_WORK_TYPES: TaskWorkType[] = [
  '자료 정리',
  '데이터 입력',
  '홍보 이미지',
  '상품 등록',
];

export const TASK_PRODUCTS: TaskProduct[] = [
  {
    id: 'prod-100-catalog',
    title: '공개 제품 자료 정리 100건',
    category: '사무',
    taskType: '자료 정리',
    shortDesc: '공개 카탈로그·규격표 100건의 품목명, 규격, 단가를 표준 엑셀 양식으로 취합·검수합니다.',
    scopeTemplate: '공개된 제조 제품 규격표 및 웹 카탈로그 100건 데이터 수집, 열 표준화(품번·규격·단가), 중복 제거 및 최종 검수',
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
    id: 'prod-promo-img',
    title: '기본 홍보 이미지 제작',
    category: '홍보',
    taskType: '홍보 이미지',
    shortDesc: '신제품 안내용 상세 배너·카드뉴스 5컷을 가이드 템플릿에 맞춰 제작·정리합니다.',
    scopeTemplate: '기업 제공 제품 사진 기반 홍보 카드뉴스 5매 및 웹 배너 2종 레이아웃 편집, 핵심 문구 배치',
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
    shortDesc: '온라인 스토어 신규 상품 30종의 옵션·상세 문구·가격 정보를 양식에 맞춰 등록 준비합니다.',
    scopeTemplate: '상품 30종 옵션표 정리, 검색 키워드 5개씩 매핑, 대표 이미지 리사이징 및 등록 시트 완성',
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
    id: 'prod-invoice-check',
    title: '거래처 발주서·납품 내역 대조',
    category: '사무',
    taskType: '데이터 입력',
    shortDesc: '월간 발주 수량과 납품 내역서 불일치 건을 추출해 정산 전 확인표를 작성합니다.',
    scopeTemplate: '비식별 처리된 발주·납품 내역 120행 대조, 수량 차이 항목 표기 및 요약 리포트 1부 작성',
    requiredHours: 6,
    requiredSkills: ['엑셀', '회계보조', '문서검수'],
    minSkillLevel: 2,
    dataType: 'internal_pii',
    securityGrade: '조건부',
    estimatedPay: 120000,
    defaultDeadlineHour: 18,
    defaultChecklist: [
      '불일치 건 100% 별도 탭 분리 표기',
      '개인 연락처·계좌번호 제거 상태 확인',
      '합계 수식 검증 완료',
    ],
  },
  {
    id: 'prod-quick-proof',
    title: '제품 안내문 1매 오탈자 교정 (1인시)',
    category: '홍보',
    taskType: '홍보 이미지',
    shortDesc: '전시회 배포용 제품 소개 리플릿 1매 문구의 맞춤법·단위 표기를 1시간 내 단독 교정합니다.',
    scopeTemplate: '국문 리플릿 1매 비문·오탈자 교정 및 규격 단위 통일 체크',
    requiredHours: 1,
    requiredSkills: ['카피정리', '문서검수'],
    minSkillLevel: 1,
    dataType: 'public',
    securityGrade: '허용',
    estimatedPay: 19500,
    defaultDeadlineHour: 17,
    defaultChecklist: [
      '맞춤법·외래어 표기 교정 완료',
      '수정 비교표 1부 전달',
    ],
  },
];

export const TALENTS: Talent[] = [
  {
    id: 't-a',
    alias: '인재 A',
    region: '김해',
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
      rangeHours(9, 12),
      rangeHours(9, 12),
      []
    ),
    dateExceptions: {
      [addDaysISO(BASE_TODAY_DATE, 1)]: rangeHours(9, 13), // 내일 4h
      [addDaysISO(BASE_TODAY_DATE, 2)]: rangeHours(9, 13), // 모레 4h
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
      rangeHours(12, 15),
      rangeHours(12, 15),
      []
    ),
    dateExceptions: {
      [addDaysISO(BASE_TODAY_DATE, 1)]: rangeHours(13, 17), // 내일 4h
      [addDaysISO(BASE_TODAY_DATE, 2)]: rangeHours(13, 17), // 모레 4h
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
      rangeHours(15, 17),
      rangeHours(15, 17),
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
    skills: ['엑셀', '데이터정리', '문서검수', '쇼핑몰등록'],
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
        skill: '엑셀',
        level: 2,
        completedCount: 9,
        avgRating: 4.2,
        onTimeRate: 94,
        work24Hours: 28,
        promotionReady: true,
        nextLevelRemaining: '수행 1건 더 완료 시 Lv.3 숙련으로 자동 승급',
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      rangeHours(12, 16),
      rangeHours(12, 16),
      []
    ),
    dateExceptions: {},
    hourlyRate: 19000,
    completedCount: 16,
    onTimeRate: 94,
    rehireRate: 80,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '온라인 유통·상품 데이터 관리 과정 (가상)',
    work24Hours: 28,
    work24CompletedDate: '2026-09-25',
    roleSpecialty: '자료 편집',
    recentHoursWithDemoCompany: 4,
    recentContractsWithDemoCompany: 1,
  },
  {
    id: 't-e',
    alias: '인재 E',
    region: '김해',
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
    skills: ['이미지편집', '쇼핑몰등록', '카드뉴스', '엑셀'],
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
        skill: '홍보 이미지',
        level: 2,
        completedCount: 4,
        avgRating: 4.2,
        onTimeRate: 92,
        work24Hours: 26,
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      rangeHours(13, 17),
      rangeHours(13, 17),
      []
    ),
    dateExceptions: {},
    hourlyRate: 20500,
    completedCount: 4,
    onTimeRate: 92,
    rehireRate: 75,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '이커머스 상세페이지·등록 실무 과정 (가상)',
    work24Hours: 26,
    work24CompletedDate: '2026-10-19',
    roleSpecialty: '상품 등록',
    recentHoursWithDemoCompany: 0,
    recentContractsWithDemoCompany: 0,
  },
  {
    id: 't-h',
    alias: '인재 H',
    region: '양산',
    skills: ['쇼핑몰등록', '엑셀', 'CS응대문안'],
    skillDetails: [
      {
        skill: '상품 등록',
        level: 1,
        completedCount: 0,
        avgRating: null,
        onTimeRate: 0,
        work24Hours: 22,
        nextLevelRemaining: '수행 3건 완료 시 Lv.2 기초로 자동 승급',
      },
      {
        skill: '엑셀',
        level: 1,
        completedCount: 0,
        avgRating: null,
        onTimeRate: 0,
        work24Hours: 22,
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      rangeHours(9, 12),
      rangeHours(9, 12),
      []
    ),
    dateExceptions: {},
    hourlyRate: 18500,
    completedCount: 0,
    onTimeRate: 0,
    rehireRate: 0,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '온라인 판매 운영 및 고객응대 과정 (가상)',
    work24Hours: 22,
    work24CompletedDate: '2026-11-18',
    roleSpecialty: '상품 등록',
    recentHoursWithDemoCompany: 0,
    recentContractsWithDemoCompany: 0,
    isNewNoReviews: true,
  },
  {
    id: 't-i',
    alias: '인재 I',
    region: '창원',
    skills: ['카피정리', '문서검수', 'CS응대문안'],
    skillDetails: [
      {
        skill: '홍보 이미지',
        level: 2,
        completedCount: 9,
        avgRating: 4.5,
        onTimeRate: 95,
        work24Hours: 18,
        promotionReady: true,
        nextLevelRemaining: '수행 1건 더 완료 시 Lv.3 숙련으로 자동 승급',
      },
      {
        skill: '문서검수',
        level: 2,
        completedCount: 9,
        avgRating: 4.5,
        onTimeRate: 95,
        work24Hours: 18,
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      rangeHours(15, 18),
      rangeHours(15, 18),
      []
    ),
    dateExceptions: {},
    hourlyRate: 19500,
    completedCount: 9,
    onTimeRate: 95,
    rehireRate: 88,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '홍보 문안 작성 및 교정 실무 과정 (가상)',
    work24Hours: 18,
    work24CompletedDate: '2026-09-30',
    roleSpecialty: '검수·통합',
    recentHoursWithDemoCompany: 0,
    recentContractsWithDemoCompany: 0,
  },
  {
    id: 't-j',
    alias: '인재 J',
    region: '김해',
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
    skills: ['엑셀', '데이터정리', '문서검수'],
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
        skill: '엑셀',
        level: 3,
        completedCount: 18,
        avgRating: 4.4,
        onTimeRate: 95,
        work24Hours: 24,
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      rangeHours(18, 21),
      rangeHours(18, 21),
      []
    ),
    dateExceptions: {},
    hourlyRate: 18000,
    completedCount: 18,
    onTimeRate: 95,
    rehireRate: 83,
    verifiedIdentity: true,
    work24Certified: true,
    work24CourseName: '소기업 사무·엑셀 데이터 정리 과정 (가상)',
    work24Hours: 24,
    work24CompletedDate: '2026-09-14',
    roleSpecialty: '자료 편집',
    recentHoursWithDemoCompany: 0,
    recentContractsWithDemoCompany: 0,
  },
  {
    id: 't-l',
    alias: '인재 L',
    region: '김해',
    skills: ['카드뉴스', '이미지편집'],
    skillDetails: [
      {
        skill: '홍보 이미지',
        level: 1,
        completedCount: 0,
        avgRating: null,
        onTimeRate: 0,
        work24Hours: 0,
      },
    ],
    availableHoursByDayOfWeek: buildWeekdaySchedule(
      rangeHours(9, 14),
      rangeHours(9, 14),
      []
    ),
    dateExceptions: {},
    hourlyRate: 17500,
    completedCount: 0,
    onTimeRate: 0,
    rehireRate: 0,
    verifiedIdentity: true,
    work24Certified: false,
    roleSpecialty: '콘텐츠 제작',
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
    mainPainPoint: '생산·납품 대응 중 카탈로그·규격표 정리 및 발주 대조 인력 공백 발생',
  },
  {
    id: 'comp-changwon-ec',
    name: '창원 생활용품 온라인 판매사 (가상)',
    region: '경남 창원시 성산구',
    industry: '온라인 판매',
    employeeCount: 3,
    mainPainPoint: '신규 상품 대량 등록 및 프로모션 배너·리뷰 정리 업무 적체',
  },
  {
    id: 'comp-gyeongnam-event',
    name: '경남 지역 전시·행사 운영사 (가상)',
    region: '경남 창원시 의창구',
    industry: '행사 운영',
    employeeCount: 2,
    mainPainPoint: '행사 직전 참가기업 자료 취합 및 홍보물 교정 단기 업무 집중',
  },
];

export const DEFAULT_DEMO_TASK: TaskRequest = {
  productId: 'prod-100-catalog',
  title: '공개 제품 자료 정리 100건',
  category: '사무',
  taskType: '자료 정리',
  scope: '공개된 제조 제품 규격표 및 웹 카탈로그 100건 데이터 수집, 열 표준화(품번·규격·단가), 중복 제거 및 최종 검수',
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

export const SMALL_1H_DEMO_TASK: TaskRequest = {
  productId: 'prod-small-10-items',
  title: '상품 정보 10건 정리 (1인시 소규모)',
  category: '온라인 판매',
  taskType: '상품 등록',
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
  deadlineDate: addDaysISO(BASE_TODAY_DATE, 2), // 모레 18시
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
    companyRegion: '창원시 성산구 · 온라인 판매사',
    title: '거래처 발주서·납품 내역 대조',
    role: '수량 대조 및 요약표 작성 (3시간)',
    timeWindow: `${formatShortDateKR(addDaysISO(BASE_TODAY_DATE, 1))} 09:00–12:00`,
    hours: 3,
    pay: 57000,
    requiredSkill: '데이터 입력',
    minLevel: 2,
    dataGrade: '조건부',
    status: '대기',
  },
];
