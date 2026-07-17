import { Process, SimulationConfig, SimulationResult, ProcessResult } from "../types";

/**
 * Runs a single discrete-time simulation run over the specified hours (in 1-minute ticks)
 */
export function runSingleSimulation(
  processes: Process[],
  config: SimulationConfig,
  applyRandomness: boolean = true
): {
  throughput: number;
  defectCount: number;
  averageLeadTime: number;
  processResults: ProcessResult[];
  wipTimeline: number[];
} {
  const totalMinutes = config.durationHours * 60;
  const numSteps = Math.min(totalMinutes, 10080); // Clamp sample steps to prevent huge memory usage (max 1 week)

  // Initialize process states
  const sortedProcesses = [...processes].sort((a, b) => a.sequence - b.sequence);
  const states = sortedProcesses.map((p) => {
    // Operator skill factor: high = -10% cycle time, medium = 0%, low = +15% cycle time
    let skillFactor = 1.0;
    if (p.operatorSkill === "high") skillFactor = 0.9;
    if (p.operatorSkill === "low") skillFactor = 1.15;

    const baseTakt = p.taktTime * skillFactor;

    return {
      process: p,
      baseTakt,
      state: "starved" as "idle" | "running" | "blocked" | "maintenance" | "cooling" | "starved",
      timeRemaining: 0,
      buffer: [] as { entryTime: number }[], // list of parts waiting in the input queue
      activePart: null as { entryTime: number } | null,
      // Accumulators (minutes)
      runningMinutes: 0,
      blockedMinutes: 0,
      starvedMinutes: 0,
      maintenanceMinutes: 0,
      coolingMinutes: 0,
      // Counter
      processedCount: 0,
      defectCount: 0,
      nextMaintenanceDue: p.maintenanceInterval > 0 ? p.maintenanceInterval : Infinity,
      coolingMinutesLeft: 0,
      wipSamples: [] as number[],
    };
  });

  // Track finished items
  const completedParts: { leadTime: number }[] = [];
  let totalDefects = 0;

  // Global timeline for tracking E2E WIP (total parts in system)
  const wipTimeline: number[] = [];

  // Seed the first process's buffer with parts so it's never starved initially
  // In a real line, raw materials are loaded continuously
  for (let t = 0; t < totalMinutes; t++) {
    const isSampleTime = t % Math.max(1, Math.floor(totalMinutes / 100)) === 0;

    // 1. Raw material introduction to first process buffer (always keep stocked)
    if (states[0].buffer.length < states[0].process.bufferCapacity) {
      states[0].buffer.push({ entryTime: t });
    }

    // 2. Update each process state for this minute
    for (let i = 0; i < states.length; i++) {
      const s = states[i];
      const p = s.process;

      // Track WIP buffer history
      if (isSampleTime) {
        s.wipSamples.push(s.buffer.length + (s.activePart ? 1 : 0));
      }

      // Check for maintenance triggers
      if (p.maintenanceInterval > 0 && t >= s.nextMaintenanceDue && s.state !== "maintenance") {
        s.state = "maintenance";
        s.timeRemaining = p.maintenanceDuration;
        s.nextMaintenanceDue = t + p.maintenanceInterval + p.maintenanceDuration;
      }

      // State Machine Logic
      if (s.state === "maintenance") {
        s.maintenanceMinutes++;
        s.timeRemaining--;
        if (s.timeRemaining <= 0) {
          s.state = "starved"; // Resume
        }
      } else if (s.state === "cooling") {
        s.coolingMinutes++;
        s.timeRemaining--;
        if (s.timeRemaining <= 0) {
          s.state = "starved"; // Cooling finished, check work
        }
      } else if (s.state === "blocked") {
        s.blockedMinutes++;
        // Check if downstream process buffer has freed up space
        const downstreamIndex = i + 1;
        const isFinalProcess = downstreamIndex >= states.length;

        if (isFinalProcess || states[downstreamIndex].buffer.length < states[downstreamIndex].process.bufferCapacity) {
          // Push part forward
          const part = s.activePart!;
          s.activePart = null;
          s.processedCount++;

          // Quality Defect inspection
          const isDefective = Math.random() * 100 < p.defectRate;
          if (isDefective) {
            s.defectCount++;
            totalDefects++;
            // Part is scrapped, does not move to next process
          } else {
            if (isFinalProcess) {
              completedParts.push({ leadTime: t - part.entryTime });
            } else {
              states[downstreamIndex].buffer.push(part);
            }
          }

          // Move to next state (cooling or starved)
          if (p.coolingRequired && p.coolingDuration > 0) {
            s.state = "cooling";
            s.timeRemaining = p.coolingDuration;
          } else {
            s.state = "starved";
          }
        }
      } else if (s.state === "running") {
        s.runningMinutes++;
        s.timeRemaining--;
        if (s.timeRemaining <= 0) {
          // Finished processing. Try to transition to downstream
          s.state = "blocked";
          // Run blocked check immediately
          const downstreamIndex = i + 1;
          const isFinalProcess = downstreamIndex >= states.length;

          if (isFinalProcess || states[downstreamIndex].buffer.length < states[downstreamIndex].process.bufferCapacity) {
            const part = s.activePart!;
            s.activePart = null;
            s.processedCount++;

            const isDefective = Math.random() * 100 < p.defectRate;
            if (isDefective) {
              s.defectCount++;
              totalDefects++;
            } else {
              if (isFinalProcess) {
                completedParts.push({ leadTime: t - part.entryTime });
              } else {
                states[downstreamIndex].buffer.push(part);
              }
            }

            if (p.coolingRequired && p.coolingDuration > 0) {
              s.state = "cooling";
              s.timeRemaining = p.coolingDuration;
            } else {
              s.state = "starved";
            }
          }
        }
      } else if (s.state === "starved" || s.state === "idle") {
        s.starvedMinutes++;
        // Check availability/operating rate (simulated downtime)
        const isAvailable = Math.random() * 100 < p.availability;

        if (isAvailable && s.buffer.length > 0) {
          // Grab part from buffer and start processing
          const part = s.buffer.shift()!;
          s.activePart = part;
          s.state = "running";

          // Calculate actual processing duration
          let cycleTime = s.baseTakt;
          if (applyRandomness && config.variancePercent > 0) {
            // Apply gaussian-like or uniform variability
            const varianceRatio = 1 + (Math.random() - 0.5) * 2 * (config.variancePercent / 100);
            cycleTime = s.baseTakt * varianceRatio;
          }
          s.timeRemaining = Math.max(1, Math.round(cycleTime));
        }
      }
    }

    // Capture total WIP across system at this time step
    if (isSampleTime) {
      let totalWip = 0;
      for (const s of states) {
        totalWip += s.buffer.length + (s.activePart ? 1 : 0);
      }
      wipTimeline.push(totalWip);
    }
  }

  // Calculate lead times
  const avgLeadTime =
    completedParts.length > 0
      ? completedParts.reduce((acc, part) => acc + part.leadTime, 0) / completedParts.length
      : 0;

  // Format process metrics
  const processResults: ProcessResult[] = states.map((s) => {
    const totalSimulated = totalMinutes;
    return {
      id: s.process.id,
      name: s.process.name,
      utilization: parseFloat(((s.runningMinutes / totalSimulated) * 100).toFixed(1)),
      blockedTime: parseFloat(((s.blockedMinutes / totalSimulated) * 100).toFixed(1)),
      starvedTime: parseFloat(((s.starvedMinutes / totalSimulated) * 100).toFixed(1)),
      maintenanceTime: parseFloat(((s.maintenanceMinutes / totalSimulated) * 100).toFixed(1)),
      coolingTime: parseFloat(((s.coolingMinutes / totalSimulated) * 100).toFixed(1)),
      processedCount: s.processedCount,
      defectCount: s.defectCount,
      finalWip: s.buffer.length + (s.activePart ? 1 : 0),
      wipHistory: s.wipSamples,
    };
  });

  return {
    throughput: completedParts.length,
    defectCount: totalDefects,
    averageLeadTime: avgLeadTime,
    processResults,
    wipTimeline,
  };
}

