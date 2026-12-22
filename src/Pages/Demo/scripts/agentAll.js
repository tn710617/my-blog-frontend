import AgentAllScene, {AGENT_ALL_GEOMETRY} from "../AgentAll/AgentAllScene";

// 內容照 demo-scripts/agent-all.md〈劇本(畫面版)〉,不自己發明(決策 31ve4-1 第 7 點、33ve4-1 第 7 點、34ve4-1 第 7 點)。
const step = (id, {highlight = false, replayEvery} = {}) => ({
    id,
    textId: `demo.agent_all.step.${id}.text`,
    sceneId: `demo.agent_all.step.${id}.scene`,
    ...(highlight ? {highlightId: `demo.agent_all.step.${id}.highlight`} : {}),
    ...(replayEvery ? {replayEvery} : {}),
})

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
                step("C1", {highlight: true, replayEvery: 5}),
                step("C2"),
                step("C4", {highlight: true, replayEvery: 5}),
                step("C6", {highlight: true, replayEvery: 5}),
                step("C8", {highlight: true, replayEvery: 5}),
            ],
        },
    ],
}
