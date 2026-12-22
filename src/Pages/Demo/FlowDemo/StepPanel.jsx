import {useIntl} from "react-intl";
import {PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS} from "./demoClass";

// 手機寬面板排在示意圖下面另一塊、不浮在圖上,亮點框才不會疊在圖上(決策 31ve4-1 第 16 點)。
export default function StepPanel({script, scenario, stepIndex, step, goToStep}) {
    const intl = useIntl()
    const t = (id, values) => intl.formatMessage({id}, values)
    const isLast = stepIndex === scenario.steps.length - 1

    return (
        <section data-testid={"demo-step-panel"}
                 className={"flex shrink-0 flex-col gap-2 rounded-t-2xl border-t border-gray-200 bg-white px-4 pb-2 pt-2.5 lg:gap-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] lg:sticky lg:top-24 lg:rounded-xl lg:border-t-0 lg:p-6 lg:shadow-lg"}>
            <div aria-live={"polite"} className={"flex flex-col gap-1.5 lg:gap-2"}>
                <p className={"text-sm font-semibold text-gray-500"}>
                    {t("demo.layout.step_counter", {current: stepIndex + 1, total: scenario.steps.length})}
                </p>
                <ol aria-label={t("demo.layout.flow_label")}
                    className={"flex flex-wrap items-center gap-x-1 gap-y-0.5 text-xs font-semibold text-indigo-700 lg:text-sm"}>
                    {step.route.map(id => (
                        <li key={id}
                            className={"[&:not(:first-child)]:before:mr-1 [&:not(:first-child)]:before:text-gray-400 [&:not(:first-child)]:before:content-['→']"}>
                            {t(script.nodes[id])}
                        </li>
                    ))}
                </ol>
                <p className={"text-[15px] leading-snug text-gray-900 lg:text-base lg:leading-relaxed"}>{t(step.textId)}</p>
                {step.highlightId && (
                    <aside key={step.id} data-testid={"demo-highlight"}
                           className={"animate-demo-rise motion-reduce:animate-none rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm leading-snug text-amber-950 lg:leading-relaxed"}>
                        <p className={"mb-0.5 text-xs font-bold uppercase tracking-wide text-amber-700"}>
                            <span aria-hidden={true}>💡 </span>{t("demo.layout.highlight")}
                        </p>
                        <p>{t(step.highlightId)}</p>
                    </aside>
                )}
            </div>
            <div className={"flex gap-2"}>
                <button type={"button"} className={SECONDARY_BUTTON_CLASS}
                        disabled={stepIndex === 0}
                        onClick={() => goToStep(stepIndex - 1)}>
                    {t("demo.layout.prev")}
                </button>
                {isLast ? (
                    <button type={"button"} className={PRIMARY_BUTTON_CLASS} onClick={() => goToStep(0)}>
                        {t("demo.layout.restart")}
                    </button>
                ) : (
                    <button type={"button"} className={PRIMARY_BUTTON_CLASS} onClick={() => goToStep(stepIndex + 1)}>
                        {t("demo.layout.next")}
                    </button>
                )}
            </div>
        </section>
    )
}
