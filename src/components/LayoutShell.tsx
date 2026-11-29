import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Store,
  CreditCard,
  ClipboardCheck,
  FilePlus2,
  GitMerge,
  Scale,
  BriefcaseBusiness,
  TrendingUp,
  BookOpen,
  Menu,
  X,
  Building2,
  UserCheck,
  Award,
  Home,
  ChevronRight,
  Mic,
  Calendar,
  Inbox,
  History,
  MessageSquare,
  Receipt,
  Layers,
} from 'lucide-react';
import { CompanyMenuId, MenuId, TalentMenuId, UserMode } from '../types/iljogak';
import { IljogakLogo } from './CommonUI';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

export const COMPANY_MENU_ITEMS: { id: CompanyMenuId; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: '대시보드(홈)', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'store', label: '업무 상품 스토어', icon: <Store className="w-4 h-4" /> },
  { id: 'pricing', label: '이용 요금', icon: <CreditCard className="w-4 h-4" /> },
  { id: 'diagnosis', label: '무료 업무 진단', icon: <ClipboardCheck className="w-4 h-4" /> },
  { id: 'registration', label: '업무 등록', icon: <FilePlus2 className="w-4 h-4" /> },
  { id: 'matching', label: '매칭 결과', icon: <GitMerge className="w-4 h-4" /> },
  { id: 'reputation', label: '인재 평판', icon: <Award className="w-4 h-4" /> },
  { id: 'contract', label: '근로조건 확인', icon: <Scale className="w-4 h-4" /> },
  { id: 'management', label: '업무 관리', icon: <BriefcaseBusiness className="w-4 h-4" /> },
  { id: 'simulator', label: '사업성 시뮬레이터', icon: <TrendingUp className="w-4 h-4" /> },
  { id: 'guide', label: '서비스 안내', icon: <BookOpen className="w-4 h-4" /> },
];

export const TALENT_MENU_ITEMS: { id: TalentMenuId; label: string; icon: React.ReactNode }[] = [
  { id: 'talent_home', label: '내 대시보드(홈)', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'talent_profile', label: '내 프로필·인증', icon: <UserCheck className="w-4 h-4" /> },
  { id: 'talent_levels', label: '내 역량 레벨', icon: <Layers className="w-4 h-4" /> },
  { id: 'talent_calendar', label: '가능 시간 캘린더', icon: <Calendar className="w-4 h-4" /> },
  { id: 'talent_offers', label: '제안 받은 업무', icon: <Inbox className="w-4 h-4" /> },
  { id: 'talent_active', label: '진행 중 업무', icon: <BriefcaseBusiness className="w-4 h-4" /> },
  { id: 'talent_history', label: '내 수행 이력', icon: <History className="w-4 h-4" /> },
  { id: 'talent_reputation', label: '내 평판·리뷰', icon: <Award className="w-4 h-4" /> },
  { id: 'talent_company_review', label: '기업 평가 작성', icon: <MessageSquare className="w-4 h-4" /> },
  { id: 'talent_settlement', label: '정산 내역', icon: <Receipt className="w-4 h-4" /> },
  { id: 'guide', label: '서비스 안내', icon: <BookOpen className="w-4 h-4" /> },
];

