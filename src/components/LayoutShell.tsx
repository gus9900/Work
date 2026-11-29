import React, { useState } from 'react';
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
  Play,
  Menu,
  X,
  Building2,
  UserCheck,
  Award,
} from 'lucide-react';
import { MenuId, UserMode } from '../types/iljogak';
import { IljogakLogo } from './CommonUI';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

export const SIDEBAR_ITEMS: { id: MenuId; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: '대시보드', icon: <LayoutDashboard className="w-4 h-4" /> },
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

interface LayoutShellProps {
  activeMenu: MenuId;
  onSelectMenu: (id: MenuId) => void;
  userMode: UserMode;
  onChangeUserMode: (mode: UserMode) => void;
  onStartDemo: () => void;
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeMenu,
  onSelectMenu,
  userMode,
  onChangeUserMode,
  onStartDemo,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeLabel =
    userMode === 'talent'
      ? '개인용 인재 워크스페이스'
      : SIDEBAR_ITEMS.find((item) => item.id === activeMenu)?.label ?? '대시보드';

  const handleNavClick = (id: MenuId) => {
    if (userMode === 'talent') {
      onChangeUserMode('company');
    }
    onSelectMenu(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#F7F7FC] text-[#1F2038]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#1F2038] text-slate-200 border-r border-[#2B2D4B] z-30">
        <div className="h-16 px-6 flex items-center border-b border-white/10">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9F98F] rounded-lg"
          >
            <IljogakLogo dark />
          </button>
        </div>

        <div className="px-4 pt-5 pb-2">
          <p className="px-3 text-xs font-medium text-slate-400">
            경남 소기업 업무 지원 메뉴
          </p>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto" aria-label="주 메뉴">
          {SIDEBAR_ITEMS.map((item) => {
            const isActive = userMode === 'company' && activeMenu === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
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

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1F2038]/60"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#1F2038] text-slate-200 flex flex-col h-full z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <IljogakLogo dark />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                aria-label="메뉴 닫기"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {SIDEBAR_ITEMS.map((item) => {
                const isActive = userMode === 'company' && activeMenu === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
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
            <div className="p-4 border-t border-white/10">
              <PWAInstallButton variant="sidebar" />
            </div>
          </aside>
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200/80">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            {/* Left: Mobile trigger + Breadcrumb + Required Prototype Notice */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg text-[#1F2038] hover:bg-slate-100"
                aria-label="메뉴 열기"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2.5 min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-[#1F2038] truncate">
                  {activeLabel}
                </h1>
                <span className="hidden sm:inline-block text-slate-300" aria-hidden="true">
                  |
                </span>
                <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium whitespace-nowrap shrink-0">
                  발표용 시범 모델 · 가상 데이터
                </span>
              </div>
            </div>

            {/* Right: Mode Toggle + PWA Install + Primary Demo Action */}
            <div className="flex items-center gap-2 shrink-0">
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
                  className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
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
                  className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    userMode === 'talent'
                      ? 'bg-[#5B49E0] text-white'
                      : 'text-slate-600 hover:text-[#1F2038]'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>개인용</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onStartDemo}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>데모 시작</span>
              </button>
            </div>
          </div>
          {/* Mobile prototype notice */}
          <div className="sm:hidden px-4 py-1.5 bg-slate-100 border-t border-slate-200 text-[11px] text-slate-600 text-center">
            발표용 시범 모델 · 가상 데이터
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>

        {/* Persistent Bottom Status Notice (Required by §7) */}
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
      </div>
      <OfflineIndicator />
    </div>
  );
};
