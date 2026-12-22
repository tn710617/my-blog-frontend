import ChooseScene, {CHOOSE_STAGE} from "../Choose/ChooseScene";

// 內容照 demo-scripts/choose.md〈劇本(畫面版)〉,不自己發明(決策 31ve4-1 第 7 點、33ve4-1 第 7 點)。
// 這一輪是粗樣品,只有搶紅包的 A1、A2、A5、A7 四步(決策 33ve4-1 第 10 點 ②)。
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
            steps: ["A1", "A2", "A5", "A7"].map(id => ({
                id,
                textId: `demo.choose.step.${id}.text`,
                sceneId: `demo.choose.step.${id}.scene`,
                ...(id === "A5" || id === "A7" ? {highlightId: `demo.choose.step.${id}.highlight`} : {}),
            })),
        },
    ],
}
