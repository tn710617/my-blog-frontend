import React from "react";
import dayjs from "dayjs";
import {useIntl} from "react-intl";
import {Link} from "react-router";
import {MdOutlineRateReview} from "react-icons/md";
import {useDrafts} from "../../APIs/posts";

// 待審草稿(決策 18-1 第 5 點):不分語系;點進文章頁,在文章頁選單按「發布」。待審的修訂版在 PendingRevisions(決策 31ve4-1 第 13 點)。
export default function PendingDrafts() {
    const intl = useIntl()
    const drafts = useDrafts()
    const list = drafts.data ?? []

    return (
        <section id="drafts" aria-labelledby="settings-drafts-title" className="rounded-xl bg-white p-6 shadow-lg">
            <div className="flex items-center gap-2 border-b-2 border-black pb-4">
                <MdOutlineRateReview className="text-2xl text-amber-600" aria-hidden="true"/>
                <h2 id="settings-drafts-title" className="text-xl font-semibold">{intl.formatMessage({id: 'settings.drafts.title'})}</h2>
                {drafts.isSuccess &&
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-sm font-medium text-amber-800">{list.length}</span>}
            </div>
            <p className="mt-4 text-sm text-gray-600">{intl.formatMessage({id: 'settings.drafts.description'})}</p>

            {drafts.isLoading && <p className="mt-6 text-gray-500">{intl.formatMessage({id: 'settings.loading'})}</p>}
            {drafts.isError && <p className="mt-6 text-red-600">{intl.formatMessage({id: 'settings.load_failed'})}</p>}
            {drafts.isSuccess && list.length === 0 &&
                <p className="mt-6 rounded-lg bg-gray-50 p-4 text-center text-gray-500">{intl.formatMessage({id: 'settings.drafts.empty'})}</p>}

            {list.length > 0 &&
                <ul className="-mx-2 mt-6 divide-y divide-gray-100">
                    {list.map((post) => (
                        <li key={post.id}>
                            <Link to={`/single-post?post_id=${post.id}`}
                                  className="flex min-h-11 flex-col gap-1 rounded px-2 py-3 transition-colors hover:bg-slate-50 active:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 sm:flex-row sm:items-baseline sm:gap-4">
                                <span className="shrink-0 text-sm tabular-nums text-gray-400">{dayjs(post.created_at).format('YYYY-MM-DD')}</span>
                                <span className="font-semibold text-gray-900 break-words">{post.post_title}</span>
                                <span className="shrink-0 text-xs text-gray-500">{post.locale}</span>
                            </Link>
                        </li>
                    ))}
                </ul>}
        </section>
    )
}
