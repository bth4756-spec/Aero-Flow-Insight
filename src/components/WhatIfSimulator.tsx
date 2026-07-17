import React from "react";
import { Process, SimulationConfig, SimulationResult } from "../types";
import { 
  Play, RotateCcw, HelpCircle, Check, ArrowRight, TrendingUp, 
  Clock, Award, DollarSign, RefreshCw, BarChart2, ShieldAlert
} from "lucide-react";

interface WhatIfSimulatorProps {
  config: SimulationConfig;
  onUpdateConfig: (updated: SimulationConfig) => void;
  processes: Process[];
  onUpdateProcesses: (updated: Process[]) => void;
  onRunSimulation: () => void;
  isRunning: boolean;
  baselineResult: SimulationResult | null;
  activeScenarioName: string;
}

export default function WhatIfSimulator({
  config,
  onUpdateConfig,
  processes,
  onUpdateProcesses,
  onRunSimulation,
  isRunning,
  baselineResult,
  activeScenarioName,
}: WhatIfSimulatorProps) {

  const handleUpdateField = (field: keyof SimulationConfig, value: any) => {
    onUpdateConfig({ ...config, [field]: value });
  };

  // Quick optimization preset functions to make the simulator fun!
  const applyAutomationPreset = () => {
    // Automate Machining and Welding by reducing taktTime by 25% but adding investment cost
    const updated = processes.map((p) => {
      if (p.id === "p1") return { ...p, taktTime: 9 }; // was 12
      if (p.id === "p3") return { ...p, taktTime: 10 }; // was 14
      return p;
    });
    onUpdateProcesses(updated);
  };

  const applyLaborSkillPreset = () => {
    // Training/Skilled staff: set operator skills to "high"
    const updated = processes.map((p) => ({ ...p, operatorSkill: "high" as const }));
    onUpdateProcesses(updated);
  };

  const applyBufferBalancingPreset = () => {
    // Maximize buffer bottlenecks: double capacity on heat treatment and inspection
    const updated = processes.map((p) => {
      if (p.id === "p2") return { ...p, bufferCapacity: 16 }; // was 8
      if (p.id === "p5") return { ...p, bufferCapacity: 20 }; // was 10
      return p;
    });
    onUpdateProcesses(updated);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Simulation Controllers & Parameters */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl lg:col-span-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-4 border-b border-slate-800 pb-3">
            <BarChart2 className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-slate-100">시뮬레이션 전역 설정</h3>
          </div>

          <div className="space-y-4">
            {/* Run Duration */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 flex justify-between">
                <span>시뮬레이션 가동 시간</span>
                <span className="text-cyan-400 font-mono font-bold">{config.durationHours}시간 ({config.durationHours * 60}분)</span>
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[8, 24, 48, 168].map((hours) => (
                  <button
                    key={hours}
                    type="button"
                    onClick={() => handleUpdateField("durationHours", hours)}
                    className={`py-1 text-xs font-mono font-semibold rounded border transition ${
                      config.durationHours === hours
                        ? "bg-cyan-500 border-cyan-400 text-slate-950"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    {hours === 8 ? "8h (교대)" : hours === 24 ? "1일" : hours === 48 ? "2일" : "1주"}
                  </button>
                ))}
              </div>
            </div>

            {/* Monte Carlo Variance */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 flex justify-between">
                <span>공정 주기 변동성 (Variance)</span>
                <span className="text-amber-400 font-mono font-bold">±{config.variancePercent}%</span>
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[0, 5, 10, 20].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => handleUpdateField("variancePercent", v)}
                    className={`py-1 text-xs font-mono font-semibold rounded border transition ${
                      config.variancePercent === v
                        ? "bg-amber-500 border-amber-400 text-slate-950"
                        : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                    }`}
                  >
                    {v === 0 ? "정밀(0%)" : `${v}%`}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 mt-1.5">
                몬테카를로 기법을 적용할 공정 주기 변동 한계치입니다. 높을수록 물류 병목 대기가 증폭됩니다.
              </p>
            </div>

            {/* Value per piece */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5 flex justify-between">
                <span>완제품 개당 부가가치</span>
                <span className="text-emerald-400 font-mono font-bold">{config.hourlyOutputValue} 만원</span>
              </label>
              <input
                type="range"
                min="50"
                max="500"
                step="10"
                value={config.hourlyOutputValue}
                onChange={(e) => handleUpdateField("hourlyOutputValue", parseInt(e.target.value))}
                className="w-full accent-cyan-400"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-0.5">
                <span>50만</span>
                <span>250만</span>
                <span>500만</span>
              </div>
            </div>

            {/* Monte Carlo runCount */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                몬테카를로 반복 횟수 (민감도 측정)
              </label>
              <select
                value={config.runCount}
                onChange={(e) => handleUpdateField("runCount", parseInt(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-cyan-400"
              >
                <option value={10}>10회 (빠른 시뮬레이션)</option>
                <option value={20}>20회 (보통)</option>
                <option value={50}>50회 (고신뢰 분석)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-8 pt-4 border-t border-slate-800/60">
          <button
            onClick={onRunSimulation}
            disabled={isRunning}
            className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition shadow-lg ${
              isRunning
                ? "bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed"
                : "bg-cyan-400 hover:bg-cyan-300 text-slate-950 shadow-cyan-400/10 cursor-pointer"
            }`}
          >
            {isRunning ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                시뮬레이션 엔진 연산 중...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                Aero-Flow 시뮬레이션 가동
              </>
            )}
          </button>
        </div>
      </div>

      {/* Side-by-side What-If Scenario Compare Sandbox */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl lg:col-span-2 relative">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-100 flex items-center gap-1.5">
              <TrendingUp className="w-5 h-5 text-indigo-400" />
              What-if 가상 개선 시나리오 샌드박스
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              몇 가지 최적화 프리셋을 적용해보고, 전체 리드타임과 처리량 변화를 실시간 벤치마킹하세요.
            </p>
          </div>
        </div>

        {/* Fast Action Presets */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6 bg-slate-950/40 p-4 rounded-xl border border-slate-800/80">
          <button
            onClick={applyAutomationPreset}
            className="p-3 text-left bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded-lg group transition"
          >
            <div className="text-xs font-bold text-cyan-400 group-hover:text-cyan-300">
              ⚡ 로봇 정밀 자동화 도입
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              가공 및 용접 공정의 표준 Takt Time을 약 25% 급격히 감축시킵니다.
            </p>
          </button>

          <button
            onClick={applyLaborSkillPreset}
            className="p-3 text-left bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded-lg group transition"
          >
            <div className="text-xs font-bold text-indigo-400 group-hover:text-indigo-300">
              👥 엔지니어 특별 정예화
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              모든 라인의 숙련도를 최고 등급(High)으로 상향하여 효율을 높입니다.
            </p>
          </button>

          <button
            onClick={applyBufferBalancingPreset}
            className="p-3 text-left bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded-lg group transition"
          >
            <div className="text-xs font-bold text-amber-400 group-hover:text-amber-300">
              📦 병목 구간 버퍼 확장
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              열처리 및 최종조립 버퍼 용량을 늘려 공정간 풍선 효과를 완충합니다.
            </p>
          </button>
        </div>

        {/* Real-time What-If Simulation Comparer View */}
        <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/20">
          <div className="grid grid-cols-2 bg-slate-950/60 p-3 border-b border-slate-800 text-xs font-semibold text-slate-300">
            <div>현재 라인 구성 ({activeScenarioName})</div>
            <div className="text-right border-l border-slate-800 pl-3">시뮬레이터 예측 성능</div>
          </div>

          <div className="p-4 space-y-4">
            {baselineResult ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Left: Input stats */}
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-800/40">
                    <span className="text-slate-400">총 스테이지 수:</span>
                    <span className="font-bold text-slate-200">{processes.length}개</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800/40">
                    <span className="text-slate-400">최대 정비 점검 지연:</span>
                    <span className="font-bold text-slate-200">
                      {processes.some(p => p.maintenanceInterval > 0) ? "정기 점검 활성" : "없음"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800/40">
                    <span className="text-slate-400">쿨링 제약공정 수:</span>
                    <span className="font-bold text-slate-200">
                      {processes.filter(p => p.coolingRequired).length}개 스테이지
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800/40">
                    <span className="text-slate-400">전체 공정 주기합(Sum Takt):</span>
                    <span className="font-bold text-slate-200">
                      {processes.reduce((acc, p) => acc + p.taktTime, 0)}분
                    </span>
                  </div>
                </div>

                {/* Right: Output stats */}
                <div className="grid grid-cols-2 gap-2 bg-slate-950/40 p-3 rounded-lg border border-slate-800/60">
                  <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/40 flex flex-col justify-between">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3 text-cyan-400" />
                      최종 산출물
                    </span>
                    <div className="text-base font-black text-cyan-400 font-mono mt-1">
                      {baselineResult.throughput} <span className="text-[10px] text-slate-500 font-sans">pieces</span>
                    </div>
                  </div>

                  <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/40 flex flex-col justify-between">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-indigo-400" />
                      평균 리드타임
                    </span>
                    <div className="text-base font-black text-indigo-400 font-mono mt-1">
                      {baselineResult.averageLeadTime} <span className="text-[10px] text-slate-500 font-sans">분</span>
                    </div>
                  </div>

                  <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/40 flex flex-col justify-between">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Award className="w-3 h-3 text-amber-400" />
                      공정 균형도
                    </span>
                    <div className="text-base font-black text-amber-400 font-mono mt-1">
                      {baselineResult.lineBalancingEfficiency}%
                    </div>
                  </div>

                  <div className="bg-slate-900/60 p-2.5 rounded-lg border border-slate-800/40 flex flex-col justify-between">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3 text-rose-400" />
                      병목 초점
                    </span>
                    <div className="text-xs font-bold text-rose-400 truncate mt-1">
                      {processes.find(p => p.id === baselineResult.bottleneckProcessId)?.name.split(":")[1]?.trim() || "N/A"}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500 text-xs">
                시뮬레이션 가동 버튼을 누르시면 예측 성능 결과 데이터가 로드됩니다.
              </div>
            )}
          </div>
        </div>

        {/* ROI Note */}
        {baselineResult && baselineResult.roiPaybackYears > 0 && (
          <div className="mt-4 flex items-center gap-3 bg-emerald-950/20 border border-emerald-500/20 p-3 rounded-xl">
            <DollarSign className="w-6 h-6 text-emerald-400 shrink-0" />
            <div className="text-xs">
              <span className="font-bold text-emerald-400">투자 회수 기간(ROI Payback):</span> 현재 커스텀 셋업으로 인한 연간 생산 가치 증가 대비 투자 비용 회수 소요 기간은 약 <span className="font-bold text-emerald-400 font-mono">{baselineResult.roiPaybackYears}년</span>으로 산출됩니다.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
