import React, { useEffect, useRef, useState } from 'react';
import { Eraser, RotateCcw, Check } from 'lucide-react';

interface SignaturePadProps {
  signerLabel: string;
  onComplete: (dataUrl: string) => void;
  disabled?: boolean;
  existingDataUrl?: string | null;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({
  signerLabel,
  onComplete,
  disabled = false,
  existingDataUrl = null,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<boolean>(false);
  const [hasStroke, setHasStroke] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const initCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(300, Math.floor(rect.width * dpr));
    canvas.height = Math.max(140, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, rect.width, rect.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1F2038';
    ctx.lineWidth = 2.4;
  };

  useEffect(() => {
    initCanvas();
  }, []);

  const getLocalPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pos = getLocalPos(e);
    drawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    setHasStroke(true);
    setErrorMsg(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pos = getLocalPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleClear = () => {
    initCanvas();
    setHasStroke(false);
    setErrorMsg(null);
  };

  const handleSave = () => {
    if (!hasStroke) {
      setErrorMsg('서명란에 마우스·터치·펜으로 서명을 작성한 뒤 완료해 주세요.');
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    onComplete(dataUrl);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-[#1F2038]">{signerLabel} 전자서명 패드</span>
        <span className="text-slate-500">마우스 · 터치 · 펜 입력 지원 (메모리 전용)</span>
      </div>

      {existingDataUrl ? (
        <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2">
          <p className="text-xs font-bold text-emerald-800">서명이 완료되어 계약서에 첨부되었습니다.</p>
          <div className="bg-white rounded-lg border border-slate-200 p-2 inline-block">
            <img
              src={existingDataUrl}
              alt={`${signerLabel} 서명 이미지`}
              className="h-16 w-auto object-contain"
            />
          </div>
        </div>
      ) : (
        <>
          <div className="relative rounded-xl border-2 border-dashed border-slate-300 bg-white overflow-hidden">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`w-full h-36 block touch-none ${
                disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-crosshair'
              }`}
              aria-label={`${signerLabel} 전자서명 캔버스`}
            />
            {!hasStroke && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                이 영역에 서명해 주세요
              </div>
            )}
          </div>

          {errorMsg && (
            <p className="text-xs font-semibold text-red-700" role="alert">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClear}
                disabled={disabled}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>지우기</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={disabled}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-40"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>다시 쓰기</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={disabled}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] disabled:bg-slate-300 text-white text-xs font-semibold transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>서명 완료</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
