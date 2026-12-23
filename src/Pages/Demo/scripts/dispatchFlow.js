import DispatchFlowScene, {DISPATCH_FLOW_GEOMETRY} from "../DispatchFlow/DispatchFlowScene";

// 內容照 demo-scripts/dispatch-flow.md〈劇本(畫面版)〉,不自己發明(決策 31ve4-1 第 7 點、33ve4-1 第 7 點、35ve4-1 第 2、6、7 點)。
const step = (id, {highlight = false, replayEvery, sharedWith = id} = {}) => ({
    id,
    textId: `demo.dispatch_flow.step.${sharedWith}.text`,
    sceneId: `demo.dispatch_flow.step.${id}.scene`,
    ...(highlight ? {highlightId: `demo.dispatch_flow.step.${sharedWith}.highlight`} : {}),
    ...(replayEvery ? {replayEvery} : {}),
})

// 三個情境的第 1 步共用同一句說明與亮點框,只換亮的那一段(劇本〈共用開場〉,決策 35ve4-1 第 7 點)。
const opening = (id) => step(id, {highlight: true, replayEvery: 6, sharedWith: "M1"})

export const dispatchFlowScript = {
    id: "dispatch-flow",
    nameId: "demo.dispatch_flow.name",
    articlePostIds: {"zh-TW": 686, en: 687},
    stage: {wide: DISPATCH_FLOW_GEOMETRY.wide.size, tall: DISPATCH_FLOW_GEOMETRY.tall.size},
    Scene: DispatchFlowScene,
    scenarios: [
        {
            id: "release",
            nameId: "demo.dispatch_flow.scenario.release.name",
            steps: [
                opening("M1"),
                step("M4", {highlight: true, replayEvery: 5}),
            ],
        },
        {
            id: "parallel",
            nameId: "demo.dispatch_flow.scenario.parallel.name",
            steps: [
                step("P3", {highlight: true, replayEvery: 5}),
                step("P6", {highlight: true, replayEvery: 7}),
            ],
        },
        {
            id: "quota",
            nameId: "demo.dispatch_flow.scenario.quota.name",
            steps: [
                step("R3", {highlight: true, replayEvery: 6}),
            ],
        },
    ],
}
