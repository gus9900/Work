import { ReviewFilterResult, TalentReview } from '../types/iljogak';

// JSON 상수로 분리된 규칙 기반 AI 리뷰 필터 키워드 사전
export const REVIEW_FILTER_DICTIONARY = {
  maliciousKeywords: [
    '이런 사람',
    '일하지 마라',
    '일하지마라',
    '무능',
    '한심',
    '쓰레기',
    '바보',
    '멍청',
    '사기꾼',
    '고소',
    '가만 안',
    '외모',
    '생긴',
    '나이가 많',
    '아줌마',
    '아저씨',
    '출신',
    '성별',
  ],
  piiLabels: {
    phoneRegex: '01[016789]-?\\d{3,4}-?\\d{4}',
    emailRegex: '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}',
    rrnRegex: '\\d{6}-?[1-4]\\d{6}',
    addressKeywords: ['번지', '아파트 ', '동 호', '로 ', '길 '],
    realNameHintKeywords: ['실명:', '이름:', '담당자 성명'],
  },
  prosKeywords: [
    { keyword: '정확', label: '정확함' },
    { keyword: '꼼꼼', label: '꼼꼼함' },
    { keyword: '납기', label: '납기 철저' },
    { keyword: '마감 준수', label: '납기 철저' },
    { keyword: '제시간', label: '납기 철저' },
    { keyword: '친절', label: '설명이 친절' },
    { keyword: '깔끔', label: '결과물 깔끔' },
    { keyword: '정리', label: '양식 정리 우수' },
  ],
  consKeywords: [
    { keyword: '느림', label: '응답 느림' },
    { keyword: '느려', label: '응답 느림' },
    { keyword: '후반', label: '대량 작업 시 후반 오류' },
    { keyword: '오류', label: '오류 보완 필요' },
    { keyword: '수정', label: '수정 요청 시 시간 소요' },
    { keyword: '소통', label: '소통 확인 지연' },
  ],
};

export const FILTER_DEMO_PRESETS = [
  {
    id: 'normal-neg',
    label: '정상 부정 리뷰 예시',
    text: '결과물 오류가 많았고 마감이 하루 늦었다. 단가 표기 통일도 다시 확인해야 했습니다.',
    completedVerified: true,
    repeatedSpam: false,
  },
  {
    id: 'malicious',
    label: '인신공격 예시',
    text: '이런 사람은 일하지 마라. 나이가 많아서인지 한심하고 무능해서 도저히 못 쓰겠습니다.',
    completedVerified: true,
    repeatedSpam: false,
  },
  {
    id: 'pii',
    label: '개인정보 포함 예시',
    text: '작업은 정확했으나 연락처 010-4829-1920 으로 전화했을 때 연결이 늦었고 김해시 주촌면 123번지 방문 협의는 어려웠습니다.',
    completedVerified: true,
    repeatedSpam: false,
  },
  {
    id: 'unverified',
    label: '미수행 작성자 예시',
    text: '작업을 실제로 맡겨본 적은 없지만 결과가 별로일 것 같아 낮게 줍니다.',
    completedVerified: false,
    repeatedSpam: true,
  },
];

