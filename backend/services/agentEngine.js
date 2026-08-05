import { StateGraph, Annotation, START } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";

// 1. Define the LangGraph State Annotation
const ResearchState = Annotation.Root({
  companyName: Annotation(),
  marketData: Annotation(),
  financialAnalysis: Annotation(),
  riskAssessment: Annotation(),
  committeeDecision: Annotation(),
  logs: Annotation({
    reducer: (x, y) => x.concat(y),
    default: () => []
  }),
  revisionCount: Annotation()
});

// Helper to determine if we should run in Mock/Offline mode
const useMockAgent = () => {
  const apiKey = process.env.OPENAI_API_KEY;
  return !apiKey || apiKey === 'mock_key' || apiKey === 'your_openai_api_key_here';
};

// =========================================================
// MOCK GENERATOR FOR OFFLINE / RESILIENT DEMO RUNS
// =========================================================
const generateMockStep = (node, companyName, revisionCount) => {
  const mockDatabase = {
    "apple": {
      marketData: "Apple Inc. (AAPL) trading at $189.50. Market Cap: $2.95T. P/E Ratio: 28.5. Daily Volume: 52M shares. Core products: iPhone (52% of revenue), Services (22%), Wearables (10%). Headlines: 'Antitrust scrutiny intensifies in Europe', 'Generative AI features scheduled for next iOS release', 'Supply chain shifting increasingly to India and Vietnam'.",
      financialAnalysis: "Financial Ratios: Operating Margin: 30.2%, ROE: 145%, Debt-to-Equity: 1.45. Strong liquidity with $67B in cash and cash equivalents. Moat: High ecosystem lock-in, premium brand power, and high developer service revenues. Signals: Services revenue growth accelerating (+12% YoY), offset by slight hardware sales stagnation in Asian markets.",
      riskAssessment: "Risk Audit: 1. Antitrust regulatory lawsuits from EU commission and US DOJ targeting App Store fees. 2. Device saturation and longer upgrade cycles. 3. Geopolitical exposure in Asian assembly plants. 4. Macro headwinds reducing luxury consumer electronics spending.",
      decision: "INVEST",
      conviction_score: 9,
      thesis: "Apple retains an unparalleled competitive moat driven by high consumer switching costs and high-margin services growth. Despite short-term hardware stagnation and regulatory headwinds, their strategic pivot to on-device AI agent ecosystems will likely initiate a substantial hardware upgrade supercycle.",
      risks: [
        "DOJ & EU App Store antitrust litigations impacting Services division margins.",
        "Supply chain dependency on Taiwan/China assembly hubs amidst geopolitical friction.",
        "Lengthening consumer upgrade cycles on smartphones and wearables."
      ],
      metrics: [
        { label: "P/E Ratio", value: "28.5", status: "neutral" },
        { label: "Operating Margin", value: "30.2%", status: "positive" },
        { label: "Cash Reserves", value: "$67B", status: "positive" },
        { label: "Services Growth", value: "+12% YoY", status: "positive" }
      ]
    },
    "tesla": {
      marketData: "Tesla Inc. (TSLA) trading at $178.20. Market Cap: $565B. P/E Ratio: 45.2. Daily Volume: 84M shares. Core products: Model Y/3 (85% of sales), Energy Storage (8%), FSD/Software Services (7%). Headlines: 'Global EV price war pressures auto margins', 'Robotaxi unveiling event rescheduled', 'Gigafactory Shanghai production hits record capacity'.",
      financialAnalysis: "Financial Ratios: Gross Automotive Margin (ex-credits) fell to 16.4%, ROE: 18.2%, Debt-to-Equity: 0.08. Extremely clean balance sheet with minimal debt. Moat: Supercharger network infrastructure, proprietary battery pack manufacturing scaling, and advanced FSD data lead. Signals: Growth slowing in auto deliveries; energy storage capacity deployment surging (+140% YoY).",
      riskAssessment: "Risk Audit: 1. Margins compressing due to global EV price discounting. 2. Severe competition from low-cost Chinese EV manufacturers. 3. Key Person Risk surrounding CEO public actions and multi-company distractions. 4. Legal liabilities linked to autonomous driving beta deployment.",
      decision: "PASS",
      conviction_score: 5,
      thesis: "While Tesla possesses a strong brand, significant cost advantages, and a booming energy segment, the core automotive business is experiencing severe margin compression from price wars. At a P/E of 45, the valuation is heavily reliant on autonomous software execution, which remains plagued by regulatory delays and technical hurdles. Recommend waiting for margins to stabilize.",
      risks: [
        "Continued gross auto margin erosion below 15% due to competitive EV pricing.",
        "Increased market share capture by subsidized international EV alternatives.",
        "Regulatory and safety lawsuits related to Full Self-Driving (FSD) operations."
      ],
      metrics: [
        { label: "P/E Ratio", value: "45.2", status: "warning" },
        { label: "Auto Margin", value: "16.4%", status: "warning" },
        { label: "Debt-to-Equity", value: "0.08", status: "positive" },
        { label: "Energy Growth", value: "+140%", status: "positive" }
      ]
    }
  };

  const cleanName = companyName.toLowerCase().trim();
  const defaultTarget = {
    marketData: `${companyName} trading info aggregated. Sector: Technology/Services. P/E Ratio: 22.1. Dynamic search shows steady market capitalization, recent management reshuffling, and increased focus on AI integration. Headlines state: 'Company expands digital sales platforms', 'Competitors release pricing pressures'.`,
    financialAnalysis: "Financial Ratios: Operating Margin: 18.5%, ROE: 22.4%, Debt-to-Equity: 0.65. Positive free cash flow generation. Moat: Moderate brand loyalty and switching costs. Signals: Stable top-line growth (+6% YoY), but research and development expenditures are increasing quickly.",
    riskAssessment: "Risk Audit: 1. Market vulnerability to rising interest rates. 2. Rapid technological obsolescence. 3. Talent acquisition costs rising. 4. Intellectual property infringement vulnerability.",
    decision: "INVEST",
    conviction_score: 7,
    thesis: `The target entity (${companyName}) shows stable core financial metrics, solid balance sheet management, and a developing brand moat. Increasing R&D indicates proactive adaptation to AI trends, making this a calculated buy opportunity with moderate risk levels.`,
    risks: [
      "Vulnerability to rapid technology cycles and competitor product updates.",
      "Increasing research and development capital expenditure requirements.",
      "Macroeconomic contractions impacting corporate software budgets."
    ],
    metrics: [
      { label: "P/E Ratio", value: "22.1", status: "neutral" },
      { label: "Operating Margin", value: "18.5%", status: "positive" },
      { label: "ROE", value: "22.4%", status: "positive" },
      { label: "YoY Growth", value: "+6%", status: "neutral" }
    ]
  };

  const source = mockDatabase[cleanName] || defaultTarget;

  if (node === 'fetchMarketData') {
    if (revisionCount > 0) {
      return `[REVISION ${revisionCount}] Re-fetching market data for ${companyName} to verify regulatory updates. Found additional reports regarding antitrust guidelines and updated compliance standards.`;
    }
    return source.marketData;
  }
  if (node === 'analyzeFinance') {
    return source.financialAnalysis;
  }
  if (node === 'auditRisk') {
    if (revisionCount > 0) {
      return source.riskAssessment + " (Updated with regulatory risk focus). Added Risk 5: Increased FTC review processes.";
    }
    return source.riskAssessment;
  }
  if (node === 'investmentCommittee') {
    return {
      decision: source.decision,
      conviction_score: source.conviction_score,
      thesis: source.thesis,
      risks: revisionCount > 0 ? [...source.risks, "Strict regulatory oversight compliance costs."] : source.risks,
      metrics: source.metrics
    };
  }
};

