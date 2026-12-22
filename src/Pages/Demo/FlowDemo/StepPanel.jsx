import {useIntl} from "react-intl";
import {Link} from "react-router";
import {PRIMARY_BUTTON_CLASS, SECONDARY_BUTTON_CLASS, TEXT_LINK_CLASS} from "./demoClass";

// 面板:一句說明 + 亮點框 +「讀完整文章」+ 上一步 / 下一步;手機寬排在示意圖下面,不浮在圖上(決策 33ve4-1 第 7、9 點)。
// 給螢幕閱讀器的那一句 = 說明 + 畫面的白話,跟著步驟念出來(決策 33ve4-1 第 13 點)。
export default function StepPanel({scenario, stepIndex, step, goToStep, articleHref}) {
    const intl = useIntl()
    const t = (id, values) => intl.formatMessage({id}, values)
    const isLast = stepIndex === scenario.steps.length - 1

    return (
        <section data-testid={"demo-step-panel"}
                 className={"flex shrink-0 flex-col gap-1 rounded-t-2xl border-t border-gray-200 bg-white px-4 pb-2 pt-2.5 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] lg:sticky lg:top-24 lg:gap-3 lg:rounded-xl lg:border-t-0 lg:p-6 lg:shadow-lg"}>
            <div aria-live={"polite"} className={"flex flex-col gap-1.5 lg:gap-3"}>
                <p data-testid={"demo-step-text"} className={"text-[15px] font-semibold leading-snug text-gray-900 lg:text-lg"}>
                    {t(step.textId)}
                </p>
                <p data-testid={"demo-step-scene"} className={"sr-only"}>{t(step.sceneId)}</p>
                {step.highlightId && (
                    <aside key={step.id} data-testid={"demo-highlight"}
                           className={"animate-demo-rise motion-reduce:animate-none rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] leading-snug text-amber-950 lg:text-sm lg:leading-relaxed"}>
                        <p className={"mb-0.5 text-xs font-bold uppercase tracking-wide text-amber-700"}>
                            <span aria-hidden={true}>💡 </span>{t("demo.layout.highlight")}
                        </p>
                        <p>{t(step.highlightId)}</p>
                    </aside>
                )}
            </div>
            <div className={"flex items-center justify-between gap-3"}>
                <Link to={articleHref} className={`${TEXT_LINK_CLASS} text-sm`}>
                    {t("demo.layout.read_article")} →
                </Link>
                <p className={"text-xs font-semibold text-gray-500 lg:text-sm"}>
                    {t("demo.layout.step_counter", {current: stepIndex + 1, total: scenario.steps.length})}
                </p>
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
