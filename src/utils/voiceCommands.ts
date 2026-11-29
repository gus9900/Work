import { MenuId, TaskCategory, TaskWorkType, UserMode } from '../types/iljogak';

export interface VoiceCommandRule {
  id: string;
  phrases: string[];
  understoodLabel: string;
  requiredMode?: UserMode;
  actionType: 'navigate' | 'open_menu' | 'set_tomorrow_3pm_deadline' | 'fill_task_type';
  targetMenu?: MenuId;
  filterCategory?: TaskCategory;
  fillTaskType?: TaskWorkType;
}

// JSON 상수로 분리된 음성 명령 키워드 사전 (화면 이동 및 입력 보조 전용 · 결제/계약/서명/삭제 미지원)
export const VOICE_COMMAND_DICTIONARY: VoiceCommandRule[] = [
  {
    id: 'vc-home',
    phrases: ['홈으로', '홈 화면', '대시보드', '처음으로'],
    understoodLabel: '홈 대시보드로 이동',
    actionType: 'navigate',
    targetMenu: 'dashboard',
  },
  {
    id: 'vc-open-menu',
    phrases: ['메뉴 열어줘', '메뉴 열어', '메뉴 보기', '전체 메뉴'],
    understoodLabel: '내비게이션 메뉴 패널 열기',
    actionType: 'open_menu',
  },
  {
    id: 'vc-fill-reg-inspect',
    phrases: ['제품 검수 업무 등록해줘', '제품 검수 등록해줘', '제품 검수 등록', '검수 업무 등록'],
    understoodLabel: '업무 등록 · 대분류 포장 · 유형 제품 검수 자동 입력',
    requiredMode: 'company',
    actionType: 'fill_task_type',
    targetMenu: 'registration',
    fillTaskType: '제품 검수',
  },
  {
    id: 'vc-fill-reg-pack',
    phrases: ['포장 업무 등록해줘', '포장 등록해줘', '포장 업무 등록', '포장 등록'],
    understoodLabel: '업무 등록 · 대분류 포장 · 유형 포장 자동 입력',
    requiredMode: 'company',
    actionType: 'fill_task_type',
    targetMenu: 'registration',
    fillTaskType: '포장',
  },
  {
    id: 'vc-fill-reg-doc',
    phrases: ['자료 정리 등록해줘', '자료 정리 업무 등록', '자료 정리 등록'],
    understoodLabel: '업무 등록 · 대분류 사무 · 유형 자료 정리 자동 입력',
    requiredMode: 'company',
    actionType: 'fill_task_type',
    targetMenu: 'registration',
    fillTaskType: '자료 정리',
  },
  {
    id: 'vc-fill-reg-data',
    phrases: ['데이터 입력 등록해줘', '데이터 입력 업무 등록', '데이터 입력 등록'],
    understoodLabel: '업무 등록 · 대분류 사무 · 유형 데이터 입력 자동 입력',
    requiredMode: 'company',
    actionType: 'fill_task_type',
    targetMenu: 'registration',
    fillTaskType: '데이터 입력',
  },
  {
    id: 'vc-fill-reg-promo',
    phrases: ['홍보 이미지 등록해줘', '홍보 이미지 업무 등록', '홍보 이미지 등록'],
    understoodLabel: '업무 등록 · 대분류 홍보 · 유형 홍보 이미지 자동 입력',
    requiredMode: 'company',
    actionType: 'fill_task_type',
    targetMenu: 'registration',
    fillTaskType: '홍보 이미지',
  },
  {
    id: 'vc-fill-reg-mall',
    phrases: ['상품 등록 업무 등록해줘', '상품 등록 업무 등록'],
    understoodLabel: '업무 등록 · 대분류 온라인 판매 · 유형 상품 등록 자동 입력',
    requiredMode: 'company',
    actionType: 'fill_task_type',
    targetMenu: 'registration',
    fillTaskType: '상품 등록',
  },
  {
    id: 'vc-store-pack',
    phrases: ['포장 업무 보여줘', '포장 업무', '포장 상품'],
    understoodLabel: '업무 상품 스토어 · 포장 필터 열기',
    requiredMode: 'company',
    actionType: 'navigate',
    targetMenu: 'store',
    filterCategory: '포장',
  },
  {
    id: 'vc-store-inspect',
    phrases: ['제품 검수 업무 보여줘', '제품 검수 보여줘', '검수 업무 보여줘', '검수 업무'],
    understoodLabel: '업무 상품 스토어 · 포장(제품 검수 포함) 필터 열기',
    requiredMode: 'company',
    actionType: 'navigate',
    targetMenu: 'store',
    filterCategory: '포장',
  },
  {
    id: 'vc-reg',
    phrases: ['업무 등록', '등록 화면', '새 업무'],
    understoodLabel: '기업용 · 업무 등록 화면으로 이동',
    requiredMode: 'company',
    actionType: 'navigate',
    targetMenu: 'registration',
  },
  {
    id: 'vc-matching',
    phrases: ['매칭 결과 보여줘', '매칭 결과', '시간 조합'],
    understoodLabel: '기업용 · 매칭 결과 화면으로 이동',
    requiredMode: 'company',
    actionType: 'navigate',
    targetMenu: 'matching',
  },
  {
    id: 'vc-rep',
    phrases: ['인재 평판', '평판 보여줘', '리뷰 확인'],
    understoodLabel: '기업용 · 인재 평판 화면으로 이동',
    requiredMode: 'company',
    actionType: 'navigate',
    targetMenu: 'reputation',
  },
  {
    id: 'vc-mgmt',
    phrases: ['업무 관리', '진행 관리', '정산 관리'],
    understoodLabel: '기업용 · 업무 관리 화면으로 이동',
    requiredMode: 'company',
    actionType: 'navigate',
    targetMenu: 'management',
  },
  {
    id: 'vc-deadline-tomorrow-15',
    phrases: ['내일 오후 3시 마감으로 바꿔줘', '내일 오후 3시 마감', '내일 15시 마감'],
    understoodLabel: '마감 일시를 내일 15:00로 변경 (입력 보조)',
    requiredMode: 'company',
    actionType: 'set_tomorrow_3pm_deadline',
  },
  {
    id: 'vc-talent-cal',
    phrases: ['가능 시간 캘린더', '시간 캘린더', '내 시간'],
    understoodLabel: '개인용 · 가능 시간 캘린더로 이동',
    requiredMode: 'talent',
    actionType: 'navigate',
    targetMenu: 'talent_calendar',
  },
  {
    id: 'vc-talent-offers',
    phrases: ['제안 받은 업무', '받은 제안', '업무 제안'],
    understoodLabel: '개인용 · 제안 받은 업무로 이동',
    requiredMode: 'talent',
    actionType: 'navigate',
    targetMenu: 'talent_offers',
  },
];

