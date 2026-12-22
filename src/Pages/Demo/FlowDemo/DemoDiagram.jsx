import {useIntl} from "react-intl";

// 手機寬方塊一欄由上往下排,不改成並排(決策 31ve4-1 第 16 點)。
export default function DemoDiagram({script, scenario, step}) {
    const intl = useIntl()

    return (
        <section aria-label={intl.formatMessage({id: "demo.layout.diagram_label"})}
                 className={"rounded-xl bg-white p-2 shadow-lg lg:p-6"}>
            <ol className={"grid grid-cols-1 gap-1 lg:grid-cols-3 lg:gap-4"}>
                {scenario.nodes.map(id => {
                    const order = step.route.indexOf(id) + 1
                    const active = order > 0
                    const mark = step.marks?.[id]
                    return (
                        <li key={id} data-testid={`demo-node-${id}`} data-active={active}
                            className={`flex min-h-8 items-center gap-2 rounded-lg border-2 px-2.5 py-0.5 transition-colors duration-300 lg:min-h-24 lg:flex-col lg:justify-center lg:gap-2 lg:px-3 lg:py-3 lg:text-center ${
                                active ? "border-indigo-500 bg-indigo-50 text-gray-900" : "border-gray-200 bg-white text-gray-400"
                            } ${mark?.pulse ? "animate-pulse motion-reduce:animate-none" : ""}`}>
                            {active ? (
                                <span className={"flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white"}>
                                    <span aria-hidden={true}>{order}</span>
                                    <span className={"sr-only"}>{intl.formatMessage({id: "demo.layout.stop"}, {order})}</span>
                                </span>
                            ) : (
                                <span aria-hidden={true} className={"h-6 w-6 shrink-0 rounded-full border-2 border-dashed border-gray-200"}/>
                            )}
                            <span className={"min-w-0 break-words text-sm font-semibold lg:text-base"}>
                                {intl.formatMessage({id: script.nodes[id]})}
                            </span>
                            {mark && (
                                <span className={"ml-auto shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 lg:ml-0"}>
                                    {intl.formatMessage({id: mark.labelId})}
                                </span>
                            )}
                        </li>
                    )
                })}
            </ol>
        </section>
    )
}
