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
        {id: "keys", nameId: "demo.fortvax.scenario.keys", steps: [step("K1"), step("K4")]},
        {id: "failover", nameId: "demo.fortvax.scenario.failover", steps: [step("F4")]},
        {id: "versions", nameId: "demo.fortvax.scenario.versions", steps: [step("V3")]},
        {
            id: "architecture",
            nameId: "demo.fortvax.scenario.architecture",
            steps: [
                step("A1"),
                step("A2", {highlight: false}),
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