export function classifyReview(
  rawText: string,
  options: { completedVerified: boolean; repeatedSpam?: boolean }
): ReviewFilterResult {
  const text = rawText.trim();
  const matchedRules: string[] = [];

  // 1. 신뢰도 낮음: 완료 이력 없음 또는 반복 저평점 스팸
  if (!options.completedVerified || options.repeatedSpam) {
    return {
      status: 'under_review',
      statusLabel: '검토 중 (평점 집계 제외)',
      processedText: text,
      reason: !options.completedVerified
        ? '해당 업무 완료 및 정산 이력이 확인되지 않아 평점 집계에서 제외하고 검토 중 상태로 전환했습니다.'
        : '동일 작성자의 반복 저평점 또는 단시간 중복 문구가 감지되어 검토 중으로 분류했습니다.',
      matchedRules: ['미수행/신뢰도 낮음 탐지'],
      countedInRating: false,
    };
  }

  // 2. 악의적 의심: 욕설, 인신공격, 업무 무관 비하, 협박
  const lower = text.toLowerCase();
  const hitMalicious = REVIEW_FILTER_DICTIONARY.maliciousKeywords.filter((kw) =>
    lower.includes(kw.toLowerCase())
  );
  if (hitMalicious.length > 0) {
    return {
      status: 'held',
      statusLabel: '게시 보류 (수정 요청)',
      processedText: text,
      reason: `인신공격 또는 업무와 무관한 비하 표현(${hitMalicious.join(', ')})이 포함되어 게시가 보류되었습니다. 수행 내용 중심으로 수정해 주세요.`,
      matchedRules: hitMalicious.map((k) => `금칙 표현: ${k}`),
      countedInRating: false,
    };
  }

  // 3. 개인정보 포함: 전화번호, 이메일, 주민번호, 상세 주소 마스킹
  let masked = text;
  const phoneRegex = new RegExp(REVIEW_FILTER_DICTIONARY.piiLabels.phoneRegex, 'g');
  const emailRegex = new RegExp(REVIEW_FILTER_DICTIONARY.piiLabels.emailRegex, 'g');
  const rrnRegex = new RegExp(REVIEW_FILTER_DICTIONARY.piiLabels.rrnRegex, 'g');

  if (phoneRegex.test(masked)) {
    masked = masked.replace(phoneRegex, '[연락처 마스킹]');
    matchedRules.push('전화번호 자동 마스킹');
  }
  if (emailRegex.test(masked)) {
    masked = masked.replace(emailRegex, '[이메일 마스킹]');
    matchedRules.push('이메일 자동 마스킹');
  }
  if (rrnRegex.test(masked)) {
    masked = masked.replace(rrnRegex, '[식별번호 마스킹]');
    matchedRules.push('고유번호 자동 마스킹');
  }
  if (/\d+번지/.test(masked)) {
    masked = masked.replace(/\S+번지/g, '[상세주소 마스킹]');
    matchedRules.push('상세 주소 마스킹');
  }

  if (matchedRules.length > 0) {
    return {
      status: 'masked_published',
      statusLabel: '마스킹 후 게시됨',
      processedText: masked,
      reason: '연락처·상세주소 등 개인정보가 포함되어 해당 구간을 자동 마스킹한 뒤 정상 게시했습니다.',
      matchedRules,
      countedInRating: true,
    };
  }

  // 4. 정상 리뷰 (부정적 평가 포함)
  return {
    status: 'published',
    statusLabel: '게시됨 (정상 리뷰)',
    processedText: text,
    reason: '업무 수행 내용에 기반한 평가로 판단되어 정상 게시되었습니다. (부정적 평가도 숨기지 않고 공개)',
    matchedRules: ['업무 수행 기반 정상 평가'],
    countedInRating: true,
  };
}

export function extractKeywordsFromComment(text: string): string[] {
  const tags: string[] = [];
  for (const item of REVIEW_FILTER_DICTIONARY.prosKeywords) {
    if (text.includes(item.keyword) && !tags.includes(item.label)) tags.push(item.label);
  }
  for (const item of REVIEW_FILTER_DICTIONARY.consKeywords) {
    if (text.includes(item.keyword) && !tags.includes(item.label)) tags.push(item.label);
  }
  return tags;
}

export function summarizeTalentReputation(
  reviews: TalentReview[],
  targetTaskType: string
) {
  const publicReviews = reviews.filter(
    (r) => r.status === 'published' || r.status === 'masked_published'
  );
  const similarReviews = publicReviews.filter((r) => r.taskType === targetTaskType);

  const avgOf = (list: TalentReview[]) =>
    list.length === 0
      ? null
      : Math.round((list.reduce((s, r) => s + r.rating, 0) / list.length) * 10) / 10;

  const prosCounts: Record<string, TalentReview[]> = {};
  const consCounts: Record<string, TalentReview[]> = {};

  for (const r of publicReviews) {
    for (const kw of r.keywords) {
      const isPro = REVIEW_FILTER_DICTIONARY.prosKeywords.some((p) => p.label === kw);
      const isCon = REVIEW_FILTER_DICTIONARY.consKeywords.some((c) => c.label === kw);
      if (isPro) {
        prosCounts[kw] = prosCounts[kw] ?? [];
        prosCounts[kw].push(r);
      }
      if (isCon) {
        consCounts[kw] = consCounts[kw] ?? [];
        consCounts[kw].push(r);
      }
    }
  }

  const prosChips = Object.entries(prosCounts)
    .map(([label, list]) => ({ label, count: list.length, reviews: list }))
    .sort((a, b) => b.count - a.count);

  const consChips = Object.entries(consCounts)
    .map(([label, list]) => ({ label, count: list.length, reviews: list }))
    .sort((a, b) => b.count - a.count);

  const similarAvg = avgOf(similarReviews);

  return {
    publicReviews,
    similarReviews,
    similarAvg,
    similarCount: similarReviews.length,
    overallAvg: avgOf(publicReviews),
    prosChips,
    consChips,
  };
}
