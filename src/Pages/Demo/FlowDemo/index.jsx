import {useEffect, useRef, useState} from "react";
import {useIntl} from "react-intl";
import {Link} from "react-router";
import usePageMeta from "../../../hooks/usePageMeta";
import useIsDesktop from "../../../hooks/useIsDesktop";
import useDemoStep from "./useDemoStep";
import useReducedMotion from "./useReducedMotion";
import {DemoMotionContext} from "./motion";
import StepPanel from "./StepPanel";
import {FOCUS_RING} from "./demoClass";

// 共用版型只承載不因專案而異的那一層,舞台裡畫什麼由劇本的 Scene 決定(決策 33ve4-1 第 3 點)。
// 手機寬整頁佔滿頁首與底部導覽之間,舞台縮放到剩下的高度,整張圖一個畫面放得下、不用捲(決策 33ve4-1 第 9 點)。
export default function FlowDemo({script}) {
    const intl = useIntl()
    const t = (id, values) => intl.formatMessage({id}, values)
    const {scenario, stepIndex, step, goToStep, searchFor} = useDemoStep(script)
    const isDesktop = useIsDesktop()
    const reduced = useReducedMotion()
    const project = t(script.nameId)
    const title = t("demo.layout.page_title", {project})
    usePageMeta(title)
    const postId = script.articlePostIds[intl.locale] ?? script.articlePostIds.en
    const orientation = isDesktop ? "wide" : "tall"
    const {width, height} = script.stage[orientation]
    const Scene = script.Scene
    const [cycle, setCycle] = useState(0)
    const currentScenarioRef = useRef(null)

    // 手機寬情境膠囊一排左右滑,選中的那顆要在畫面裡(決策 33ve4-1 第 9 點)。
    useEffect(() => {
        currentScenarioRef.current?.scrollIntoView?.({block: "nearest", inline: "nearest"})
    }, [scenario.id])

    useEffect(() => {
        setCycle(0)
        if (reduced || !step.replayEvery) return undefined
        const timer = setInterval(() => setCycle(value => value + 1), step.replayEvery * 1000)
        return () => clearInterval(timer)
    }, [scenario.id, step.id, step.replayEvery, reduced])

    return (
        <div data-testid={"demo-page"}
             className={"mx-auto flex w-full max-w-6xl flex-col gap-2 px-3 pt-2 h-[calc(100dvh-3.5rem-56px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] lg:h-auto lg:gap-5 lg:px-6 lg:py-8"}>
            <p role={"note"}
               className={"shrink-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] leading-snug text-amber-900 lg:py-2 lg:text-sm"}>
                {t("demo.layout.disclaimer")}
            </p>
            <div className={"flex shrink-0 items-center gap-1"}>
                <Link to={"/about#portfolio"} aria-label={t("demo.layout.back_to_portfolio")}
                      className={`-ml-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-xl text-gray-700 select-none transition hover:bg-gray-100 active:scale-95 active:bg-gray-200 ${FOCUS_RING}`}>
                    <span aria-hidden={true}>←</span>
                </Link>
                <h1 className={"text-lg font-bold leading-tight text-gray-900 lg:text-3xl"}>{title}</h1>
            </div>
            {script.scenarios.length > 1 && (
                <nav aria-label={t("demo.layout.scenarios_label")} className={`relative shrink-0 ${script.scenarioScrollHint ? "pr-9 lg:pr-0" : ""}`}>
                    <ul className={`no-scrollbar flex gap-2 overflow-x-auto ${script.scenarioScrollHint ? "-ml-3 pl-3 pr-2 lg:ml-0 lg:px-0" : "-mx-3 px-3 lg:mx-0 lg:px-0"}`}>
                        {script.scenarios.map(s => {
                            const current = s.id === scenario.id
                            return (
                                <li key={s.id} className={"shrink-0"}>
                                    <Link to={{search: searchFor(s.id, 0)}}
                                          ref={current ? currentScenarioRef : undefined}
                                          aria-current={current ? "page" : undefined}
                                          className={`flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-4 py-1 select-none transition active:scale-[0.98] ${FOCUS_RING} ${
                                              current
                                                  ? "border-gray-800 bg-gray-800 text-white hover:bg-gray-700 active:bg-gray-900"
                                                  : "border-gray-200 bg-white text-gray-700 hover:border-gray-400 active:bg-gray-100"
                                          }`}>
                                        <span className={"text-[13px] font-bold lg:text-sm"}>{t(s.nameId)}</span>
                                        {s.taglineId && (
                                            <span className={`text-xs ${current ? "text-gray-300" : "text-gray-500"}`}>
                                                <span aria-hidden={true}>· </span>{t(s.taglineId)}
                                            </span>
                                        )}
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                    {script.scenarioScrollHint && <span data-testid="demo-scenario-scroll-hint" aria-hidden={true}
                        className="pointer-events-none absolute -right-3 top-0 flex h-11 w-12 items-center justify-end bg-gradient-to-l from-gray-200 via-gray-200/95 to-transparent pr-2 text-2xl font-bold text-gray-700 lg:hidden">↔</span>}
                </nav>
            )}
            <div className={"flex min-h-0 flex-1 flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-6"}>
                <section aria-label={t("demo.layout.diagram_label")} data-testid={"demo-stage"}
                         className={"min-h-0 flex-1 rounded-xl bg-white p-1 shadow-lg lg:flex-none lg:p-4"}>
                    <DemoMotionContext.Provider value={{reduced}}>
                        <svg key={`${scenario.id}-${step.id}-${orientation}-${cycle}`} data-replay-cycle={cycle}
                             viewBox={`0 0 ${width} ${height}`} preserveAspectRatio={"xMidYMid meet"}
                             role={"img"} aria-label={t(step.sceneId)}
                             className={"block h-full w-full lg:h-auto"}>
                            <Scene scenario={scenario} step={step} orientation={orientation}/>
                        </svg>
                    </DemoMotionContext.Provider>
                </section>
                <StepPanel scenario={scenario} stepIndex={stepIndex} step={step} goToStep={goToStep}
                           articleHref={`/single-post?post_id=${postId}`}/>
            </div>
        </div>
    )
}
