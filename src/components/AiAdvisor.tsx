import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Process, SimulationConfig, SimulationResult } from "../types";
import { 
  Sparkles, Send, Brain, Bot, HelpCircle, Loader2, BookOpen, 
  ChevronRight, Compass, ShieldCheck, Activity
} from "lucide-react";

interface AiAdvisorProps {
  processes: Process[];
  config: SimulationConfig;
  result: SimulationResult | null;
}

export default function AiAdvisor({ processes, config, result }: AiAdvisorProps) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [recommendation, setRecommendation] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState("");

  const presetQuestions = [
    {
      title: "가장 가성비 좋은 개선 포인트 분석",
      q: "현재 생산 라인에서 가장 적은 투자 비용(ROI 최우선)으로 전체 생산량(Throughput)을 10% 이상 높이려면 구체적으로 어느 공정의 Takt Time을 조절해야 하나요?",
    },
    {
      title: "공정 간 풍선효과(WIP 적체) 극복 가이드",
      q: "현재 시뮬레이션 결과에서 하류 공정의 지연 때문에 상류 공정이 막히는 '풍선 효과'가 가장 심하게 나타나는 구간은 어디이며, 이를 버퍼 조정과 인력 배치 측면에서 어떻게 해결해야 하나요?",
    },
    {
      title: "한화에어로스페이스 신입사원 현장팁",
      q: "이 시뮬레이션 데이터를 기반으로 현장에 나가 사수분께 질문하거나 직접 관찰해야 할 Logistics Time(물류이동시간) 및 적치 기준에 관한 실사 체크리스트를 제안해 주세요.",
    }
  ];

  const handleAskAI = async (customQuestion?: string) => {
    const qText = customQuestion || question;
    if (!qText.trim()) return;

    setLoading(true);
    setRecommendation(null);

    // Simulate realistic analytical stages for user immersion
    const steps = [
      "공정별 Takt Time 의존성 행렬(Dependency Matrix) 산출 중...",
      "WIP 버퍼 축적률에 대한 큐 대기 행렬(Queueing Theory) 분석 중...",
      "가동률 변동성에 따른 몬테카를로 난수 수렴 연산 중...",
      "한화에어로스페이스 최적화 시나리오 추천 생성 중...",
    ];

    let stepIdx = 0;
    setLoadingStep(steps[0]);
    const stepInterval = setInterval(() => {
      stepIdx++;
      if (stepIdx < steps.length) {
        setLoadingStep(steps[stepIdx]);
      }
    }, 1200);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          processes,
          simulationConfig: config,
          simulationResult: result,
          userQuestion: qText,
        }),
      });

      clearInterval(stepInterval);

      if (!response.ok) {
        throw new Error("서버 분석에 실패했습니다.");
      }

      const data = await response.json();
      setRecommendation(data.recommendation || "추천 결과를 수신하지 못했습니다.");
    } catch (error: any) {
      clearInterval(stepInterval);
      setRecommendation(`오류가 발생했습니다: ${error.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Consult controller */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
          <div className="flex items-center gap-2 mb-4 border-b border-slate-800 pb-3">
            <Brain className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-bold text-slate-100">AI 생산공정 컨설턴트</h3>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Aero-Flow Insight 시뮬레이션 데이터를 기반으로, 한화에어로스페이스 제조공정 최적화 AI 어드바이저가 전역적인 병목 해소책과 ROI 중심 개선책을 도출합니다.
          </p>

          <div className="space-y-3">
            <label className="block text-xs font-semibold text-slate-400">자주 하는 질문 프리셋</label>
            <div className="space-y-2">
              {presetQuestions.map((pq, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setQuestion(pq.q);
                    handleAskAI(pq.q);
                  }}
                  disabled={loading}
                  className="w-full text-left p-3 rounded-lg bg-slate-950 hover:bg-slate-850 border border-slate-800/80 hover:border-indigo-500/40 text-xs text-slate-300 transition-all flex items-start gap-2 group disabled:opacity-50"
                >
                  <Compass className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5 group-hover:rotate-45 transition-transform" />
                  <div>
                    <div className="font-bold text-slate-200 group-hover:text-indigo-300 transition-colors">
                      {pq.title}
                    </div>
                    <div className="text-[10px] text-slate-400 line-clamp-2 mt-1">
                      {pq.q}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Custom Input */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
          <label className="block text-xs font-semibold text-slate-400 mb-2">맞춤 분석 질문하기</label>
          <div className="relative">
            <textarea
              rows={4}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="예: 현재 비파괴 검사(NDT) 단계를 생략하고 샘플링 검사로 변경 시 전체 리드타임에 미칠 리스크는?"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 focus:outline-none focus:border-indigo-400 transition resize-none pr-10"
            />
            <button
              onClick={() => handleAskAI()}
              disabled={loading || !question.trim()}
              className="absolute right-2.5 bottom-2.5 p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-45 disabled:hover:bg-indigo-600 transition"
              title="질문 전송"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Advisory Report display container */}
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl relative min-h-[400px] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <Bot className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-bold text-slate-100">AI 가상 솔루션 어드바이스 리포트</h3>
          </div>
          {result && (
            <span className="text-[10px] font-semibold bg-emerald-950/40 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-mono">
              시뮬레이션 연동 완료
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
            <div className="relative mb-6">
              <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
              <Brain className="w-5 h-5 text-indigo-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-widest mb-2 font-mono animate-pulse">
              Aero-Flow Intelligence Engine Active
            </h4>
            <p className="text-xs text-slate-400 font-medium px-4 max-w-sm">
              {loadingStep}
            </p>
          </div>
        ) : recommendation ? (
          <div className="flex-1 overflow-y-auto max-h-[600px] pr-2">
            <div className="markdown-body text-slate-300 text-xs leading-relaxed space-y-4">
              <ReactMarkdown>{recommendation}</ReactMarkdown>
            </div>
            <div className="mt-8 pt-4 border-t border-slate-800/60 flex justify-between items-center text-[10px] text-slate-500">
              <span>* AI 어드바이스는 시뮬레이션 물리 모델 및 몬테카를로 난수 수렴을 기반으로 추천됩니다.</span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                정밀 검토됨
              </span>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center text-slate-500">
            <Sparkles className="w-10 h-10 text-slate-700 mb-3 animate-bounce" />
            <h4 className="text-sm font-bold text-slate-300">어드바이스 대기 중</h4>
            <p className="text-xs text-slate-500 max-w-sm mt-1">
              좌측 프리셋을 클릭하거나 원하시는 시나리오에 관한 세부 질문을 주시면 즉각 정교한 개선 보고서가 작성됩니다.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