export const RESTRICTED_VOICE_KEYWORDS = ['결제', '계약 확정', '전자서명', '서명 완료', '삭제'];

export interface VoiceParseResult {
  matched: boolean;
  restricted?: boolean;
  rule?: VoiceCommandRule;
  message: string;
}

export function parseKoreanVoiceCommand(transcript: string): VoiceParseResult {
  const normalized = transcript.trim().replace(/\s+/g, ' ');
  if (!normalized) {
    return { matched: false, message: '인식된 문구가 없습니다.' };
  }

  for (const blocked of RESTRICTED_VOICE_KEYWORDS) {
    if (normalized.includes(blocked)) {
      return {
        matched: false,
        restricted: true,
        message: `안전장치 안내: "${blocked}" 같은 중요 동작은 음성 명령으로 실행하지 않습니다. 화면에서 직접 확인 후 터치·클릭해 주세요.`,
      };
    }
  }

  const compact = normalized.replace(/\s+/g, '');
  for (const rule of VOICE_COMMAND_DICTIONARY) {
    const hit = rule.phrases.some(
      (p) => normalized.includes(p) || compact.includes(p.replace(/\s+/g, ''))
    );
    if (hit) {
      return {
        matched: true,
        rule,
        message: `이렇게 이해했습니다: ${rule.understoodLabel}`,
      };
    }
  }

  return {
    matched: false,
    message: `지원되지 않는 음성 명령입니다 ("${normalized}"). 예: "포장 업무 보여줘", "제품 검수 업무 보여줘", "매칭 결과 보여줘"`,
  };
}
