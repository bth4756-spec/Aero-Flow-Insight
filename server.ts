import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini API Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// API endpoint for AI Process Analysis and Recommendations
app.post("/api/analyze", async (req, res) => {
  try {
    const { processes, simulationConfig, simulationResult, userQuestion } = req.body;

    if (!processes || !simulationResult) {
      return res.status(400).json({ error: "Missing required simulation or process data" });
    }

    const systemPrompt = `당신은 한화에어로스페이스(Hanwha Aerospace)의 최고 제조 엔지니어링 및 생산 최적화 전문가(Chief Manufacturing Architect)이자, '공정 간 간섭 및 상관관계' 시뮬레이션 시스템 'Aero-Flow Insight'의 인공지능 어드바이저입니다.

한화에어로스페이스는 가스터빈 엔진, 항공우주 부품, 정밀 기계 등 최고 수준의 정밀도와 고비용 설비가 집약된 환경을 다룹니다. 따라서 비현실적인 가정이 아닌, 철저한 물리적 제약조건(인력 숙련도, 설비 점검 시간, 완화 시간 등)과 공정 간 상관관계(풍선 효과, 대기 행렬 병목, 버퍼 적치 기준)를 반영해야 합니다.

전체 라인 밸런싱 효율(Line Balancing Efficiency), WIP(재고) 추이, 생산 처리량(Throughput), 리드타임(Lead Time) 및 투자 대비 효과(ROI) 등을 정량적으로 분석하고 최적의 개선안을 도출하여 한국어(Korean)로 전문적이고 친절하게 보고서 형태로 응답해야 합니다.

[사용자가 입력한 현재 공정 정보]:
${JSON.stringify(processes, null, 2)}

[시뮬레이션 가동 설정]:
${JSON.stringify(simulationConfig, null, 2)}

[시뮬레이션 최종 통계 및 산출 결과]:
${JSON.stringify(simulationResult, null, 2)}

[사용자의 구체적인 질문/요청]:
"${userQuestion || "현재 전체 공정의 생산 흐름을 분석하고, 병목 구간을 해결하여 생산성을 극대화하기 위한 가성비 높은 최적 개선안(시나리오)과 그에 따른 정량적 기대효과 및 ROI를 제안해 주세요."}"

당신의 답변은 마크다운(Markdown) 형식으로 구성되어야 하며, 다음 내용을 논리적이고 정교하게 다루어야 합니다:
1. **현상 분석 및 병목 원인 진단 (Diagnostic)**:
   - 가중 병목 공정(Bottleneck) 식별 및 왜 그 공정이 병목이 되었는지 분석 (Takt Time 대비 인근 버퍼, 가동률, 선후 상관관계 중심).
   - "풍선 효과(Balloon Effect)"가 우려되는 인접 공정 설명.
2. **WHAT-IF 개선 시나리오 추천 (Actionable Recommendations)**:
   - "설비 자동화/속도 개선", "WIP 버퍼 한계치 조정", "인력(숙련도) 추가 배치" 등 구체적인 변수 변경안 제안.
   - 예: "3번 공정의 사이클 타임을 20% 단축하고, 4번 공정 버퍼를 12개로 확대 시..."
3. **정량적 기대효과 및 ROI 예측 (Quantitative Forecast)**:
   - Throughput 증가분, Lead Time 단축량, Line Balancing 점수 변화 추정.
   - 가상의 투자 회수 기간(ROI Payback Period) 계산 포함.
4. **한화에어로스페이스 주니어 엔지니어를 위한 현장 팁 (Practical Advice)**:
   - Logistics Time(물류 이동시간) 및 공정 간섭 극복을 위한 현장 관찰 포인트 제안.

정중하고 분석적이며 한화에어로스페이스 공정 담당자에게 큰 설득력을 줄 수 있는 깊이 있는 전문 용어를 사용해 주세요.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        {
          role: "user",
          parts: [{ text: systemPrompt }],
        }
      ],
    });

    res.json({ recommendation: response.text });
  } catch (error: any) {
    console.error("Gemini API Error in /api/analyze:", error);
    res.status(500).json({
      error: "AI 추천 생성 중 오류가 발생했습니다.",
      details: error.message || error,
    });
  }
});

// Serve frontend assets
const startServer = async () => {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on port ${PORT}`);
  });
};

startServer();