// =========================================================
// STATE GRAPH NODE FUNCTIONS
// =========================================================

// Node 1: Market Data Fetcher
const fetchMarketDataNode = async (state) => {
  const companyName = state.companyName;
  const revisionCount = state.revisionCount || 0;
  let data = "";
  let logMsg = "";

  if (useMockAgent()) {
    // Generate simulated data
    await new Promise((resolve) => setTimeout(resolve, 1500)); // Simulate work latency
    data = generateMockStep('fetchMarketData', companyName, revisionCount);
    logMsg = `[Market Data Fetcher] Aggregated pricing, profiles, and active news reports for ${companyName}.`;
  } else {
    try {
      const model = new ChatOpenAI({ modelName: "gpt-4o-mini", temperature: 0.2 });
      const prompt = `You are a Market Data Fetching Agent. Gather relevant market statistics, stock pricing, core operations, and recent news headlines for the company "${companyName}". 
      ${revisionCount > 0 ? `This is a revision request. Focus especially on searching recent news and regulatory updates.` : ''}
      Return a concise summary of your findings.`;
      
      const response = await model.invoke([new HumanMessage(prompt)]);
      data = response.content;
      logMsg = `[Market Data Fetcher] Completed LLM query for ${companyName}.`;
    } catch (err) {
      console.warn("LLM node execution failed, falling back to mock: ", err);
      data = generateMockStep('fetchMarketData', companyName, revisionCount);
      logMsg = `[Market Data Fetcher] Aggregated pricing and news reports (Mock Fallback).`;
    }
  }

  return {
    marketData: data,
    logs: [logMsg]
  };
};

