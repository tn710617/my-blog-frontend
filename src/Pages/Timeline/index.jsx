import {useEffect, useMemo, useState} from "react";
import {useIntl} from "react-intl";
import {Link} from "react-router";
import {CODING_CATEGORY_ID, useIndexGroupsPosts} from "../../APIs/posts";
import {useAuthStore} from "../../stores";
import usePageMeta from "../../hooks/usePageMeta";
import LaravelWeeklyCard from "../About/LaravelWeeklyCard";

// 把 年 → 月 → 文章 的分組整理成「一年一段」:年新到舊,每年裡依月、日新到舊。
export function toYearSections(groupedPosts) {
    return Object.entries(groupedPosts ?? {})
        .map(([year, yearObj]) => {
            const posts = []
            Object.entries(yearObj.months ?? {}).forEach(([month, monthObj]) => {
                Object.values(monthObj.posts ?? {}).forEach(post => {
                    posts.push({...post, sortKey: `${month}-${post.date}`, displayDate: `${year}.${month}.${post.date}`})
                })
            })
            posts.sort((a, b) => b.sortKey.localeCompare(a.sortKey) || b.id - a.id)
            return {year, count: posts.length, posts}
        })
        .sort((a, b) => b.year.localeCompare(a.year))
}

// 文章年表頁(決策 18-1 第 4 點):依年分段、預設全展開、上方年份跳轉;每篇一行(日期、可點的標題、語系);
// 每年一條篇數長條;預設只列程式技術,「含生活文」開關只在登入後出現(需求方:只有自己會用到)。
export default function Timeline() {
    const intl = useIntl()
    usePageMeta(intl.formatMessage({id: "timeline.title"}))
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn)
    const [includeLife, setIncludeLife] = useState(false)

    useEffect(() => {
        if (!isLoggedIn) setIncludeLife(false)
    }, [isLoggedIn]);

    const groupedPosts = useIndexGroupsPosts({}, includeLife ? null : CODING_CATEGORY_ID)
    const sections = useMemo(
        () => groupedPosts.isSuccess ? toYearSections(groupedPosts.data) : [],
        [groupedPosts.isSuccess, groupedPosts.data]
    )
    const maxCount = Math.max(1, ...sections.map(section => section.count))
    const total = sections.reduce((sum, section) => sum + section.count, 0)

    return (
        <div className={"m-4 flex justify-center"}>
            <div className={"flex flex-col w-full min-w-0 max-w-4xl gap-6 rounded-xl px-4 sm:px-8 py-7 shadow-xl bg-gray-50"}>
                <header className={"flex flex-col gap-2"}>
                    <h1 className={"font-bold text-3xl"}>{intl.formatMessage({id: "timeline.title"})}</h1>
                    {groupedPosts.isSuccess &&
                        <p className={"text-gray-500"}>{intl.formatMessage({id: "about.posts.total"}, {count: total})}</p>}
                    {isLoggedIn &&
                        <label className={"flex items-center gap-2 text-sm text-gray-700 cursor-pointer"}>
                            <input type={"checkbox"} checked={includeLife}
                                   onChange={(event) => setIncludeLife(event.target.checked)}/>
                            {intl.formatMessage({id: "timeline.include_life"})}
                        </label>}
                </header>

                {sections.length > 0 &&
                    <nav aria-label={intl.formatMessage({id: "timeline.year_nav"})}
                         className={"flex flex-wrap gap-2 sticky top-16 z-10 bg-gray-50/90 backdrop-blur-sm py-2"}>
                        {sections.map(section => (
                            <a key={section.year} href={`#year-${section.year}`}
                               className={"py-1 px-3 border-2 border-blue-400 rounded-2xl text-sm font-semibold bg-slate-200 hover:bg-slate-400 transition-colors"}>
                                {section.year}
                            </a>
                        ))}
                    </nav>}

                <LaravelWeeklyCard/>

                {groupedPosts.isError &&
                    <p className={"text-red-600"}>{intl.formatMessage({id: "timeline.load_failed"})}</p>}

                {sections.map(section => (
                    <section key={section.year} id={`year-${section.year}`} aria-labelledby={`year-${section.year}-title`}
                             className={"flex flex-col gap-3 scroll-mt-32"}>
                        <div className={"flex flex-col gap-1"}>
                            <div className={"flex items-baseline justify-between gap-4"}>
                                <h2 id={`year-${section.year}-title`} className={"font-bold text-2xl"}>{section.year}</h2>
                                <span data-testid={`year-count-${section.year}`} className={"text-sm text-gray-500 tabular-nums"}>
                                    {intl.formatMessage({id: "timeline.year_count"}, {count: section.count})}
                                </span>
                            </div>
                            <div className={"h-2 w-full rounded-full bg-slate-200"} aria-hidden={"true"}>
                                <div data-testid={`year-bar-${section.year}`} className={"h-2 rounded-full bg-blue-400"}
                                     style={{width: `${Math.round(section.count / maxCount * 100)}%`}}/>
                            </div>
                        </div>
                        <ul className={"flex flex-col divide-y rounded-xl border bg-white px-3 shadow-sm"}>
                            {section.posts.map(post => (
                                <li key={post.id} className={"flex flex-wrap items-baseline gap-x-4 gap-y-1 py-2"}>
                                    <span className={"text-sm text-gray-400 shrink-0 tabular-nums"}>{post.displayDate}</span>
                                    <Link to={`/single-post?post_id=${post.id}`}
                                          className={"min-w-0 flex-1 font-semibold break-words hover:text-blue-600 hover:underline"}>
                                        {post.post_title}
                                    </Link>
                                    <span className={"text-xs text-gray-500 shrink-0"}>{post.locale}</span>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        </div>
    )
}
