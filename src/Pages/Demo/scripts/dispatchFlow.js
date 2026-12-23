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
                step("M2", {replayEvery: 5}),
                step("M3", {highlight: true, replayEvery: 5}),
                step("M4", {highlight: true, replayEvery: 5}),
                step("M5", {highlight: true, replayEvery: 5}),
                step("M6", {highlight: true, replayEvery: 5}),
                step("M7", {highlight: true, replayEvery: 6}),
                step("M8", {highlight: true, replayEvery: 5}),
                step("M9", {highlight: true, replayEvery: 5}),
            ],
        },
        {
            id: "parallel",
            nameId: "demo.dispatch_flow.scenario.parallel.name",
            steps: [
                opening("P1"),
                step("P2", {replayEvery: 5}),
                step("P3", {highlight: true, replayEvery: 5}),
                step("P4", {replayEvery: 4}),
                step("P5", {highlight: true, replayEvery: 5}),
                step("P6", {highlight: true, replayEvery: 8}),
            ],
        },
        {
            id: "quota",
            nameId: "demo.dispatch_flow.scenario.quota.name",
            steps: [
                opening("R1"),
                step("R2a", {replayEvery: 5}),
                step("R2b", {replayEvery: 5}),
                step("R2c", {replayEvery: 5}),
                step("R3", {highlight: true, replayEvery: 6}),
                step("R4", {highlight: true, replayEvery: 6}),
                step("R5", {highlight: true, replayEvery: 7}),
            ],
        },
    ],
}
