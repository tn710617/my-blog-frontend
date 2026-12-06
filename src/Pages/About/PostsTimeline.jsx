import {useEffect, useMemo} from "react";
import {useIntl} from "react-intl";
import {Link} from "react-router";
import {CODING_CATEGORY_ID, useIndexGroupsPosts} from "../../APIs/posts";
import {useAuthStore} from "../../stores";
import AboutSection from "./AboutSection";
import {summarizeGroupedPosts} from "./Title";
import LaravelWeeklyCard from "./LaravelWeeklyCard";
import {FOCUS_RING, TEXT_LINK_CLASS} from "./aboutClass";

const RECENT_COUNT = 5

// 把 年 → 月 → 文章 的分組攤平,依年、月、日由新到舊排,取前幾篇。
export function latestPosts(groupedPosts, count = RECENT_COUNT) {
    const flat = []
    Object.entries(groupedPosts ?? {}).forEach(([year, yearObj]) => {
        Object.entries(yearObj.months ?? {}).forEach(([month, monthObj]) => {
            Object.values(monthObj.posts ?? {}).forEach(post => {
                flat.push({...post, sortKey: `${year}-${month}-${post.date}`, displayDate: `${year}.${month}.${post.date}`})
            })
        })
    })
    return flat
        .sort((a, b) => b.sortKey.localeCompare(a.sortKey) || b.id - a.id)
        .slice(0, count)
}

// 文章年表:總篇數、最近 5 篇、看全部(決策 16-1 第 3 點)。
// 只列程式技術分類、中英都列(決策 18-1 第 1 點:給資方看的文章歷史裡沒有生活文);「看全部文章」到年表頁(第 4 點)。
export default function PostsTimeline() {
    const intl = useIntl()
    const indexGroupedPosts = useIndexGroupsPosts({}, CODING_CATEGORY_ID)
    const userIsLoggedIn = useAuthStore((state) => state.isLoggedIn)

    useEffect(() => {
        indexGroupedPosts.refetch()
    }, [userIsLoggedIn]);

    const summary = indexGroupedPosts.isSuccess ? summarizeGroupedPosts(indexGroupedPosts.data) : null
    const recent = useMemo(
        () => indexGroupedPosts.isSuccess ? latestPosts(indexGroupedPosts.data) : [],
        [indexGroupedPosts.isSuccess, indexGroupedPosts.data]
    )

    return (
        <AboutSection id={"posts"} title={intl.formatMessage({id: "about.posts_history"})}>
            {summary &&
                <div className={"text-gray-500"}>{intl.formatMessage({id: "about.posts.total"}, {count: summary.total})}</div>}
            {/* lg 起最近 5 篇與週報小卡並排,寬螢幕不留大片空白;小卡不顯示時最近 5 篇佔滿整排 */}
            <div className={"flex flex-col gap-4 lg:flex-row lg:items-start"}>
                <div className={"min-w-0 flex-1 rounded-xl border p-4 bg-white shadow-lg flex flex-col gap-3"}>
                    <h3 className={"font-bold text-lg"}>{intl.formatMessage({id: "about.posts.recent"})}</h3>
                    <ul className={"flex flex-col divide-y"}>
                        {recent.map(post => (
                            <li key={post.id}>
                                <Link to={`/single-post?post_id=${post.id}`}
                                      className={`flex min-h-11 gap-4 py-2 px-2 -mx-2 items-baseline rounded hover:bg-slate-100 active:bg-slate-200 ${FOCUS_RING}`}>
                                    <span className={"text-sm text-gray-400 shrink-0 tabular-nums"}>
                                        {post.displayDate}
                                    </span>
                                    <span className={"font-semibold"}>{post.post_title}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <div>
                        <Link to={"/timeline"} className={`${TEXT_LINK_CLASS} text-sm`}>
                            {intl.formatMessage({id: "about.posts.view_all"})} →
                        </Link>
                    </div>
                </div>
                <div className={"lg:w-80 lg:shrink-0 empty:hidden"}><LaravelWeeklyCard/></div>
            </div>
        </AboutSection>
    )
}
