import {useEffect, useRef} from "react";
import {useIntl} from "react-intl";
import {Link} from "react-router";
import usePageMeta from "../../../hooks/usePageMeta";
import useDemoStep from "./useDemoStep";
import DemoDiagram from "./DemoDiagram";
import StepPanel from "./StepPanel";
import {FOCUS_RING, TEXT_LINK_CLASS} from "./demoClass";

// 七張 demo 共用這個版型,每張只給一份劇本資料、不改這裡;示意聲明寫在這裡、不放進劇本(決策 31ve4-1 第 4、5 點)。
export default function FlowDemo({script}) {
    const intl = useIntl()
    const t = (id, values) => intl.formatMessage({id}, values)
    const {scenario, stepIndex, step, goToStep, searchFor} = useDemoStep(script)
    const project = t(script.nameId)
    const title = t("demo.layout.page_title", {project})
    usePageMeta(title)
    const postId = script.articlePostIds[intl.locale] ?? script.articlePostIds.en
    const scrollerRef = useRef(null)

    useEffect(() => {
        const scroller = scrollerRef.current
        if (!scroller || scroller.scrollHeight <= scroller.clientHeight) return
        const first = scroller.querySelector('[data-active="true"]')
        if (!first) return
        const offset = first.getBoundingClientRect().top - scroller.getBoundingClientRect().top
        scroller.scrollTop += offset - 8
    }, [scenario.id, stepIndex])

    return (
        <div data-testid={"demo-page"}
             className={"mx-auto flex w-full max-w-6xl flex-col gap-2 px-3 pt-2 h-[calc(100dvh-3.5rem-56px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] lg:h-auto lg:gap-5 lg:px-6 lg:py-8"}>
            <p role={"note"}
               className={"shrink-0 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs leading-snug text-amber-900 lg:py-2 lg:text-sm"}>
                {t("demo.layout.disclaimer")}
            </p>
            <h1 className={"shrink-0 text-lg font-bold leading-tight text-gray-900 lg:text-3xl"}>{title}</h1>
            {script.scenarios.length > 1 && (
                <nav aria-label={t("demo.layout.scenarios_label")} className={"shrink-0"}>
                    <ul className={"grid grid-cols-2 gap-2 lg:flex"}>
                        {script.scenarios.map(s => {
                            const current = s.id === scenario.id
                            return (
                                <li key={s.id} className={"min-w-0"}>
                                    <Link to={{search: searchFor(s.id, 0)}}
                                          aria-current={current ? "page" : undefined}
                                          className={`flex h-full min-h-11 flex-col justify-center rounded-xl border-2 px-3 py-1 text-left select-none transition active:scale-[0.98] ${FOCUS_RING} ${
                                              current
                                                  ? "border-gray-800 bg-gray-800 text-white hover:bg-gray-700 active:bg-gray-900"
                                                  : "border-gray-200 bg-white text-gray-700 hover:border-gray-400 active:bg-gray-100"
                                          }`}>
                                            <span className={"text-[13px] font-bold leading-tight lg:text-sm"}>{t(s.nameId)}</span>
                                            {s.taglineId && (
                                                <span className={`text-xs leading-tight ${current ? "text-gray-300" : "text-gray-500"}`}>{t(s.taglineId)}</span>
                                            )}
                                    </Link>
                                </li>
                            )
                        })}
                    </ul>
                </nav>
            )}
            <div className={"flex min-h-0 flex-1 flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-6"}>
                <div ref={scrollerRef} className={"flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain lg:overflow-visible"}>
                    <DemoDiagram script={script} scenario={scenario} step={step}/>
                    <div className={"flex flex-wrap gap-x-6 px-1"}>
                        <Link to={`/single-post?post_id=${postId}`} className={TEXT_LINK_CLASS}>
                            {t("demo.layout.read_article")}
                        </Link>
                        <Link to={"/about#portfolio"} className={TEXT_LINK_CLASS}>
                            {t("demo.layout.back_to_portfolio")}
                        </Link>
                    </div>
                </div>
                <StepPanel script={script} scenario={scenario} stepIndex={stepIndex} step={step} goToStep={goToStep}/>
            </div>
        </div>
    )
}