/**
 * Runs the Monte Carlo simulator to perform sensitivity analysis and calculate final stats.
 */
export function runSimulation(processes: Process[], config: SimulationConfig): SimulationResult {
  // 1. First run a deterministic baseline (no randomness)
  const baseRun = runSingleSimulation(processes, config, false);

  // 2. Run Monte Carlo runs for sensitivity
  const runs: { throughput: number; avgLeadTime: number }[] = [];
  const runCount = config.runCount || 10;

  for (let i = 0; i < runCount; i++) {
    const r = runSingleSimulation(processes, config, true);
    runs.push({
      throughput: r.throughput,
      avgLeadTime: r.averageLeadTime,
    });
  }

  // Calculate percentiles
  runs.sort((a, b) => a.throughput - b.throughput);
  const p10Idx = Math.floor(runCount * 0.1);
  const p90Idx = Math.min(runCount - 1, Math.floor(runCount * 0.9));

  const sensitivityLower = runs[p10Idx]?.throughput || baseRun.throughput;
  const sensitivityUpper = runs[p90Idx]?.throughput || baseRun.throughput;

  // Discrepancy rate between Virtual and Actual expectation
  const varianceActualMargin = parseFloat(
    (((baseRun.throughput - (runs.reduce((acc, r) => acc + r.throughput, 0) / runCount)) /
      (baseRun.throughput || 1)) *
      100).toFixed(1)
  );

  // 3. Line Balancing Efficiency Calculation
  // LBE = Sum(TaktTime) / (n * Max(TaktTime)) * 100
  const activeTaktTimes = processes.map((p) => p.taktTime);
  const maxTakt = Math.max(...activeTaktTimes, 1);
  const sumTakt = activeTaktTimes.reduce((a, b) => a + b, 0);
  const lineBalancingEfficiency = parseFloat(((sumTakt / (processes.length * maxTakt)) * 100).toFixed(1));

  // 4. Bottleneck Section: find the process with highest starved/blocked or utilization mismatch
  let bottleneckId = processes[0]?.id || "";
  let highestImpact = -1;

  baseRun.processResults.forEach((pr) => {
    // Bottleneck score: high utilization + high blocked time + final wip
    const score = pr.utilization + pr.blockedTime + pr.finalWip * 2;
    if (score > highestImpact) {
      highestImpact = score;
      bottleneckId = pr.id;
    }
  });

  // 5. Payback / ROI calculations
  // ROI Payback Period (years) = Investment / Annual Profit Increase
  // Calculate if any modifications exist compared to the DEFAULT Preset
  let investmentCost = 0;
  let baselineTaktMap: Record<string, number> = {
    p1: 12,
    p2: 18,
    p3: 14,
    p4: 10,
    p5: 15,
  };

  processes.forEach((p) => {
    const originalTakt = baselineTaktMap[p.id];
    if (originalTakt && p.taktTime < originalTakt) {
      // Linear cost based on reduction ratio
      const reductionRatio = (originalTakt - p.taktTime) / (originalTakt * 0.2); // 20% reduction costs 'costToImprove'
      investmentCost += p.costToImprove * Math.max(0, reductionRatio);
    }
  });

  // Standard aerospace operation per year = 4000 hours
  // Throughput increase per hour = DeltaThroughput / Duration
  // For payback, we compare with default preset baseline
  // Let's assume baseline throughput is proportional to the bottleNeck takt time (default max: 18 mins)
  // 18 mins per part = 3.33 parts per hour. 
  // Let's run a baseline of preset processes for comparison.
  const presetProcesses: Process[] = [
    { id: "p1", name: "", sequence: 1, taktTime: 12, availability: 95, defectRate: 1.5, bufferCapacity: 15, operatorSkill: "high", maintenanceInterval: 480, maintenanceDuration: 15, coolingRequired: false, coolingDuration: 0, costToImprove: 8000 },
    { id: "p2", name: "", sequence: 2, taktTime: 18, availability: 88, defectRate: 0.5, bufferCapacity: 8, operatorSkill: "medium", maintenanceInterval: 1440, maintenanceDuration: 60, coolingRequired: true, coolingDuration: 25, costToImprove: 15000 },
    { id: "p3", name: "", sequence: 3, taktTime: 14, availability: 92, defectRate: 2.0, bufferCapacity: 12, operatorSkill: "high", maintenanceInterval: 720, maintenanceDuration: 20, coolingRequired: false, coolingDuration: 0, costToImprove: 9500 },
    { id: "p4", name: "", sequence: 4, taktTime: 10, availability: 98, defectRate: 0.2, bufferCapacity: 20, operatorSkill: "high", maintenanceInterval: 0, maintenanceDuration: 0, coolingRequired: true, coolingDuration: 10, costToImprove: 6000 },
    { id: "p5", name: "", sequence: 5, taktTime: 15, availability: 90, defectRate: 1.0, bufferCapacity: 10, operatorSkill: "medium", maintenanceInterval: 480, maintenanceDuration: 10, coolingRequired: false, coolingDuration: 0, costToImprove: 7000 },
  ];
  
  const defaultBaseline = runSingleSimulation(presetProcesses, config, false);
  const baselineThroughput = defaultBaseline.throughput;

  const currentThroughput = baseRun.throughput;
  const deltaThroughput = Math.max(0, currentThroughput - baselineThroughput);
  
  const hourlyOutputValue = config.hourlyOutputValue || 150; // default 150만원
  const annualThroughputIncrease = (deltaThroughput / config.durationHours) * 4000;
  const annualProfitIncrease = annualThroughputIncrease * hourlyOutputValue;

  let roiPaybackYears = 0;
  if (investmentCost > 0 && annualProfitIncrease > 0) {
    roiPaybackYears = parseFloat((investmentCost / annualProfitIncrease).toFixed(2));
  }

  return {
    throughput: baseRun.throughput,
    rawThroughput: baseRun.throughput + baseRun.defectCount,
    defectCount: baseRun.defectCount,
    averageLeadTime: parseFloat(baseRun.averageLeadTime.toFixed(1)),
    lineBalancingEfficiency,
    bottleneckProcessId: bottleneckId,
    processResults: baseRun.processResults,
    wipTimeline: baseRun.wipTimeline,
    sensitivityLower,
    sensitivityUpper,
    varianceActualMargin: Math.abs(varianceActualMargin),
    roiPaybackYears,
  };
}
