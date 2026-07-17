export interface Process {
  id: string;
  name: string;
  sequence: number; // Order in the production line
  taktTime: number; // Standard Cycle Time in minutes
  availability: number; // Operating rate (0 - 100%)
  defectRate: number; // Process defect rate (0 - 100%)
  bufferCapacity: number; // Max queue size before blocking
  operatorSkill: "low" | "medium" | "high"; // Skill level multiplier
  maintenanceInterval: number; // In minutes, 0 means none
  maintenanceDuration: number; // In minutes
  coolingRequired: boolean; // Does it require cooling/waiting time?
  coolingDuration: number; // Cooling time in minutes
  costToImprove: number; // Cost to reduce standard taktTime by 20% (KRW / 10,000₩)
}

export interface SimulationConfig {
  durationHours: number; // Simulation length in hours (e.g. 8, 24, 168)
  variancePercent: number; // Variability in cycle times (e.g., 10%) for Monte Carlo
  runCount: number; // Number of Monte Carlo iterations for Sensitivity Analysis
  hourlyOutputValue: number; // Value generated per final part (KRW / 10,000₩)
  totalAvailableLabor: number; // Number of workers shared
}

export interface ProcessResult {
  id: string;
  name: string;
  utilization: number; // Actual runtime / total simulation time
  blockedTime: number; // Percentage of time blocked because downstream buffer was full
  starvedTime: number; // Percentage of time starved waiting for upstream parts
  maintenanceTime: number; // Percentage of time under maintenance
  coolingTime: number; // Percentage of time cooling
  processedCount: number;
  defectCount: number;
  finalWip: number; // Leftover WIP in buffer
  wipHistory: number[]; // WIP count sampled over time
}

export interface SimulationResult {
  throughput: number; // Final good parts produced
  rawThroughput: number; // Total parts entering final stage
  defectCount: number; // Total defective items rejected
  averageLeadTime: number; // End-to-End Lead Time in minutes
  lineBalancingEfficiency: number; // Balancing Score (0 - 100%)
  bottleneckProcessId: string; // ID of primary bottleneck
  processResults: ProcessResult[];
  wipTimeline: number[]; // Samples of total WIP in the entire line
  sensitivityLower: number; // 10th percentile throughput
  sensitivityUpper: number; // 90th percentile throughput
  varianceActualMargin: number; // Calculated discrepancy margin
  roiPaybackYears: number; // Estimated payback time in years
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  processes: Process[];
}

export const PRESET_PROCESSES: Process[] = [
  {
    id: "p1",
    name: "원소재 정밀 가공 (Machining)",
    sequence: 1,
    taktTime: 12,
    availability: 95,
    defectRate: 1.5,
    bufferCapacity: 15,
    operatorSkill: "high",
    maintenanceInterval: 480, // Every 8 hours
    maintenanceDuration: 15,
    coolingRequired: false,
    coolingDuration: 0,
    costToImprove: 8000, // 8천만원
  },
  {
    id: "p2",
    name: "진공 특수 열처리 (Heat Treatment)",
    sequence: 2,
    taktTime: 18,
    availability: 88,
    defectRate: 0.5,
    bufferCapacity: 8,
    operatorSkill: "medium",
    maintenanceInterval: 1440, // Every 24 hours
    maintenanceDuration: 60,
    coolingRequired: true,
    coolingDuration: 25, // cooling time
    costToImprove: 15000, // 1억 5천만원
  },
  {
    id: "p3",
    name: "레이저 초정밀 용접 (Welding)",
    sequence: 3,
    taktTime: 14,
    availability: 92,
    defectRate: 2.0,
    bufferCapacity: 12,
    operatorSkill: "high",
    maintenanceInterval: 720,
    maintenanceDuration: 20,
    coolingRequired: false,
    coolingDuration: 0,
    costToImprove: 9500, // 9천 5백만원
  },
  {
    id: "p4",
    name: "형광침투 비파괴 검사 (NDT/FPI)",
    sequence: 4,
    taktTime: 10,
    availability: 98,
    defectRate: 0.2,
    bufferCapacity: 20,
    operatorSkill: "high",
    maintenanceInterval: 0,
    maintenanceDuration: 0,
    coolingRequired: true,
    coolingDuration: 10,
    costToImprove: 6000, // 6천만원
  },
  {
    id: "p5",
    name: "최종 치수 측정 및 조립 (Inspection & Assembly)",
    sequence: 5,
    taktTime: 15,
    availability: 90,
    defectRate: 1.0,
    bufferCapacity: 10,
    operatorSkill: "medium",
    maintenanceInterval: 480,
    maintenanceDuration: 10,
    coolingRequired: false,
    coolingDuration: 0,
    costToImprove: 7000, // 7천만원
  },
];
