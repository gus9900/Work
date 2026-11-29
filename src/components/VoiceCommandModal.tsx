import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, X, Check, AlertTriangle, Volume2 } from 'lucide-react';
import {
  parseKoreanVoiceCommand,
  VOICE_COMMAND_DICTIONARY,
  VoiceCommandRule,
  VoiceParseResult,
} from '../utils/voiceCommands';

interface VoiceCommandModalProps {
  isOpen: boolean;
  isAppMode: boolean;
  onClose: () => void;
  onExecuteRule: (rule: VoiceCommandRule) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export const VoiceCommandModal: React.FC<VoiceCommandModalProps> = ({
  isOpen,
  isAppMode,
  onClose,
  onExecuteRule,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<VoiceParseResult | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    setSpeechSupported(Boolean(Rec));
    setPermissionError(null);
    setParseResult(null);
    setTranscript('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const startListening = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setSpeechSupported(false);
      return;
    }

    try {
      const rec = new Rec();
      rec.lang = 'ko-KR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setPermissionError(null);
      setIsListening(true);

      rec.onresult = (event) => {
        const text = event.results?.[0]?.[0]?.transcript ?? '';
        setTranscript(text);
        setParseResult(parseKoreanVoiceCommand(text));
      };

      rec.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setPermissionError(
            '마이크 권한이 거부되었습니다. 브라우저 주소창 왼쪽 권한 설정에서 마이크를 허용하거나 아래 예시 버튼을 눌러 터치로 명령을 확인해 보세요.'
          );
        } else {
          setPermissionError(`음성 인식 오류(${event.error}): 다시 시도하거나 아래 명령 예시를 눌러 확인하세요.`);
        }
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      setIsListening(false);
      setSpeechSupported(false);
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const testPhrase = (phrase: string) => {
    setTranscript(phrase);
    setParseResult(parseKoreanVoiceCommand(phrase));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F2038]/60 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="음성 명령 시범"
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-[#5B49E0]" />
            <h3 className="text-base font-bold text-[#1F2038]">음성 명령 (앱 환경 전용 시범)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-[#1F2038] hover:bg-slate-100"
            aria-label="음성 명령 닫기"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isAppMode ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-700 leading-relaxed">
            <p className="font-bold text-[#1F2038]">음성 명령은 앱에서 사용할 수 있습니다.</p>
            <p>
              일반 데스크톱 브라우저 접속에서는 음성 입력을 비활성화하고 터치·클릭 UI로 모든 기능을 이용할 수
              있습니다. 설치형 PWA 실행 또는 URL 뒤에 <code>?app=1</code> 파라미터를 붙여 앱 모드를 시연할 수 있습니다.
            </p>
          </div>
        ) : (
          <>
            {/* Mic Button & Listening State */}
            <div className="p-4 rounded-2xl bg-[#F7F7FC] border border-slate-200 flex flex-col items-center gap-3 text-center">
              {!speechSupported ? (
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
                    <MicOff className="w-4 h-4" />
                    <span>이 환경은 음성 인식을 지원하지 않습니다</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    아래 한국어 명령 예시 버튼을 눌러 규칙 기반 명령 확인·실행 흐름을 테스트할 수 있습니다.
                  </p>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={isListening ? stopListening : startListening}
                    className={`w-16 h-16 rounded-full flex items-center justify-center transition-transform ${
                      isListening
                        ? 'bg-red-600 text-white scale-105'
                        : 'bg-[#5B49E0] hover:bg-[#4B3AD0] text-white'
                    }`}
                    aria-label={isListening ? '음성 듣기 중지' : '마이크로 말하기 시작'}
                  >
                    <Mic className="w-7 h-7" />
                  </button>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#1F2038]">
                      {isListening
                        ? '듣는 중... 지원되는 한국어 명령을 말씀하세요'
                        : '마이크 버튼을 눌러 음성 명령을 시작하세요'}
                    </p>
                    {isListening && (
                      <div className="flex items-center justify-center gap-1 h-4" aria-hidden="true">
                        <span className="w-1 h-2 bg-[#5B49E0] rounded-full animate-bounce" />
                        <span className="w-1 h-4 bg-[#5B49E0] rounded-full animate-bounce" />
                        <span className="w-1 h-3 bg-[#5B49E0] rounded-full animate-bounce" />
                        <span className="w-1 h-4 bg-[#5B49E0] rounded-full animate-bounce" />
                      </div>
                    )}
                  </div>
                </>
              )}

              {permissionError && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 text-left w-full">
                  {permissionError}
                </div>
              )}
            </div>

            {/* Quick Sample Command Tester & Manual Input */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-600">지원 명령 예시 (터치·입력 테스트 겸용)</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  '홈으로',
                  '포장 업무 보여줘',
                  '제품 검수 업무 보여줘',
                  '업무 등록',
                  '제품 검수 등록해줘',
                  '자료 정리 등록해줘',
                  '매칭 결과 보여줘',
                  '인재 평판',
                  '내일 오후 3시 마감으로 바꿔줘',
                  '가능 시간 캘린더',
                  '제안 받은 업무',
                ].map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => testPhrase(phrase)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-[#5B49E0] text-[11px] font-semibold text-[#1F2038]"
                  >
                    "{phrase}"
                  </button>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={transcript}
                  onChange={(e) => {
                    setTranscript(e.target.value);
                    setParseResult(e.target.value.trim() ? parseKoreanVoiceCommand(e.target.value) : null);
                  }}
                  placeholder="인식된 문구 또는 테스트 문구 입력"
                  className="flex-1 rounded-xl border border-slate-200 bg-[#F7F7FC] px-3 py-2 text-xs text-[#1F2038]"
                />
              </div>
            </div>

            {/* Confirmation Step ("이렇게 이해했습니다: OO" -> [실행] [취소]) */}
            {parseResult && (
              <div
                className={`p-4 rounded-xl border space-y-3 ${
                  parseResult.matched
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <div className="flex items-start gap-2 text-xs font-bold text-[#1F2038]">
                  {parseResult.matched ? (
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <span>{parseResult.message}</span>
                </div>

                {parseResult.matched && parseResult.rule && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onExecuteRule(parseResult.rule!);
                        onClose();
                      }}
                      className="px-4 py-2 rounded-xl bg-[#5B49E0] hover:bg-[#4B3AD0] text-white text-xs font-semibold"
                    >
                      실행
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setParseResult(null);
                        setTranscript('');
                      }}
                      className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                    >
                      취소
                    </button>
                  </div>
                )}
              </div>
            )}

            <p className="text-[11px] text-slate-500 leading-relaxed">
              ※ 음성 명령은 시범 기능이며 인식 정확도는 환경에 따라 다릅니다. 음성 데이터는 서버로 전송·저장하지 않습니다(브라우저 기능 사용 시 브라우저 제공사 정책 확인 필요). 결제·계약 확정·전자서명·삭제는 음성으로 실행하지 않습니다.
            </p>
          </>
        )}

        {VOICE_COMMAND_DICTIONARY.length > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
            >
              닫기
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