interface LayoutShellProps {
  activeMenu: MenuId;
  onSelectMenu: (id: MenuId) => void;
  userMode: UserMode;
  onChangeUserMode: (mode: UserMode) => void;
  menuDrawerOpen: boolean;
  onSetMenuDrawerOpen: (open: boolean) => void;
  isAppMode: boolean;
  onOpenVoiceModal: () => void;
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeMenu,
  onSelectMenu,
  userMode,
  onChangeUserMode,
  menuDrawerOpen,
  onSetMenuDrawerOpen,
  isAppMode,
  onOpenVoiceModal,
  children,
}) => {
  const [desktopBrowserMicNotice, setDesktopBrowserMicNotice] = useState(false);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);

  const menuItems = userMode === 'company' ? COMPANY_MENU_ITEMS : TALENT_MENU_ITEMS;
  const homeId: MenuId = userMode === 'company' ? 'dashboard' : 'talent_home';
  const isHome = activeMenu === homeId;
  const activeLabel =
    menuItems.find((item) => item.id === activeMenu)?.label ??
    (userMode === 'company' ? '대시보드(홈)' : '내 대시보드(홈)');

  // Focus trap & Esc handling inside slide-over drawer
  useEffect(() => {
    if (!menuDrawerOpen) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (focusable && focusable.length > 0) {
      focusable[0].focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onSetMenuDrawerOpen(false);
        return;
      }
      if (e.key === 'Tab' && focusable && focusable.length > 0) {
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      prevFocus?.focus?.();
    };
  }, [menuDrawerOpen, onSetMenuDrawerOpen]);

  const handleNavClick = (id: MenuId) => {
    onSelectMenu(id);
    onSetMenuDrawerOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7FC] text-[#1F2038]">
      {/* Slide-over / Mobile Menu Panel (No permanent left sidebar — Home-centric §4-1) */}
      {menuDrawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#1F2038]/60 transition-opacity"
            onClick={() => onSetMenuDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label={userMode === 'company' ? '기업용 전체 메뉴' : '개인용 전체 메뉴'}
            className="relative w-full sm:w-80 bg-[#1F2038] text-slate-200 flex flex-col h-full z-10 shadow-2xl"
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <button
                type="button"
                onClick={() => handleNavClick(homeId)}
                className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9F98F] rounded-lg"
              >
                <IljogakLogo dark />
              </button>
              <button
                type="button"
                onClick={() => onSetMenuDrawerOpen(false)}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9F98F]"
                aria-label="메뉴 닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-5 pt-4 pb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-[#D9F98F]">
                {userMode === 'company' ? '기업용 메뉴 (11개)' : '개인용 메뉴 (11개)'}
              </p>
              <span className="text-[11px] text-slate-400">Esc 닫기</span>
            </div>

            <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto" aria-label="주 메뉴">
              {menuItems.map((item) => {
                const isActive = activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9F98F] ${
                      isActive
                        ? 'bg-[#5B49E0] text-white'
                        : 'text-slate-300 hover:bg-white/8 hover:text-white'
                    }`}
                  >
                    <span className={isActive ? 'text-[#D9F98F]' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="p-4 m-3 rounded-2xl bg-white/5 border border-white/10 space-y-3">
              <div>
                <p className="text-xs font-semibold text-[#D9F98F] mb-1">제안 모델 핵심 공식</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  필요한 업무 × 검증된 역량 × 최적의 시간 조합
                </p>
              </div>
              <PWAInstallButton variant="sidebar" />
            </div>
          </aside>
        </div>
      )}

      {/* Top Workspace Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Left: Hamburger Menu Button + Brand + Prototype Notice */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={triggerBtnRef}
              type="button"
              onClick={() => onSetMenuDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-[#F7F7FC] hover:bg-slate-200 text-[#1F2038] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B49E0]"
              aria-label="메뉴 열기"
              aria-expanded={menuDrawerOpen}
            >
              <Menu className="w-4 h-4" />
              <span>메뉴</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectMenu(homeId)}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B49E0] rounded-lg shrink-0"
              aria-label="홈으로 이동"
            >
              <IljogakLogo dark={false} />
            </button>

            <span className="hidden md:inline-block text-slate-300" aria-hidden="true">
              |
            </span>
            <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium whitespace-nowrap shrink-0">
              발표용 시범 모델 · 가상 데이터
            </span>
          </div>

          {/* Right: Voice Mic (App-mode aware) + PWA Install + Company/Talent Mode Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            {isAppMode ? (
              <button
                type="button"
                onClick={onOpenVoiceModal}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B49E0]"
                aria-label="음성 명령 실행"
              >
                <Mic className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">음성 명령</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setDesktopBrowserMicNotice((v) => !v)}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-400 text-xs font-medium whitespace-nowrap shrink-0 hover:text-slate-600"
                title="음성 명령은 앱에서 사용할 수 있습니다"
                aria-label="음성 명령 안내 (앱 전용)"
              >
                <Mic className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">음성(앱 전용)</span>
              </button>
            )}

            <div className="hidden sm:block">
              <PWAInstallButton variant="header" />
            </div>

            <div
              className="inline-flex items-center p-1 bg-[#F7F7FC] border border-slate-200 rounded-xl"
              role="group"
              aria-label="사용자 화면 전환"
            >
              <button
                type="button"
                onClick={() => onChangeUserMode('company')}
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B49E0] ${
                  userMode === 'company'
                    ? 'bg-[#1F2038] text-white'
                    : 'text-slate-600 hover:text-[#1F2038]'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>기업용</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeUserMode('talent')}
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B49E0] ${
                  userMode === 'talent'
                    ? 'bg-[#5B49E0] text-white'
                    : 'text-slate-600 hover:text-[#1F2038]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>개인용</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile prototype notice */}
        <div className="md:hidden px-4 py-1 bg-slate-100 border-t border-slate-200 text-[11px] text-slate-600 text-center">
          발표용 시범 모델 · 가상 데이터
        </div>

        {desktopBrowserMicNotice && !isAppMode && (
          <div className="bg-[#1F2038] text-white px-4 py-2 text-xs flex items-center justify-center gap-3">
            <span>음성 명령은 앱(PWA 설치형 또는 ?app=1) 환경에서 사용할 수 있습니다.</span>
            <button
              type="button"
              onClick={() => setDesktopBrowserMicNotice(false)}
              className="text-[#D9F98F] font-semibold underline"
            >
              닫기
            </button>
          </div>
        )}
      </header>

      {/* Main Content Viewport (Full width centered, max-w-[1280px]) */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Sub-screen Home Button & Breadcrumb (§4-1) */}
        {!isHome && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/90 px-4 py-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <button
                type="button"
                onClick={() => onSelectMenu(homeId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F7F7FC] hover:bg-slate-200 border border-slate-200 font-bold text-[#1F2038] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B49E0]"
              >
                <Home className="w-3.5 h-3.5 text-[#5B49E0]" />
                <span>홈으로</span>
              </button>
              <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <span className="text-slate-500">
                {userMode === 'company' ? '기업용 홈' : '개인용 홈'}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
              <span className="font-bold text-[#1F2038]">{activeLabel}</span>
            </div>
            <span className="text-xs text-slate-500 hidden sm:inline">
              다른 화면 이동은 좌측 상단 [메뉴] 버튼에서 선택하세요
            </span>
          </div>
        )}

        {children}
      </main>

      {/* Persistent Bottom Status Notice (§7) */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 text-xs text-slate-500">
          <div className="space-y-0.5">
            <p className="font-medium text-slate-600">
              시범 모델: 가상 데이터와 규칙 기반 매칭. 실제 AI 서버·결제·계약 미연동.
            </p>
            <p className="text-slate-500">
              고용24 연계 인증(가상 데이터). 실제 연동 시 이용 약관·개인정보 제공 동의·기관 협의 필요.
            </p>
          </div>
          <p className="shrink-0">일조각 · AI 기반 경남 소기업 업무 지원 플랫폼 (김해·창원 시범 모델)</p>
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
};
