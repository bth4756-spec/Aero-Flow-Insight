import { useState, useEffect } from "react";
import { 
  Process, SimulationConfig, SimulationResult, PRESET_PROCESSES 
} from "./types";
import { runSimulation } from "./utils/simulatorEngine";
import FlowMapping from "./components/FlowMapping";
import WhatIfSimulator from "./components/WhatIfSimulator";
import Dashboard from "./components/Dashboard";
import AiAdvisor from "./components/AiAdvisor";
import { 
  Activity, BarChart3, Brain, Workflow, ShieldAlert, Cpu, Settings, 
  HelpCircle, RefreshCw, Layers 
} from "lucide-react";

export default function App() {
  const [activeTab, setActiveTab] = useState<"mapping" | "simulator" | "dashboard" | "ai">("mapping");
  
  // Global Processes State loaded from Preset
  const [processes, setProcesses] = useState<Process[]>(() => {
    const saved = localStorage.getItem("aeroflow_processes");
    return saved ? JSON.parse(saved) : [...PRESET_PROCESSES];
  });

  // Global Simulator Configuration
  const [config, setConfig] = useState<SimulationConfig>({
    durationHours: 24, // 24 hours standard
    variancePercent: 10, // ±10% Monte Carlo cycle time variance
    runCount: 20, // Run Monte Carlo 20 times for sensitive statistics
    hourlyOutputValue: 150, // 150만원 gross engine/turbine part value
    totalAvailableLabor: 10,
  });

  // Simulation Results
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Sync with LocalStorage
  useEffect(() => {
    localStorage.setItem("aeroflow_processes", JSON.stringify(processes));
  }, [processes]);

  // Run simulation automatically on startup to populate initial graphs and stats
  useEffect(() => {
    handleTriggerSimulation();
  }, []);

  const handleTriggerSimulation = () => {
    setIsSimulating(true);
    // Add brief timeout for immersive visual feeling
    setTimeout(() => {
      const res = runSimulation(processes, config);
      setSimulationResult(res);
      setIsSimulating(false);
    }, 400);
  };

  const handleResetPreset = () => {
    if (confirm("공정 설정을 최초 오리지널 프리셋으로 복구하시겠습니까?")) {
      setProcesses([...PRESET_PROCESSES]);
      localStorage.removeItem("aeroflow_processes");
    }
  };

  // Find active bottleneck name for header alert
  const bottleneckProcess = processes.find(p => p.id === simulationResult?.bottleneckProcessId);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/20 selection:text-cyan-400">
      
      {/* 1. Global Navigation Top Header */}
      <header className="border-b border-slate-900 bg-slate-900/40 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        
        {/* Branding & Subtitle */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-cyan-400 to-indigo-600 rounded-xl shadow-lg shadow-cyan-500/10">
            <Cpu className="w-6 h-6 text-slate-950 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black tracking-tight bg-gradient-to-r from-slate-100 via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Aero-Flow Insight
              </h1>
              <span className="text-[9px] font-bold bg-cyan-400/10 text-cyan-400 border border-cyan-400/20 px-1.5 py-0.5 rounded uppercase font-mono tracking-wider">
                v1.2 Active
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">
              한화에어로스페이스 생산공정 최적화 및 병목 시뮬레이터
            </p>
          </div>
        </div>

        {/* Global Bottleneck Header Notification & Realtime HUD */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {simulationResult && bottleneckProcess && (
            <div className="flex items-center gap-2 bg-rose-950/30 border border-rose-500/20 px-3 py-1.5 rounded-lg text-xs">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 animate-pulse" />
              <div className="text-slate-300">
                실시간 집중 병목: <span className="font-bold text-rose-400">{bottleneckProcess.name.split(":")[1] || bottleneckProcess.name}</span>
              </div>
            </div>
          )}

          <button
            onClick={handleTriggerSimulation}
            disabled={isSimulating}
            className="text-xs font-semibold px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg flex items-center gap-1.5 transition ml-auto md:ml-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSimulating ? "animate-spin" : ""}`} />
            재시뮬레이션
          </button>
        </div>
      </header>

      {/* 2. Sub-Header Segment Tab Navigation */}
      <div className="border-b border-slate-900 bg-slate-900/20 px-6 py-2.5 flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab("mapping")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === "mapping"
              ? "bg-slate-800 text-cyan-400 shadow-md border-b-2 border-cyan-400"
              : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
          }`}
          id="tab-mapping"
        >
          <Workflow className="w-4 h-4" />
          공정 상관관계 모델링
        </button>

        <button
          onClick={() => setActiveTab("simulator")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === "simulator"
              ? "bg-slate-800 text-cyan-400 shadow-md border-b-2 border-cyan-400"
              : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
          }`}
          id="tab-simulator"
        >
          <Layers className="w-4 h-4" />
          'What-If' 시뮬레이션
        </button>

        <button
          onClick={() => setActiveTab("dashboard")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === "dashboard"
              ? "bg-slate-800 text-cyan-400 shadow-md border-b-2 border-cyan-400"
              : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
          }`}
          id="tab-dashboard"
        >
          <BarChart3 className="w-4 h-4" />
          전역적 효율성 대시보드
        </button>

        <button
          onClick={() => setActiveTab("ai")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            activeTab === "ai"
              ? "bg-slate-800 text-cyan-400 shadow-md border-b-2 border-cyan-400"
              : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
          }`}
          id="tab-ai"
        >
          <Brain className="w-4 h-4" />
          AI 공정 최적화 어드바이저
        </button>
      </div>

      {/* 3. Main Stage Content View Area */}
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
        {activeTab === "mapping" && (
          <div className="space-y-6">
            <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Settings className="w-5 h-5 text-cyan-400" />
                항공우주 엔진 생산라인 공정 기본 맵핑
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                한화에어로스페이스 가스터빈 엔진 핵심 부품 가공 라인의 선후 단계를 매핑합니다. 
                각 공정을 마우스로 선택하여 Takt Time, 설비 가동 가용률, 공정 불량 마진 및 쿨링 대기 제약을 자유롭게 설계할 수 있습니다.
              </p>
            </div>

            <FlowMapping 
              processes={processes} 
              onUpdateProcesses={setProcesses} 
              onReset={handleResetPreset} 
            />
          </div>
        )}

        {activeTab === "simulator" && (
          <div className="space-y-6">
            <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Activity className="w-5 h-5 text-indigo-400" />
                'What-If' 가상 개선 시뮬레이션 환경
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                로봇 정밀 자동화 도입, 혹은 엔지니어의 숙련도 교육 등에 따른 예측 Throughput(생산처리량)과 평균 Lead Time을 비교 연산합니다. 
                몬테카를로 임의 난수를 적용하여 현장 실사와 가상의 편차 격차를 사전에 리스크로 고지합니다.
              </p>
            </div>

            <WhatIfSimulator
              config={config}
              onUpdateConfig={setConfig}
              processes={processes}
              onUpdateProcesses={setProcesses}
              onRunSimulation={handleTriggerSimulation}
              isRunning={isSimulating}
              baselineResult={simulationResult}
              activeScenarioName="Baseline 개선 가상안"
            />
          </div>
        )}

        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-emerald-400" />
                전역적 생산 라인 밸런싱 대시보드
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                단일 국소 장비 속도 증대가 아닌 전체 가동 주기 흐름을 히트맵으로 시각화합니다. 
                공정 사이에 쌓이는 재고(WIP) 예측 누적 곡선을 참고하여 어느 병목 구간에서 병체 현상(풍선 효과)이 극단화되는지 분석하세요.
              </p>
            </div>

            <Dashboard 
              result={simulationResult} 
              processes={processes} 
            />
          </div>
        )}

        {activeTab === "ai" && (
          <div className="space-y-6">
            <div className="bg-slate-900/40 border border-slate-800/80 rounded-xl p-5">
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Brain className="w-5 h-5 text-violet-400" />
                AI 가상 생산공정 최적화 시나리오 리포팅
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                현재 라인 벨런싱 조건과 시뮬레이션 산출 데이터를 Gemini 3.5-flash AI 엔진에 연동하여 한화에어로스페이스 주니어 사원이 바로 현업 보고서로 활용 가능한 고품격 최적화 대안 리포트를 작성합니다.
              </p>
            </div>

            <AiAdvisor 
              processes={processes} 
              config={config} 
              result={simulationResult} 
            />
          </div>
        )}
      </main>

      {/* 4. Humble, Human Footer Accent */}
      <footer className="border-t border-slate-900 bg-slate-950 px-6 py-6 mt-12 text-center text-slate-500 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-3">
          <p>© 2026 Aero-Flow Insight. 한화에어로스페이스 생산기술/생산관리 전용 시뮬레이션 시스템.</p>
          <div className="flex gap-4">
            <span className="hover:text-slate-300 cursor-help flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" />
              도움말 및 MES 연동 가이드
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
