import React from "react";
import { Process, SimulationResult } from "../types";
import { 
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, Legend 
} from "recharts";
import { 
  Activity, AlertTriangle, ShieldCheck, HelpCircle, Info, TrendingUp, Sparkles, Flame 
} from "lucide-react";

interface DashboardProps {
  result: SimulationResult | null;
  processes: Process[];
}

export default function Dashboard({ result, processes }: DashboardProps) {
  if (!result) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center text-slate-400">
        <Activity className="w-12 h-12 text-slate-700 mx-auto mb-4 animate-pulse" />
        <h3 className="text-base font-bold text-slate-200 mb-1">시뮬레이션 대시보드가 비어 있습니다</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          'What-if 시뮬레이터' 탭에서 시뮬레이션을 가동하시면 한화에어로스페이스의 공정 분석 결과 및 정밀 차트가 이곳에 실시간으로 맵핑됩니다.
        </p>
      </div>
    );
  }

  // Prep data for the WIP Trend Chart
  const chartData = result.wipTimeline.map((totalWip, index) => {
    const item: any = {
      name: `${Math.round((index / (result.wipTimeline.length - 1)) * 100)}%`,
      total: totalWip,
    };

    // Add individual process wip histories
    result.processResults.forEach((pr) => {
      const history = pr.wipHistory;
      if (history && history[index] !== undefined) {
        item[pr.name.split(":")[1] || pr.name] = history[index];
      }
    });

    return item;
  });

  return (
    <div className="space-y-6">
      {/* 1. Core KPIs Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* LBE Balancing */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
          <div className="absolute right-0 bottom-0 translate-x-3 translate-y-3 opacity-5">
            <ShieldCheck className="w-24 h-24 text-cyan-400" />
          </div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Line Balancing Efficiency</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-cyan-400 font-mono">{result.lineBalancingEfficiency}%</span>
            <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-950/40 px-1.5 py-0.5 rounded border border-emerald-500/20">
              균형도
            </span>
          </div>
          <div className="mt-4 text-xs text-slate-400 leading-relaxed">
            {result.lineBalancingEfficiency >= 85 ? (
              <span className="text-emerald-400">★ 매우 양호.</span>
            ) : result.lineBalancingEfficiency >= 70 ? (
              <span className="text-amber-400">▲ 보통. 공정 튜닝으로 속도를 맞출 수 있습니다.</span>
            ) : (
              <span className="text-rose-400">■ 심각한 불균형. 사이클 타임 편차가 큽니다.</span>
            )}
            {" "}전체 생산 라인 속도 편차 균등 수준을 뜻합니다.
          </div>
        </div>

        {/* Throughput Yield */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">총 양품 생산량 (Throughput)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-emerald-400 font-mono">{result.throughput} EA</span>
            <span className="text-[10px] text-slate-400 font-mono">
              / {result.rawThroughput} 투입
            </span>
          </div>
          <div className="mt-4 text-xs text-slate-400 flex items-center justify-between">
            <span>품질 불량 발생률:</span>
            <span className="font-bold font-mono text-rose-400">
              {result.rawThroughput > 0 ? ((result.defectCount / result.rawThroughput) * 100).toFixed(1) : 0}%
            </span>
          </div>
          <div className="w-full bg-slate-950 rounded-full h-1.5 mt-2">
            <div 
              className="bg-emerald-400 h-1.5 rounded-full" 
              style={{ width: `${result.rawThroughput > 0 ? (result.throughput / result.rawThroughput) * 100 : 100}%` }}
            />
          </div>
        </div>

        {/* Avg Lead Time */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">E2E 평균 리드타임 (Lead Time)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-indigo-400 font-mono">{result.averageLeadTime}분</span>
          </div>
          <div className="mt-4 text-xs text-slate-400">
            부품이 첫 버퍼 투입 후 최종 출하까지 걸리는 평균 전이 소요시간입니다. 대기 지연이 클수록 리드타임이 비례 증폭됩니다.
          </div>
        </div>

        {/* Sensitivity & Error Margin */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg relative overflow-hidden">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">현장 민감도 오차율 (Actual vs Virtual)</span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-black text-amber-500 font-mono">±{result.varianceActualMargin}%</span>
          </div>
          <div className="mt-4 text-xs text-slate-400 flex justify-between">
            <span>몬테카를로 최저/최고 범위:</span>
            <span className="font-bold text-amber-400 font-mono">
              {result.sensitivityLower} ~ {result.sensitivityUpper} EA
            </span>
          </div>
          <p className="text-[9px] text-slate-500 mt-1.5">
            가상 결정론적 계획(Virtual)과 실제 변동 난수(Actual) 간의 누적 대기 지연 격차를 산출한 오차 신뢰 마진입니다.
          </p>
        </div>
      </div>

      {/* 2. Process Bottleneck Status Stack Heatmap (High Fidelity) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
        <h3 className="text-base font-bold text-slate-100 mb-4 flex items-center gap-2">
          <Flame className="w-5 h-5 text-rose-500 animate-pulse" />
          공정 상태별 리소스 소모 분석 (Utilization State Machine)
        </h3>
        <p className="text-xs text-slate-400 mb-6">
          각 공정이 가동 기간 동안 실제 가동되었는지, 하류 대기로 지연되었는지, 부품을 받지 못해 굶주렸는지(Starved) 정량적으로 표시합니다.
        </p>

        <div className="space-y-4">
          {result.processResults.map((pr) => {
            const isBottleneck = pr.id === result.bottleneckProcessId;
            return (
              <div key={pr.id} className="grid grid-cols-1 md:grid-cols-5 items-center gap-3 bg-slate-950/40 p-3.5 rounded-xl border border-slate-800/60">
                {/* Node Name Label */}
                <div className="col-span-1">
                  <div className="flex items-center gap-1.5">
                    {isBottleneck && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />
                    )}
                    <span className={`text-xs font-bold ${isBottleneck ? "text-rose-400" : "text-slate-300"}`}>
                      {pr.name.split(":")[0]}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5" title={pr.name}>
                    {pr.name.split(":")[1] || pr.name}
                  </div>
                </div>

                {/* Horizontal Stack Bar */}
                <div className="col-span-3">
                  <div className="w-full h-5 rounded-lg overflow-hidden flex font-mono text-[9px] font-bold text-white text-center">
                    {/* Running (Green/Cyan) */}
                    {pr.utilization > 0 && (
                      <div 
                        className="bg-emerald-500 flex items-center justify-center transition-all duration-500 hover:opacity-90"
                        style={{ width: `${pr.utilization}%` }}
                        title={`가동률: ${pr.utilization}%`}
                      >
                        {pr.utilization >= 12 && `${Math.round(pr.utilization)}% 가동`}
                      </div>
                    )}
                    {/* Blocked (Amber) */}
                    {pr.blockedTime > 0 && (
                      <div 
                        className="bg-amber-500 text-slate-950 flex items-center justify-center transition-all duration-500 hover:opacity-90"
                        style={{ width: `${pr.blockedTime}%` }}
                        title={`대기 정지(Blocked): ${pr.blockedTime}%`}
                      >
                        {pr.blockedTime >= 12 && `${Math.round(pr.blockedTime)}% 지연`}
                      </div>
                    )}
                    {/* Starved (Indigo) */}
                    {pr.starvedTime > 0 && (
                      <div 
                        className="bg-indigo-600 flex items-center justify-center transition-all duration-500 hover:opacity-90"
                        style={{ width: `${pr.starvedTime}%` }}
                        title={`원자재 대기(Starved): ${pr.starvedTime}%`}
                      >
                        {pr.starvedTime >= 12 && `${Math.round(pr.starvedTime)}% 대기`}
                      </div>
                    )}
                    {/* Maintenance / PM (Yellow) */}
                    {pr.maintenanceTime > 0 && (
                      <div 
                        className="bg-yellow-500 text-slate-950 flex items-center justify-center transition-all duration-500 hover:opacity-90"
                        style={{ width: `${pr.maintenanceTime}%` }}
                        title={`설비 정비: ${pr.maintenanceTime}%`}
                      >
                        {pr.maintenanceTime >= 10 && `정비`}
                      </div>
                    )}
                  </div>
                </div>

                {/* Final WIP & Scrap Stats */}
                <div className="col-span-1 text-right flex md:flex-col justify-between items-center md:items-end text-[10px] font-mono text-slate-400">
                  <div>
                    처리량: <span className="text-slate-100 font-bold">{pr.processedCount} EA</span>
                  </div>
                  <div>
                    불량/WIP: <span className="text-rose-400">{pr.defectCount}</span> / <span className="text-cyan-400">{pr.finalWip} EA</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend for Stack bar */}
        <div className="flex flex-wrap gap-4 mt-4 justify-center text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-emerald-500" />
            실제 공정 작동 (Utilization)
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-amber-500" />
            하류 버퍼 만재로 인한 가공 정지 (Blocked / 풍선효과)
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-indigo-600" />
            상류 부품 공급 공급처 지연 (Starved)
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-yellow-500" />
            정기 예방 점검 점검 (Maintenance)
          </span>
        </div>
      </div>

      {/* 3. Recharts WIP Trend Chart over time */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
        <h3 className="text-base font-bold text-slate-100 mb-1 flex items-center gap-1.5">
          <TrendingUp className="w-5 h-5 text-cyan-400" />
          공정 간 실시간 재고 적치 추이 (WIP Trend Curves)
        </h3>
        <p className="text-xs text-slate-400 mb-6">
          시뮬레이션 전 가동 기간 동안 쌓이는 공정별 적재 WIP(Work-in-Process) 추이입니다. 누적 급증 곡선이 나타나는 지점이 핵심 버틀넥 지점입니다.
        </p>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
              <YAxis stroke="#64748b" fontSize={10} label={{ value: "WIP 수량 (EA)", angle: -90, position: "insideLeft", fill: "#64748b", style: { textAnchor: "middle" } }} />
              <Tooltip 
                contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155", color: "#f8fafc" }} 
                itemStyle={{ fontSize: 11 }}
                labelStyle={{ fontSize: 11, fontWeight: "bold" }}
              />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="total" name="전체 라인 총 재고" stroke="#22d3ee" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
              
              {/* Dynamically draw first few processes to prevent legend overload */}
              {processes.slice(0, 5).map((p, idx) => {
                const shortName = p.name.split(":")[1] || p.name;
                const colors = ["#fbbf24", "#f87171", "#818cf8", "#34d399", "#a78bfa"];
                return (
                  <Line 
                    key={p.id} 
                    type="monotone" 
                    dataKey={shortName.trim()} 
                    stroke={colors[idx % colors.length]} 
                    strokeWidth={1.5} 
                    dot={false} 
                  />
                );
              })}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
