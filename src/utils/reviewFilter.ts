import { ReviewFilterResult, TalentReview, TaskWorkType } from '../types/iljogak';

// §5-6(8) & §5-6(9) 규칙 기반 리뷰 필터링 키워드 사전 (JSON 상수)
export const REVIEW_FILTER_DICTIONARY = {
  profanityOrAbuse: [
    '무능',
    '사기꾼',
    '바보',
    '멍청',
    '인성',
    '정신',
    '개판',
    '쓸모없',
    '미친',
    '돌아이',
    '쓰레기',
    '최악의 인간',
  ],
  liabilityDisputeKeywords: [
    '배상해라',
    '전액 배상',
    '손해배상',
    '손해 봤다',
    '변상해',
    '책임져라',
  ],
  phonePattern: /01[016789]-?\d{3,4}-?\d{4}/g,
  emailPattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
  residentIdPattern: /\d{6}-[1-4]\d{6}/g,
  prosKeywords: [
    { keyword: '정확함', triggers: ['정확', '오차 없', '깔끔', '꼼꼼'] },
    { keyword: '빠름', triggers: ['빠름', '빠르', '신속'] },
    { keyword: '납기 준수', triggers: ['납기', '일찍', '기한 내', '시간 엄수'] },
    { keyword: '소통 좋음', triggers: ['소통', '질문', '응답', '친절'] },
    { keyword: '수정 반영 빠름', triggers: ['수정 반영', '바로 반영', '피드백 수용'] },
    { keyword: '누락 없음', triggers: ['누락 없', '누락 0', '전부', '완벽'] },
    // 포장·제품 검수 전용 긍정 키워드 (§5-6(5))
    { keyword: '꼼꼼한 불량 검출', triggers: ['불량 검출', '스크래치', '잡아냈', '크랙', '선별'] },
    { keyword: '기록이 상세함', triggers: ['기록이 상세', '기록표', '체크 기록', '사진 증빙'] },
    { keyword: '포장 깔끔함', triggers: ['포장 깔끔', '테이핑', '정위치', '깔끔하게'] },
    { keyword: '파손 주의 철저', triggers: ['파손 주의', '완충', '취급 주의'] },
  ],
  consKeywords: [
    { keyword: '수정 늦음', triggers: ['수정 반영이 다소 늦', '수정 지연', '재수정'] },
    { keyword: '납기 촉박', triggers: ['10분 전', '빠듯', '촉박', '직전'] },
    { keyword: '요구사항 확인 필요', triggers: ['기준을 다시', '사전 안내', '가이드와 달라'] },
    // 포장·제품 검수 전용 단점·주의 키워드 (§5-6(5))
    { keyword: '작업 속도 느림', triggers: ['속도가 예정보다 느', '속도 느림', '다소 느려'] },
    { keyword: '대량 작업 후반 집중도 저하', triggers: ['후반 집중도', '집중도 저하'] },
    { keyword: '라벨 위치 오류', triggers: ['라벨 위치', '재부착', '송장 위치'] },
    { keyword: '이상 보고가 늦음', triggers: ['이상 보고가 늦', '보고 지연'] },
  ],
};

export interface FilterClassifyOptions {
  completedVerified?: boolean;
  repeatedSpam?: boolean;
}

