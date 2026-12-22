import {useSearchParams} from "react-router";

// 情境切換是連結、留一筆瀏覽紀錄;上一步 / 下一步只換網址的 step、不多記,上一頁直接離開 demo(決策 33ve4-1 第 11 點)。
export default function useDemoStep(script) {
    const [searchParams, setSearchParams] = useSearchParams()

    const scenarioParam = searchParams.get("scenario")
    const found = script.scenarios.find(s => s.id === (scenarioParam ?? script.scenarios[0].id))
    const scenario = found ?? script.scenarios[0]
    const requested = Number(searchParams.get("step"))
    const stepIndex = found && Number.isInteger(requested) && requested >= 1 && requested <= scenario.steps.length
        ? requested - 1
        : 0

    const searchFor = (scenarioId, index) => {
        const params = new URLSearchParams()
        if (scenarioId !== script.scenarios[0].id) params.set("scenario", scenarioId)
        if (index > 0) params.set("step", String(index + 1))
        const query = params.toString()
        return query ? `?${query}` : ""
    }

    const goToStep = (index) => setSearchParams(new URLSearchParams(searchFor(scenario.id, index)), {replace: true})

    return {scenario, stepIndex, step: scenario.steps[stepIndex], goToStep, searchFor}
}
