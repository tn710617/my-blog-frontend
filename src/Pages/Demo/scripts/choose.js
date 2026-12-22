import ChooseScene, {CHOOSE_STAGE} from "../Choose/ChooseScene";

// 內容照 demo-scripts/choose.md〈劇本(畫面版)〉,不自己發明(決策 31ve4-1 第 7 點、33ve4-1 第 7 點)。
const step = (id, {highlight = false, replayEvery} = {}) => ({
    id,
    textId: `demo.choose.step.${id}.text`,
    sceneId: `demo.choose.step.${id}.scene`,
    ...(highlight ? {highlightId: `demo.choose.step.${id}.highlight`} : {}),
    ...(replayEvery ? {replayEvery} : {}),
})

export const chooseScript = {
    id: "choose",
    nameId: "demo.choose.name",
    articlePostIds: {"zh-TW": 421, en: 422},
    stage: CHOOSE_STAGE,
    Scene: ChooseScene,
    scenarios: [
        {
            id: "grab",
            nameId: "demo.choose.scenario.grab.name",
            taglineId: "demo.choose.scenario.grab.tagline",
            steps: [
                step("A1"),
                step("A2"),
                step("A3", {highlight: true, replayEvery: 5}),
                step("A4"),
                step("A5", {highlight: true}),
                step("A6", {highlight: true, replayEvery: 5}),
                step("A7", {highlight: true, replayEvery: 5}),
                step("A8", {highlight: true, replayEvery: 5}),
                step("A9", {replayEvery: 5}),
                step("A10", {highlight: true, replayEvery: 5}),
            ],
        },
        {
            id: "import",
            nameId: "demo.choose.scenario.import.name",
            steps: [
                step("B1"),
                step("B2"),
                step("B3"),
                step("B4", {highlight: true, replayEvery: 5}),
                step("B5", {replayEvery: 5}),
                step("B6", {replayEvery: 5}),
            ],
        },
    ],
}