export function classifyReview(
  rawText: string,
  options: FilterClassifyOptions = {}
): ReviewFilterResult {
  const { completedVerified = true, repeatedSpam = false } = options;
  const trimmed = rawText.trim();
  const matchedRules: string[] = [];

  if (!completedVerified) {
    matchedRules.push('미완료·미수행 작성자');
    return {
      status: 'under_review',
      statusLabel: '검토 중 (신뢰도 낮음 · 집계 제외)',
      processedText: trimmed,
      reason: '업무 완료 이력이 확인되지 않은 계정의 평가로 검토 중 상태(집계 제외)로 분류되었습니다.',
      matchedRules,
      countedInRating: false,
    };
  }

  if (repeatedSpam) {
    matchedRules.push('동일 작성자 반복 저평점(스팸)');
    return {
      status: 'under_review',
      statusLabel: '검토 중 (신뢰도 낮음 · 집계 제외)',
      processedText: trimmed,
      reason: '동일 작성자의 단시간 반복 저평점 패턴이 탐지되어 신뢰도 검토 대상으로 분리되었습니다.',
      matchedRules,
      countedInRating: false,
    };
  }

  const foundAbuse = REVIEW_FILTER_DICTIONARY.profanityOrAbuse.filter((w) =>
    trimmed.includes(w)
  );
  if (foundAbuse.length > 0) {
    matchedRules.push(`인신공격·비방 표현(${foundAbuse.join(', ')})`);
    return {
      status: 'held',
      statusLabel: '게시 보류 (집계 제외)',
      processedText: trimmed,
      reason: `업무 수행과 무관한 인신공격·비방 표현(${foundAbuse.join(', ')})이 감지되어 자동 게시는 보류하고 집계에서 제외했습니다. 작성자는 이의 제기가 가능합니다.`,
      matchedRules,
      countedInRating: false,
    };
  }

  const foundDispute = REVIEW_FILTER_DICTIONARY.liabilityDisputeKeywords.filter((w) =>
    trimmed.includes(w)
  );
  if (foundDispute.length > 0) {
    matchedRules.push(`파손·배상 책임 분쟁 표현(${foundDispute.join(', ')})`);
    return {
      status: 'held',
      statusLabel: '사실 확인 필요 (게시 보류 · 집계 제외)',
      processedText: trimmed,
      reason: `파손·배상 책임 주장(${foundDispute.join(', ')})이 포함되어 분쟁 사실 확인 전까지 게시를 보류하고 평점 집계에서 제외했습니다. 작성자·작업자 모두 이의 제기가 가능합니다.`,
      matchedRules,
      countedInRating: false,
    };
  }

  let masked = trimmed;
  let hasPii = false;
  if (REVIEW_FILTER_DICTIONARY.phonePattern.test(masked)) {
    masked = masked.replace(REVIEW_FILTER_DICTIONARY.phonePattern, '***-****-****');
    matchedRules.push('전화번호 마스킹');
    hasPii = true;
  }
  if (REVIEW_FILTER_DICTIONARY.emailPattern.test(masked)) {
    masked = masked.replace(REVIEW_FILTER_DICTIONARY.emailPattern, '***@***.***');
    matchedRules.push('이메일 마스킹');
    hasPii = true;
  }
  if (REVIEW_FILTER_DICTIONARY.residentIdPattern.test(masked)) {
    masked = masked.replace(REVIEW_FILTER_DICTIONARY.residentIdPattern, '******-*******');
    matchedRules.push('주민등록번호 마스킹');
    hasPii = true;
  }

  if (hasPii) {
    return {
      status: 'masked_published',
      statusLabel: '개인정보 마스킹 후 게시 (집계 반영)',
      processedText: masked,
      reason: '연락처·이메일 등 개인정보가 포함되어 해당 부분만 자동 마스킹 처리 후 정상 게시합니다.',
      matchedRules,
      countedInRating: true,
    };
  }

  matchedRules.push('정상 업무 사실 평가');
  return {
    status: 'published',
    statusLabel: '게시됨 (집계 반영)',
    processedText: trimmed,
    reason: '업무 수행·납기·포장/검수 기준에 근거한 정상 리뷰입니다. 평점이 낮더라도 숨기지 않고 그대로 게시합니다.',
    matchedRules,
    countedInRating: true,
  };
}

