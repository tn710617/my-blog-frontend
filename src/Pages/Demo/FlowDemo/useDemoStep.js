import {useSearchParams} from "react-router";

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

    const goToStep = (index) => setSearchParams(new URLSearchParams(searchFor(scenario.id, index)))

    return {scenario, stepIndex, step: scenario.steps[stepIndex], goToStep, searchFor}
}
