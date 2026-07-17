import React, { useState } from "react";
import { Process } from "../types";
import { 
  Settings, Plus, Trash2, ArrowRight, Clock, Percent, AlertTriangle, 
  User, ShieldCheck, Thermometer, Hammer, DollarSign, Activity 
} from "lucide-react";

interface FlowMappingProps {
  processes: Process[];
  onUpdateProcesses: (updated: Process[]) => void;
  onReset: () => void;
}

export default function FlowMapping({ processes, onUpdateProcesses, onReset }: FlowMappingProps) {
  const [selectedProcessId, setSelectedProcessId] = useState<string | null>(processes[0]?.id || null);

  const selectedProcess = processes.find((p) => p.id === selectedProcessId) || processes[0];

  const handleUpdateProcessField = (id: string, field: keyof Process, value: any) => {
    const updated = processes.map((p) => {
      if (p.id === id) {
        return { ...p, [field]: value };
      }
      return p;
    });
    onUpdateProcesses(updated);
  };

  const handleAddProcess = () => {
    const newSeq = processes.length + 1;
    const newProcess: Process = {
      id: `p_${Date.now()}`,
      name: `공정 ${newSeq}: 신규 추가 공정`,
      sequence: newSeq,
      taktTime: 15,
      availability: 90,
      defectRate: 1.0,
      bufferCapacity: 10,
      operatorSkill: "medium",
      maintenanceInterval: 480,
      maintenanceDuration: 15,
      coolingRequired: false,
      coolingDuration: 0,
      costToImprove: 5000,
    };
    onUpdateProcesses([...processes, newProcess]);
    setSelectedProcessId(newProcess.id);
  };

  const handleDeleteProcess = (id: string) => {
    if (processes.length <= 2) {
      alert("공정은 최소 2개 이상 유지되어야 원활한 상관관계 시뮬레이션이 가능합니다.");
      return;
    }
    const filtered = processes.filter((p) => p.id !== id);
    // Recalculate sequence numbers
    const updated = filtered.map((p, idx) => ({ ...p, sequence: idx + 1 }));
    onUpdateProcesses(updated);
    setSelectedProcessId(updated[0]?.id || null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Sequence & Flow Mapping Diagram */}
      <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Activity className="w-5 h-5 text-cyan-400 animate-pulse" />
              E2E 공정 상관관계 맵핑 (Process Sequence)
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              각 단계별 공정을 선택하여 파라미터(Takt Time, 불량률 등)를 정밀 조정하세요.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={onReset}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition"
            >
              초기 프리셋 복구
            </button>
            <button
              onClick={handleAddProcess}
              className="px-3 py-1.5 text-xs font-medium text-slate-900 bg-cyan-400 hover:bg-cyan-300 rounded-lg flex items-center gap-1 transition shadow-lg shadow-cyan-400/20"
            >
              <Plus className="w-3.5 h-3.5" />
              공정 추가
            </button>
          </div>
        </div>

        {/* E2E Horizontal Flow Visualizer */}
        <div className="overflow-x-auto pb-4 mb-8">
          <div className="flex items-center min-w-[700px] p-2 bg-slate-950/50 rounded-xl border border-slate-800/60">
            {processes
              .sort((a, b) => a.sequence - b.sequence)
              .map((p, idx) => {
                const isSelected = p.id === selectedProcessId;
                return (
                  <React.Fragment key={p.id}>
                    {/* Process Node */}
                    <div
                      onClick={() => setSelectedProcessId(p.id)}
                      className={`relative flex-1 cursor-pointer p-4 rounded-xl border transition-all duration-300 ${
                        isSelected
                          ? "bg-slate-800 border-cyan-400 shadow-lg shadow-cyan-500/10 translate-y-[-2px]"
                          : "bg-slate-900/80 border-slate-800 hover:border-slate-700 hover:bg-slate-800/40"
                      }`}
                    >
                      {/* Seq Tag */}
                      <span className={`absolute -top-2 -left-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        isSelected ? "bg-cyan-400 text-slate-950" : "bg-slate-800 text-slate-400 border border-slate-700"
                      }`}>
                        {p.sequence}
                      </span>

                      <div className="mt-1">
                        <div className="font-semibold text-xs text-slate-100 truncate" title={p.name}>
                          {p.name.split(":")[1] || p.name}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 mt-3 text-[10px] text-slate-400 font-mono">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-cyan-400" />
                            {p.taktTime}m
                          </div>
                          <div className="flex items-center gap-1">
                            <Percent className="w-3 h-3 text-amber-400" />
                            {p.availability}%
                          </div>
                          <div className="flex items-center gap-1 col-span-2 truncate">
                            <AlertTriangle className="w-3 h-3 text-rose-400" />
                            불량: {p.defectRate}% (버퍼:{p.bufferCapacity})
                          </div>
                        </div>
                      </div>

                      {/* Spark Decorator */}
                      {isSelected && (
                        <div className="absolute right-2 top-2 w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping" />
                      )}
                    </div>

                    {/* Flow Connector Arrow */}
                    {idx < processes.length - 1 && (
                      <div className="flex flex-col items-center justify-center px-2 text-slate-600">
                        <ArrowRight className="w-4 h-4 text-slate-500 animate-pulse" />
                        <span className="text-[9px] font-bold text-slate-500 font-mono mt-0.5">
                          WIP≤{p.bufferCapacity}
                        </span>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
          </div>
        </div>

        {/* Mini Legend */}
        <div className="flex flex-wrap gap-4 text-xs text-slate-400 bg-slate-950/40 p-3 rounded-lg border border-slate-800/80">
          <span className="flex items-center gap-1.5 font-semibold">
            <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block" />
            Takt Time: 표준 처리 소요 시간
          </span>
          <span className="flex items-center gap-1.5 font-semibold">
            <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
            가동률: 예기치 못한 설비 정지 등 유휴 변수
          </span>
          <span className="flex items-center gap-1.5 font-semibold">
            <span className="w-2 h-2 rounded-full bg-rose-400 inline-block" />
            불량률: 품질 검사에서 리젝되는 파스 비율
          </span>
        </div>
      </div>

      {/* Selected Process Detail Editor */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl relative overflow-hidden">
        {selectedProcess ? (
          <div>
            <div className="flex justify-between items-start mb-5 border-b border-slate-800 pb-4">
              <div>
                <span className="text-[10px] font-bold bg-cyan-400/10 text-cyan-400 border border-cyan-400/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                  Stage {selectedProcess.sequence} Parameter
                </span>
                <h4 className="text-base font-bold text-slate-100 mt-1 truncate max-w-[180px]">
                  {selectedProcess.name}
                </h4>
              </div>
              <button
                onClick={() => handleDeleteProcess(selectedProcess.id)}
                className="text-slate-400 hover:text-rose-400 p-1.5 hover:bg-slate-800 rounded-lg transition"
                title="공정 삭제"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Process Name Input */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">공정명 수정</label>
                <input
                  type="text"
                  value={selectedProcess.name}
                  onChange={(e) => handleUpdateProcessField(selectedProcess.id, "name", e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Takt Time */}
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" />
                    Takt Time (분)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={selectedProcess.taktTime}
                    onChange={(e) => handleUpdateProcessField(selectedProcess.id, "taktTime", Math.max(1, parseInt(e.target.value) || 0))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-400 transition"
                  />
                </div>

                {/* Buffer Capacity */}
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    WIP 버퍼 허용치
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={selectedProcess.bufferCapacity}
                    onChange={(e) => handleUpdateProcessField(selectedProcess.id, "bufferCapacity", Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-400 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Operating Rate / Availability */}
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1">
                    <Percent className="w-3.5 h-3.5 text-emerald-400" />
                    설비 가동률 (%)
                  </label>
                  <input
                    type="number"
                    min="10"
                    max="100"
                    value={selectedProcess.availability}
                    onChange={(e) => handleUpdateProcessField(selectedProcess.id, "availability", Math.min(100, Math.max(10, parseInt(e.target.value) || 0)))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-400 transition"
                  />
                </div>

                {/* Defect Rate */}
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-rose-400" />
                    공정 불량률 (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.1"
                    value={selectedProcess.defectRate}
                    onChange={(e) => handleUpdateProcessField(selectedProcess.id, "defectRate", Math.min(50, Math.max(0, parseFloat(e.target.value) || 0)))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-400 transition"
                  />
                </div>
              </div>

              {/* Operator Skill Selection */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-indigo-400" />
                  작업자 숙련도 (Skill Level)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {["low", "medium", "high"].map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => handleUpdateProcessField(selectedProcess.id, "operatorSkill", skill)}
                      className={`py-1.5 text-xs font-medium rounded-lg border uppercase transition ${
                        selectedProcess.operatorSkill === skill
                          ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/15"
                          : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      {skill === "high" ? "고숙련 (Takt -10%)" : skill === "medium" ? "일반" : "신입 (Takt +15%)"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cooling Constraints */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300 flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5 text-blue-400" />
                    품질 필수 대기 시간 (Cooling)
                  </span>
                  <input
                    type="checkbox"
                    checked={selectedProcess.coolingRequired}
                    onChange={(e) => handleUpdateProcessField(selectedProcess.id, "coolingRequired", e.target.checked)}
                    className="rounded text-cyan-400 focus:ring-0 w-4 h-4 bg-slate-900 border-slate-800"
                  />
                </div>
                {selectedProcess.coolingRequired && (
                  <div className="mt-3">
                    <label className="block text-[10px] font-medium text-slate-400 mb-1">대기 시간 (분)</label>
                    <input
                      type="number"
                      min="1"
                      value={selectedProcess.coolingDuration}
                      onChange={(e) => handleUpdateProcessField(selectedProcess.id, "coolingDuration", Math.max(1, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-400 transition"
                    />
                  </div>
                )}
              </div>

              {/* Planned Maintenance DownTime */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                <div className="flex items-center gap-1.5 mb-2.5 text-xs font-medium text-slate-300">
                  <Hammer className="w-3.5 h-3.5 text-yellow-500" />
                  예방적 설비 정비 점검 (PM)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-medium text-slate-400 mb-1">점검 주기 (분)</label>
                    <input
                      type="number"
                      min="0"
                      value={selectedProcess.maintenanceInterval}
                      onChange={(e) => handleUpdateProcessField(selectedProcess.id, "maintenanceInterval", Math.max(0, parseInt(e.target.value) || 0))}
                      placeholder="0 이면 정비 없음"
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-slate-400 mb-1">정비 소요 시간 (분)</label>
                    <input
                      type="number"
                      min="0"
                      value={selectedProcess.maintenanceDuration}
                      onChange={(e) => handleUpdateProcessField(selectedProcess.id, "maintenanceDuration", Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Cost to Improve Takt Time */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-xs">
                <span className="text-slate-400 flex items-center gap-1">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                  자동화 설비 투자 비용 (20% 개선시)
                </span>
                <div className="flex items-center gap-1 font-mono font-bold text-emerald-400">
                  <input
                    type="number"
                    min="100"
                    value={selectedProcess.costToImprove}
                    onChange={(e) => handleUpdateProcessField(selectedProcess.id, "costToImprove", Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-20 bg-slate-950 border border-slate-800 rounded px-1.5 py-1 text-right text-xs text-emerald-400 focus:outline-none"
                  />
                  만원
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 text-xs py-20">
            <Settings className="w-8 h-8 text-slate-600 mb-2 animate-spin-slow" />
            공정을 선택해 세부 조정하세요.
          </div>
        )}
      </div>
    </div>
  );
}
