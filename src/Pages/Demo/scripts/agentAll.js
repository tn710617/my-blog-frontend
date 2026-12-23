import AgentAllScene, {AGENT_ALL_GEOMETRY} from "../AgentAll/AgentAllScene";

// 內容照 demo-scripts/agent-all.md〈劇本(畫面版)〉,不自己發明(決策 31ve4-1 第 7 點、33ve4-1 第 7 點、34ve4-1 第 7 點)。
const step = (id, {highlight = false, replayEvery, sharedWith = id} = {}) => ({
    id,
    textId: `demo.agent_all.step.${sharedWith}.text`,
    sceneId: `demo.agent_all.step.${id}.scene`,
    ...(highlight ? {highlightId: `demo.agent_all.step.${sharedWith}.highlight`} : {}),
    ...(replayEvery ? {replayEvery} : {}),
})

// 三個情境的第 1 步共用同一句說明與亮點框,只換亮的模組(劇本〈共用開場〉,決策 33ve4-1 第 7 點)。
const opening = (id) => step(id, {highlight: true, replayEvery: 5, sharedWith: "C1"})

export const agentAllScript = {
    id: "agent-all",
    nameId: "demo.agent_all.name",
    articlePostIds: {"zh-TW": 680, en: 681},
    stage: {wide: AGENT_ALL_GEOMETRY.wide.size, tall: AGENT_ALL_GEOMETRY.tall.size},
    Scene: AgentAllScene,
    scenarios: [
        {
            id: "accounting",
            nameId: "demo.agent_all.scenario.accounting.name",
            taglineId: "demo.agent_all.scenario.accounting.tagline",
            steps: [
                opening("C1"),
                step("C2"),
                step("C3", {replayEvery: 5}),
                step("C4", {highlight: true, replayEvery: 5}),
                step("C5", {highlight: true, replayEvery: 5}),
                step("C6", {highlight: true, replayEvery: 5}),
                step("C7", {replayEvery: 5}),
                step("C8", {highlight: true, replayEvery: 5}),
            ],
        },
        {
            id: "leave",
            nameId: "demo.agent_all.scenario.leave.name",
            taglineId: "demo.agent_all.scenario.leave.tagline",
            steps: [
                opening("L1"),
                step("L2", {replayEvery: 5}),
                step("L3", {highlight: true, replayEvery: 5}),
                step("L4", {highlight: true, replayEvery: 5}),
                step("L5", {highlight: true, replayEvery: 5}),
                step("L6", {highlight: true, replayEvery: 5}),
            ],
        },
        {
            id: "qa",
            nameId: "demo.agent_all.scenario.qa.name",
            taglineId: "demo.agent_all.scenario.qa.tagline",
            steps: [
                opening("Q1"),
                step("Q2", {replayEvery: 5}),
                step("Q3", {highlight: true}),
                step("Q4", {highlight: true, replayEvery: 5}),
                step("Q5", {replayEvery: 5}),
            ],
        },
    ],
}
