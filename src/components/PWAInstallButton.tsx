import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'sidebar';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'sidebar'
            ? 'w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#D9F98F] hover:bg-[#cef279] text-[#1F2038] text-xs font-bold transition-colors whitespace-nowrap'
            : 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#1F2038] text-xs font-semibold transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>앱 설치</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'sidebar'
              ? 'w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors whitespace-nowrap'
              : 'inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#1F2038] text-xs font-semibold transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>홈 화면 추가</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2038]/60 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 space-y-4 border border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#1F2038]">iOS Safari 홈 화면에 설치</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-[#1F2038]"
                  aria-label="설치 안내 닫기"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-xs text-slate-700 leading-relaxed">
                <li>1. Safari 하단 또는 상단 도구모음의 <strong>공유</strong> 버튼을 누릅니다.</li>
                <li>2. 목록에서 <strong>홈 화면에 추가</strong>를 선택합니다.</li>
                <li>3. 오른쪽 상단의 <strong>추가</strong>를 누르면 앱처럼 바로 실행됩니다.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] py-2.5 text-xs font-semibold text-white"
              >
                확인
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>오프라인 모드 · 캐시된 시범 모델 데이터로 동작 중</span>
    </div>
  );
};
