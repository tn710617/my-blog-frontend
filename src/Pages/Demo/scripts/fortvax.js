import FortVaxScene from "../FortVax/FortVaxScene";

const step = (id, {highlight = true, replayEvery = 8} = {}) => ({
    id,
    textId: `demo.fortvax.step.${id}.text`,
    sceneId: `demo.fortvax.step.${id}.scene`,
    ...(highlight ? {highlightId: `demo.fortvax.step.${id}.highlight`} : {}),
    ...(replayEvery ? {replayEvery} : {}),
})

export const fortvaxScript = {
    id: "fortvax",
    nameId: "demo.fortvax.name",
    scenarioScrollHint: true,
    articlePostIds: {"zh-TW": 487, en: 488},
    stage: {wide: {width: 960, height: 600}, tall: {width: 440, height: 520}},
    Scene: FortVaxScene,
    scenarios: [
        {
            id: "keys",
            nameId: "demo.fortvax.scenario.keys",
            steps: [
                step("K1"),
                step("K2", {highlight: false}),
                step("K3"),
                step("K4"),
                step("K5", {highlight: false}),
                step("K6"),
            ],
        },
        {
            id: "failover",
            nameId: "demo.fortvax.scenario.failover",
            steps: [
                step("F1"),
                step("F2", {highlight: false}),
                step("F3"),
                step("F4"),
                step("F5"),
            ],
        },
        {
            id: "versions",
            nameId: "demo.fortvax.scenario.versions",
            steps: [
                step("V1"),
                step("V2", {highlight: false}),
                step("V3"),
                step("V4", {highlight: false}),
                step("V5"),
            ],
        },
        {
            id: "architecture",
            nameId: "demo.fortvax.scenario.architecture",
            steps: [
                step("A1"),
                step("A3"),
                step("A4"),
                step("A5", {highlight: false}),
                step("A6"),
                step("A7"),
                step("A8"),
                step("A9", {replayEvery: 0}),
            ],
        },
    ],
}