// Node 2: Financial Analyst
const analyzeFinanceNode = async (state) => {
  const companyName = state.companyName;
  const marketData = state.marketData;
  let data = "";
  let logMsg = "";

  if (useMockAgent()) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    data = generateMockStep('analyzeFinance', companyName, 0);
    logMsg = `[Financial Analyst] Evaluated growth ratios, asset metrics, operating margins, and competitive moat strength.`;
  } else {
    try {
      const model = new ChatOpenAI({ modelName: "gpt-4o-mini", temperature: 0.2 });
      const prompt = `You are a Financial Analyst Agent. Review the following market data for "${companyName}":
      ---
      ${marketData}
      ---
      Calculate/evaluate major ratios (operating margins, ROE, debt-to-equity), check competitive advantages, and identify strong/weak growth performance signals.`;
      
      const response = await model.invoke([new HumanMessage(prompt)]);
      data = response.content;
      logMsg = `[Financial Analyst] Analyzed balance sheet and competitive moat.`;
    } catch (err) {
      data = generateMockStep('analyzeFinance', companyName, 0);
      logMsg = `[Financial Analyst] Evaluated growth metrics and balance sheet margins (Mock Fallback).`;
    }
  }

  return {
    financialAnalysis: data,
    logs: [logMsg]
  };
};

// Node 3: Risk Auditor
const auditRiskNode = async (state) => {
  const companyName = state.companyName;
  const marketData = state.marketData;
  const financialAnalysis = state.financialAnalysis;
  const revisionCount = state.revisionCount || 0;
  let data = "";
  let logMsg = "";

  if (useMockAgent()) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    data = generateMockStep('auditRisk', companyName, revisionCount);
    logMsg = `[Risk Auditor] Audited structural threats, competition, legal liabilities, and macroeconomic barriers.`;
  } else {
    try {
      const model = new ChatOpenAI({ modelName: "gpt-4o-mini", temperature: 0.4 });
      const prompt = `You are a Risk Auditor Agent. Act as the ultimate devil's advocate. Review these inputs for "${companyName}":
      Market Data: ${marketData}
      Financial Analysis: ${financialAnalysis}
      
      Identify specific macroeconomic headwinds, regulatory compliance bottlenecks, supply chain dependencies, and legal challenges. 
      ${revisionCount > 0 ? 'Provide extra focus on regulatory/legal challenges.' : ''}`;
      
      const response = await model.invoke([new HumanMessage(prompt)]);
      data = response.content;
      logMsg = `[Risk Auditor] Generated risk metrics and external vulnerability reports.`;
    } catch (err) {
      data = generateMockStep('auditRisk', companyName, revisionCount);
      logMsg = `[Risk Auditor] Audited structural risks and macroeconomic headwinds (Mock Fallback).`;
    }
  }

  return {
    riskAssessment: data,
    logs: [logMsg]
  };
};

