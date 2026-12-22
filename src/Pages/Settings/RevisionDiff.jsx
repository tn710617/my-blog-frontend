import React, {useMemo, useState} from "react";
import {useIntl} from "react-intl";
import {diffText} from "./diffSegments";

const INSERTED = "rounded-sm bg-emerald-100 text-emerald-900 underline decoration-emerald-600 decoration-2 underline-offset-2"
const DELETED = "rounded-sm bg-red-100 text-red-800 line-through decoration-red-600 decoration-2"
const COLLAPSE_AT = 600
const KEEP = 200
const SCROLL_BOX = "max-h-[60vh] overflow-y-auto overscroll-contain whitespace-pre-wrap break-words rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm leading-relaxed text-gray-800"

function Segments({segments, show, expanded, onExpand}) {
    const intl = useIntl()
    return segments.map((segment, index) => {
        if (!show.includes(segment.type)) return null
        if (segment.type === 'insert') return <ins key={index} className={INSERTED}>{segment.text}</ins>
        if (segment.type === 'delete') return <del key={index} className={DELETED}>{segment.text}</del>
        if (segment.text.length <= COLLAPSE_AT || expanded.has(index)) return <span key={index}>{segment.text}</span>
        return (
            <span key={index}>
                {segment.text.slice(0, KEEP)}
                <button type="button" onClick={() => onExpand(index)}
                        className="my-2 flex min-h-11 w-full items-center justify-center rounded-md border border-dashed border-gray-300 bg-white px-3 text-xs font-medium text-gray-600 select-none transition-colors hover:bg-gray-100 active:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500">
                    {intl.formatMessage({id: 'settings.revisions.expand_unchanged'}, {count: segment.text.length - 2 * KEEP})}
                </button>
                {segment.text.slice(-KEEP)}
            </span>
        )
    })
}

function Block({label, segments, show, expanded, onExpand, testId}) {
    return (
        <section aria-label={label} data-testid={testId} className="min-w-0">
            <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</h4>
            <div className={SCROLL_BOX}>
                <Segments segments={segments} show={show} expanded={expanded} onExpand={onExpand}/>
            </div>
        </section>
    )
}

// 修訂版與目前公開的原文比對(決策 31ve4-1 第 13 點):電腦寬左右並排,手機寬併成一欄、刪掉與新增的字標在同一段裡。
export default function RevisionDiff({original, revised}) {
    const intl = useIntl()
    const title = useMemo(() => diffText(original.post_title, revised.post_title), [original.post_title, revised.post_title])
    const content = useMemo(() => diffText(original.post_content, revised.post_content), [original.post_content, revised.post_content])
    const [expanded, setExpanded] = useState(() => new Set())
    const expand = (index) => setExpanded((previous) => new Set(previous).add(index))
    const titleChanged = title.some((segment) => segment.type !== 'equal')
    const originalLabel = intl.formatMessage({id: 'settings.revisions.original'})
    const revisedLabel = intl.formatMessage({id: 'settings.revisions.revised'})
    const noop = () => {}

    return (
        <div className="mt-4 flex flex-col gap-3">
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
                <span><ins className={INSERTED}>{intl.formatMessage({id: 'settings.revisions.legend_inserted'})}</ins></span>
                <span><del className={DELETED}>{intl.formatMessage({id: 'settings.revisions.legend_deleted'})}</del></span>
            </p>

            <div data-testid="revision-unified" className="flex flex-col gap-3 lg:hidden">
                {titleChanged &&
                    <Block label={intl.formatMessage({id: 'settings.revisions.title_label'})} segments={title}
                           show={['equal', 'delete', 'insert']} expanded={new Set()} onExpand={noop}/>}
                <Block label={intl.formatMessage({id: 'settings.revisions.content_label'})} segments={content}
                       show={['equal', 'delete', 'insert']} expanded={expanded} onExpand={expand}/>
            </div>

            <div data-testid="revision-side-by-side" className="hidden gap-4 lg:grid lg:grid-cols-2">
                <section aria-label={originalLabel} className="flex min-w-0 flex-col gap-3">
                    <h4 className="text-sm font-semibold text-gray-700">{originalLabel}</h4>
                    {titleChanged &&
                        <Block label={intl.formatMessage({id: 'settings.revisions.title_label'})} segments={title}
                               show={['equal', 'delete']} expanded={new Set()} onExpand={noop}/>}
                    <Block label={intl.formatMessage({id: 'settings.revisions.content_label'})} segments={content}
                           show={['equal', 'delete']} expanded={expanded} onExpand={expand}/>
                </section>
                <section aria-label={revisedLabel} className="flex min-w-0 flex-col gap-3">
                    <h4 className="text-sm font-semibold text-gray-700">{revisedLabel}</h4>
                    {titleChanged &&
                        <Block label={intl.formatMessage({id: 'settings.revisions.title_label'})} segments={title}
                               show={['equal', 'insert']} expanded={new Set()} onExpand={noop}/>}
                    <Block label={intl.formatMessage({id: 'settings.revisions.content_label'})} segments={content}
                           show={['equal', 'insert']} expanded={expanded} onExpand={expand}/>
                </section>
            </div>
        </div>
    )
}
