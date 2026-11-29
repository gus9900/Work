import React from 'react';
import { ArrowRight, CheckCircle2, ClipboardList, Layers, Users, ShieldCheck, Award } from 'lucide-react';
import { MenuId } from '../types/iljogak';

interface GuideViewProps {
  onNavigate: (menu: MenuId) => void;
}

export const GuideView: React.FC<GuideViewProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 space-y-3">
        <p className="text-xs font-bold text-[#5B49E0]">서비스 안내 · 제안 모델 개요</p>
        <h2 className="text-2xl font-bold text-[#1F2038]">
          경남 소기업의 업무 공백을 채우는 AI 기반 지역 인력 운영 플랫폼
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
          일조각은 채용 공고를 올리고 지원자를 기다리는 구인 플랫폼이 아닙니다. 경남 소재의 소기업, 반복 업무가 많은 온라인
          판매 기업에서 반복적으로 발생하는 원격 업무(사무, 홍보, 온라인 판매) 및 현장 방문 업무(포장, 제품 검수)
          공백을 4대 카테고리·6개 표준 업무 단위로 나누고, 검증된 지역 인력의 가용 시간을 조합해 해결하는 <strong>제안 모델</strong>입니다.
        </p>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <h3 className="text-base font-bold text-[#1F2038]">경남 지역 소기업 인력 공백 배경 수치</h3>
          <span className="text-xs text-slate-500">
            출처: 경상남도 2024년 기준 사업체조사 결과, 경남지역인적자원개발위원회 조사
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 tabular-nums">
          <div className="p-6 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2">
            <p className="text-xs font-semibold text-slate-500">경남 단독사업체 비율</p>
            <p className="text-4xl font-bold text-[#5B49E0]">95.0%</p>
            <p className="text-xs text-slate-600 leading-relaxed">
              대부분의 소규모 사업체가 별도 인사·사무 전담 조직 없이 운영되고 있습니다.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2">
            <p className="text-xs font-semibold text-slate-500">사업체당 평균 종사자 수</p>
            <p className="text-4xl font-bold text-[#1F2038]">2.96명</p>
            <p className="text-xs text-slate-600 leading-relaxed">
              소수 인력이 생산·납품·영업을 겸직해 문서 정리 및 출고 포장·검수 공백이 잦습니다.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2">
            <p className="text-xs font-semibold text-slate-500">직무 적합 인력 확보 어려움</p>
            <p className="text-4xl font-bold text-[#1F2038]">51.3%</p>
            <p className="text-xs text-slate-600 leading-relaxed">
              단기·부분 업무에 필요한 역량을 갖춘 인력을 제때 찾기 어렵다고 응답했습니다.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <h3 className="text-base font-bold text-[#1F2038]">기존 구인 플랫폼과 다른 5가지 제안 모델</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#5B49E0]">
              <ClipboardList className="w-4 h-4" />
              <span>1. 업무 단위 등록</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              사람이 아니라 업무(범위·분량·1인시~40인시·날짜 기반 마감·예산·완료 조건·원격/현장 방문)를 단위로 등록합니다.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#5B49E0]">
              <Layers className="w-4 h-4" />
              <span>2. 부족 시간 조합</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              8인시 업무를 여러 인재의 시간(3h+3h+2h)으로 연결하며, 포장(4h)+별도 검수(2h) 교차 검증 및 1인시 단독 매칭도 지원합니다.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#5B49E0]">
              <Users className="w-4 h-4" />
              <span>3. 매칭 이후까지 관리</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              중간 제출, 수정 요청, 현장 체크인·아웃, 불량 분류·완료 조건 검수, 정산, 불참 시 대체 후보 추천까지 일괄 지원합니다.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#5B49E0]">
              <ShieldCheck className="w-4 h-4" />
              <span>4. 안전장치 내장</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              고용24 인증, 직무별 역량 레벨(Lv.1~5), 자료·시제품 노출 분류, 현장 안전수칙·전자서명, 내부 인력 대비 총비용 비교를 제공합니다.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#F7F7FC] border border-slate-200 space-y-2 sm:col-span-2 lg:col-span-2">
            <div className="flex items-center gap-2 text-sm font-bold text-[#5B49E0]">
              <Award className="w-4 h-4" />
              <span>5. 업무 유형별 평판 (제안 모델)</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              단순 별점 평균이 아니라 "내 업무와 비슷한 일(예: 포장↔제품 검수 계열)에서의 평가"를 보여주고, AI가 악의적 리뷰·일방적 배상 전가를 걸러 요약합니다.
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <h3 className="text-base font-bold text-[#1F2038]">다음 단계 실행 계획</h3>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl bg-[#1F2038] text-white">
            <div className="space-y-0.5">
              <p className="text-xs text-[#D9F98F] font-semibold">1단계 현장 인터뷰</p>
              <p className="text-sm font-bold">김해·창원 소기업 15개사</p>
            </div>
            <ArrowRight className="w-4 h-4 text-[#D9F98F] hidden sm:block shrink-0" />
            <div className="space-y-0.5">
              <p className="text-xs text-[#D9F98F] font-semibold">2단계 실증 (계획)</p>
              <p className="text-sm font-bold">3개사 시범 운영 검증</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            실제 기업 현장의 반복 업무 분량과 검수 소요 시간을 측정해 권장 보수·이용료 가안을 검증할 예정입니다.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#1F2038]">핵심 검증 지표 (실증 예정 · 14종)</h3>
            <span className="text-xs text-slate-500">시범 운영 평가 기준</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {[
              '매칭 성공률',
              '업무 완료율',
              '기업 총비용 절감',
              '유료 전환율',
              '기업 재이용률',
              '인증 인력 풀 규모',
              '인증 완료까지 걸리는 시간',
              '리뷰 작성률',
              '악성 리뷰 분류 정확도',
              '리뷰 이의 제기 처리 시간',
              '전자서명 완료율',
              '레벨 기준 타당성',
              '포장·검수 업무의 불량·재작업 발생률',
              '현장 업무 안전사고 건수',
            ].map((metric) => (
              <div
                key={metric}
                className="p-3 rounded-xl bg-[#F7F7FC] border border-slate-200 flex items-center gap-2 text-xs font-semibold text-[#1F2038]"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#5B49E0] shrink-0" />
                <span>{metric}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('matching')}
            className="text-xs font-semibold text-[#5B49E0] hover:underline"
          >
            핵심 매칭 결과 화면 바로 확인하기 →
          </button>
        </div>
      </section>
    </div>
  );
};