export function extractKeywordsFromComment(text: string): string[] {
  const out: string[] = [];
  for (const item of REVIEW_FILTER_DICTIONARY.prosKeywords) {
    if (item.triggers.some((t) => text.includes(t))) out.push(item.keyword);
  }
  for (const item of REVIEW_FILTER_DICTIONARY.consKeywords) {
    if (item.triggers.some((t) => text.includes(t))) out.push(item.keyword);
  }
  return Array.from(new Set(out));
}

export interface ReputationSummary {
  publicReviews: TalentReview[];
  similarReviews: TalentReview[];
  similarAvg: number | null;
  similarCount: number;
  overallAvg: number | null;
  relatedType: TaskWorkType | null;
  relatedAvg: number | null;
  relatedCount: number;
  prosChips: { label: string; count: number }[];
  consChips: { label: string; count: number }[];
}

export function summarizeTalentReputation(
  reviews: TalentReview[],
  currentTaskType: string
): ReputationSummary {
  const publicReviews = reviews.filter(
    (r) => r.status === 'published' || r.status === 'masked_published'
  );
  const similarReviews = publicReviews.filter((r) => r.taskType === currentTaskType);

  const avg = (list: TalentReview[]) =>
    list.length === 0
      ? null
      : Math.round((list.reduce((s, r) => s + r.rating, 0) / list.length) * 10) / 10;

  const relatedType: TaskWorkType | null =
    currentTaskType === '포장'
      ? '제품 검수'
      : currentTaskType === '제품 검수'
        ? '포장'
        : null;
  const relatedList = relatedType
    ? publicReviews.filter((r) => r.taskType === relatedType)
    : [];

  const proSet = new Set(REVIEW_FILTER_DICTIONARY.prosKeywords.map((p) => p.keyword));
  const conSet = new Set(REVIEW_FILTER_DICTIONARY.consKeywords.map((c) => c.keyword));

  const proCounts = new Map<string, number>();
  const conCounts = new Map<string, number>();

  for (const rev of publicReviews) {
    for (const kw of rev.keywords) {
      if (proSet.has(kw)) proCounts.set(kw, (proCounts.get(kw) ?? 0) + 1);
      if (conSet.has(kw)) conCounts.set(kw, (conCounts.get(kw) ?? 0) + 1);
    }
  }

  return {
    publicReviews,
    similarReviews,
    similarAvg: avg(similarReviews),
    similarCount: similarReviews.length,
    overallAvg: avg(publicReviews),
    relatedType,
    relatedAvg: avg(relatedList),
    relatedCount: relatedList.length,
    prosChips: Array.from(proCounts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
    consChips: Array.from(conCounts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count),
  };
}

export const FILTER_DEMO_PRESETS = [
  {
    id: 'valid-negative',
    label: '정상 부정 리뷰 예시',
    text: '포장은 꼼꼼했지만 작업 속도가 예정보다 느렸고, 일부 박스의 라벨 위치가 기준과 달라 재부착했습니다.',
    completedVerified: true,
    repeatedSpam: false,
  },
  {
    id: 'malicious-abuse',
    label: '인신공격 예시',
    text: '이 사람은 완전 무능하고 사기꾼이라 다음부터 절대 쓰면 안 됩니다.',
    completedVerified: true,
    repeatedSpam: false,
  },
  {
    id: 'pii-leak',
    label: '개인정보 포함 예시',
    text: '작업은 정확했고 검수 담당자 010-9876-5432로 연락해 수정 요청했습니다.',
    completedVerified: true,
    repeatedSpam: false,
  },
  {
    id: 'unverified-author',
    label: '미수행 작성자 예시',
    text: '연락도 없이 작업을 지연하고 마감을 지키지 않았습니다.',
    completedVerified: false,
    repeatedSpam: false,
  },
  {
    id: 'liability-dispute',
    label: '배상 분쟁 주장 예시',
    text: '배송 중 파손이 생겼으니 작업자가 전액 배상해라. 손해 봤다.',
    completedVerified: true,
    repeatedSpam: false,
  },
];