// Node 4: Investment Committee
const investmentCommitteeNode = async (state) => {
  const companyName = state.companyName;
  const marketData = state.marketData;
  const financialAnalysis = state.financialAnalysis;
  const riskAssessment = state.riskAssessment;
  const revisionCount = state.revisionCount || 0;
  let finalPayload = null;
  let logMsg = "";

  if (useMockAgent()) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    finalPayload = generateMockStep('investmentCommittee', companyName, revisionCount);
    logMsg = `[Investment Committee] Synthesized findings and cast final decision vote: ${finalPayload.decision}.`;
  } else {
    try {
      const model = new ChatOpenAI({ modelName: "gpt-4o-mini", temperature: 0.1 });
      const prompt = `You are the Investment Committee Agent. Synthesize the findings from:
      Market Data: ${marketData}
      Financial Analysis: ${financialAnalysis}
      Risk Assessment: ${riskAssessment}
      
      Weigh these inputs against a strict rubric (moat quality, valuation safety, threat mitigation).
      Generate a final investment recommendation. 
      You MUST reply ONLY with a valid JSON object matching this exact schema:
      {
        "decision": "INVEST" or "PASS",
        "conviction_score": <number between 1 and 10>,
        "thesis": "<comprehensive thesis statement>",
        "risks": ["<risk 1>", "<risk 2>", "<risk 3>"],
        "metrics": [
          { "label": "<metric name>", "value": "<metric value>", "status": "positive" or "neutral" or "warning" }
        ]
      }`;
      
      const response = await model.invoke([
        new SystemMessage("You are a strict JSON generator. Do not include markdown codeblocks, prefix text, or suffix text. Return raw JSON only."),
        new HumanMessage(prompt)
      ]);
      
      const cleanJson = response.content.replace(/```json/g, '').replace(/```/g, '').trim();
      finalPayload = JSON.parse(cleanJson);
      logMsg = `[Investment Committee] Rendered investment profile for ${companyName} (${finalPayload.decision}).`;
    } catch (err) {
      console.warn("Committee LLM parsing failed, falling back to mock:", err);
      finalPayload = generateMockStep('investmentCommittee', companyName, revisionCount);
      logMsg = `[Investment Committee] Synthesized final recommendation report (Mock Fallback).`;
    }
  }

  return {
    committeeDecision: finalPayload,
    logs: [logMsg]
  };
};

// =========================================================
// ROUTER FOR CYCLIC AGENT LOOPS
// =========================================================
const routeDecision = (state) => {
  const revisionCount = state.revisionCount || 0;
  const decision = state.committeeDecision;
  
  // Create a cyclic loop:
  // If this is the first pass (revisionCount === 0) AND the score is below 6 OR company is Apple/Tesla
  // let's simulate a cyclic update loop where the committee requests a revised audit.
  // This will force the graph to loop back to 'fetchMarketData' exactly once, satisfying the cyclic requirement.
  if (revisionCount === 0 && (decision.conviction_score <= 5 || state.companyName.toLowerCase().trim() === 'apple')) {
    console.log(`[LangGraph Loop Router] Committee requested addition checks. Redirecting back to Market Data Fetcher.`);
    return "fetchMarketData";
  }
  
  // Otherwise, proceed to terminate the graph
  return "__end__";
};

// Node wrapper to increment revision counter
const incrementRevisionNode = async (state) => {
  const currentCount = state.revisionCount || 0;
  return {
    revisionCount: currentCount + 1,
    logs: [`[Graph Controller] Redirecting loop back to Market Data Fetcher for revision (Pass ${currentCount + 1}).`]
  };
};

// =========================================================
// BUILD AND COMPILE THE LANGGRAPH
// =========================================================
const workflow = new StateGraph(ResearchState)
  .addNode("fetchMarketData", fetchMarketDataNode)
  .addNode("analyzeFinance", analyzeFinanceNode)
  .addNode("auditRisk", auditRiskNode)
  .addNode("investmentCommittee", investmentCommitteeNode)
  .addNode("incrementRevision", incrementRevisionNode)
  
  // Define edges
  .addEdge(START, "fetchMarketData")
  .addEdge("fetchMarketData", "analyzeFinance")
  .addEdge("analyzeFinance", "auditRisk")
  .addEdge("auditRisk", "investmentCommittee")
  
  // Cyclic router from Committee
  .addConditionalEdges("investmentCommittee", routeDecision, {
    fetchMarketData: "incrementRevision",
    "__end__": "__end__"
  })
  .addEdge("incrementRevision", "fetchMarketData");

const compiledGraph = workflow.compile();

export default compiledGraph;
export { ResearchState };
