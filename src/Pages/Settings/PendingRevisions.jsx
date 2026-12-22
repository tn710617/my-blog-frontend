import React, {useEffect, useState} from "react";
import dayjs from "dayjs";
import {useIntl} from "react-intl";
import {Link} from "react-router";
import toast from "react-hot-toast";
import {MdDifference} from "react-icons/md";
import ConfirmSheet from "../../Components/ConfirmSheet";
import Spinner from "../../Components/Spinner";
import {BUTTON} from "./controlClass";
import RevisionDiff from "./RevisionDiff";
import {useDiscardRevision, usePublishRevision, useRevisions} from "../../APIs/posts";

const PLACEHOLDER_DELAY_MS = 300

const FAILURE_BY_STATUS = {404: 'gone', 409: 'conflict', 422: 'title_taken'}

function useDelayedFlag(active) {
    const [visible, setVisible] = useState(false)
    useEffect(() => {
        if (!active) {
            setVisible(false)
            return undefined
        }
        const timer = setTimeout(() => setVisible(true), PLACEHOLDER_DELAY_MS)
        return () => clearTimeout(timer)
    }, [active])
    return visible
}

function RevisionCard({revision, onPublish, onDiscard}) {
    const intl = useIntl()
    const titleId = `revision-${revision.post_id}-title`
    return (
        <li>
            <article aria-labelledby={titleId} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                    <h3 id={titleId} className="min-w-0 break-words font-semibold text-gray-900">{revision.post_title}</h3>
                    <span className="shrink-0 text-xs text-gray-500">
                        {revision.post.locale} · {intl.formatMessage({id: 'settings.revisions.submitted_at'}, {time: dayjs(revision.updated_at).format('YYYY-MM-DD HH:mm')})}
                    </span>
                </div>
                <Link to={`/single-post?post_id=${revision.post_id}`}
                      className="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-indigo-700 underline-offset-2 hover:underline active:text-indigo-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500">
                    {intl.formatMessage({id: 'settings.revisions.open_post'})}
                </Link>

                <RevisionDiff original={revision.post} revised={revision}/>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:flex sm:justify-end">
                    <button type="button" onClick={() => onDiscard(revision)} className={`${BUTTON.danger} w-full sm:w-auto`}>
                        {intl.formatMessage({id: 'settings.revisions.discard_button'})}
                    </button>
                    <button type="button" onClick={() => onPublish(revision)} className={`${BUTTON.primary} w-full sm:w-auto`}>
                        {intl.formatMessage({id: 'settings.revisions.publish_button'})}
                    </button>
                </div>
            </article>
        </li>
    )
}

// 待審的文章修訂版(決策 31ve4-1 第 12、13 點):AI 鑰匙替公開文章送的修訂,與原文比對後發布(換進原文)或丟棄。
// 清單不做搜尋(決策 31ve4-1 第 13 點),後端分頁,這裡用「載入更多」接下一頁。
export default function PendingRevisions() {
    const intl = useIntl()
    const revisions = useRevisions()
    const publish = usePublishRevision()
    const discard = useDiscardRevision()
    const [confirming, setConfirming] = useState(null)
    const [failure, setFailure] = useState(null)
    const showPlaceholder = useDelayedFlag(revisions.isLoading)

    const list = revisions.data?.pages.flatMap((page) => page.data) ?? []
    const total = revisions.data?.pages?.[0]?.meta?.total ?? 0
    const forbidden = revisions.error?.response?.status === 403

    const run = async () => {
        if (!confirming) return
        const {action, revision} = confirming
        setConfirming(null)
        setFailure(null)
        const mutation = action === 'publish' ? publish : discard
        try {
            await mutation.mutateAsync({postId: revision.post_id, version: revision.version})
            toast.success(intl.formatMessage({id: `settings.revisions.${action === 'publish' ? 'published' : 'discarded'}`}))
        } catch (error) {
            setFailure(FAILURE_BY_STATUS[error?.response?.status] ?? 'action_failed')
        }
    }

    return (
        <section id="revisions" aria-labelledby="settings-revisions-title" className="rounded-xl bg-white p-6 shadow-lg">
            <div className="flex items-center gap-2 border-b-2 border-black pb-4">
                <MdDifference className="text-2xl text-emerald-600" aria-hidden="true"/>
                <h2 id="settings-revisions-title" className="text-xl font-semibold">{intl.formatMessage({id: 'settings.revisions.title'})}</h2>
                {revisions.isSuccess &&
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-sm font-medium text-emerald-800">{total}</span>}
            </div>
            <p className="mt-4 text-sm text-gray-600">{intl.formatMessage({id: 'settings.revisions.description'})}</p>

            {failure &&
                <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {intl.formatMessage({id: `settings.revisions.${failure}`})}
                </p>}

            {revisions.isLoading && showPlaceholder &&
                <div data-testid="revisions-placeholder" aria-hidden="true" className="mt-6 h-64 animate-pulse rounded-lg bg-gray-100"/>}
            {revisions.isLoading &&
                <p className="sr-only" role="status">{intl.formatMessage({id: 'settings.loading'})}</p>}

            {revisions.isError && forbidden &&
                <p className="mt-6 rounded-lg bg-amber-50 p-4 text-sm text-amber-800">{intl.formatMessage({id: 'settings.revisions.forbidden'})}</p>}
            {revisions.isError && !forbidden &&
                <div className="mt-6 flex flex-col items-start gap-3 rounded-lg bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-red-700">{intl.formatMessage({id: 'settings.load_failed'})}</p>
                    <button type="button" onClick={() => revisions.refetch()} className={BUTTON.secondary}>
                        {intl.formatMessage({id: 'settings.retry_button'})}
                    </button>
                </div>}

            {revisions.isSuccess && list.length === 0 &&
                <div className="mt-6 rounded-lg bg-gray-50 p-4 text-center text-sm text-gray-500">
                    <p>{intl.formatMessage({id: 'settings.revisions.empty'})}</p>
                    <p className="mt-1">{intl.formatMessage({id: 'settings.revisions.empty_next'})}</p>
                </div>}

            {list.length > 0 &&
                <ul className="mt-6 flex flex-col gap-4">
                    {list.map((revision) => (
                        <RevisionCard key={revision.post_id} revision={revision}
                                      onPublish={(r) => setConfirming({action: 'publish', revision: r})}
                                      onDiscard={(r) => setConfirming({action: 'discard', revision: r})}/>
                    ))}
                </ul>}

            {revisions.hasNextPage &&
                <div className="mt-4 flex justify-center">
                    <button type="button" onClick={() => revisions.fetchNextPage()} disabled={revisions.isFetchingNextPage}
                            className={`${BUTTON.secondary} w-full sm:w-auto`}>
                        {revisions.isFetchingNextPage && <Spinner className="text-gray-500"/>}
                        {intl.formatMessage({id: 'settings.revisions.load_more'})}
                    </button>
                </div>}

            <ConfirmSheet
                open={confirming !== null}
                onClose={() => setConfirming(null)}
                tone={confirming?.action === 'publish' ? 'info' : 'danger'}
                title={intl.formatMessage({id: `settings.revisions.confirm_${confirming?.action ?? 'publish'}.title`})}
                body={intl.formatMessage({id: `settings.revisions.confirm_${confirming?.action ?? 'publish'}.body`}, {title: confirming?.revision.post.post_title ?? ''})}
                confirmText={intl.formatMessage({id: `settings.revisions.${confirming?.action ?? 'publish'}_button`})}
                onConfirm={run}
            />
        </section>
    )
}
