import {useEffect, useMemo, useState} from "react";
import {useIntl} from "react-intl";
import {Link} from "react-router";
import {CODING_CATEGORY_ID, useIndexGroupsPosts} from "../../APIs/posts";
import {useAuthStore} from "../../stores";
import usePageMeta from "../../hooks/usePageMeta";
import useIsDesktop from "../../hooks/useIsDesktop";
import LaravelWeeklyCard from "../About/LaravelWeeklyCard";
import {PILL_CLASS} from "../About/aboutClass";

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

// 文章年表頁(決策 18-1 第 4 點):依年分段、預設全展開、年份跳轉(手機寬在列表上方、電腦寬在左側欄,票 35vsz);每篇一行(日期、可點的標題、語系);
// 每年一條篇數長條;預設只列程式技術,「含生活文」開關只在登入後出現(需求方:只有自己會用到)。
export default function Timeline() {
    const intl = useIntl()
    usePageMeta(intl.formatMessage({id: "timeline.title"}))
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn)
    const isDesktop = useIsDesktop()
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

    // 年份跳轉:手機寬黏在列表上方、一排左右滑,不會折成好幾排一起黏在上方吃掉畫面;
    // lg 起搬到左側欄、折行排(側欄整個跟著捲動)
    const yearNav = sections.length > 0 &&
        <nav aria-label={intl.formatMessage({id: "timeline.year_nav"})}
             className={isDesktop ? "" : "sticky top-0 z-10 -mx-4 px-4 sm:-mx-8 sm:px-8 bg-gray-50/90 backdrop-blur-sm"}>
            <ul className={`flex gap-2 py-1 ${isDesktop ? "flex-wrap" : "overflow-x-auto no-scrollbar"}`}>
                {sections.map(section => (
                    <li key={section.year} className={"shrink-0"}>
                        <a href={`#year-${section.year}`}
                           className={`${PILL_CLASS} border-2 border-blue-400 bg-slate-200 hover:bg-slate-400 active:bg-slate-500`}>
                            {section.year}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>

    // 手機寬一欄:標題、年份跳轉、週報小卡、各年;lg 起整頁最寬 max-w-6xl 置中,
    // 左邊一欄放年份跳轉與週報小卡、跟著捲動(sticky),右邊是各年列表(票 35vsz,決策 23vsz-1 第 2、6 點)。
    // 兩種排法由 useIsDesktop 擇一畫,頁上只有一份年份跳轉
    return (
        <div className={"mx-auto flex w-full max-w-6xl flex-col gap-6 px-3 pt-4 pb-12 lg:flex-row lg:items-start lg:px-6 lg:pt-8"}>
            {isDesktop &&
                <aside className={"lg:sticky lg:top-24 flex flex-col gap-4 lg:w-72 lg:shrink-0"}>
                    {yearNav}
                    <LaravelWeeklyCard/>
                </aside>}
            <div className={"flex flex-col w-full min-w-0 flex-1 gap-6 rounded-xl px-4 sm:px-8 py-7 shadow-xl bg-gray-50"}>
                <header className={"flex flex-col gap-2"}>
                    <h1 className={"font-bold text-3xl"}>{intl.formatMessage({id: "timeline.title"})}</h1>
                    {groupedPosts.isSuccess &&
                        <p className={"text-gray-500"}>{intl.formatMessage({id: "about.posts.total"}, {count: total})}</p>}
                    {isLoggedIn &&
                        <label className={"-mx-2 flex min-h-11 w-fit items-center gap-2 rounded-lg px-2 text-sm text-gray-700 cursor-pointer select-none transition-colors hover:bg-slate-200 active:bg-slate-300 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo-500"}>
                            <input type={"checkbox"} checked={includeLife}
                                   onChange={(event) => setIncludeLife(event.target.checked)}
                                   className={"h-5 w-5 cursor-pointer focus-visible:outline-none"}/>
                            {intl.formatMessage({id: "timeline.include_life"})}
                        </label>}
                </header>

                {!isDesktop && yearNav}
                {!isDesktop && <LaravelWeeklyCard/>}

                {groupedPosts.isError &&
                    <p className={"text-red-600"}>{intl.formatMessage({id: "timeline.load_failed"})}</p>}

                {sections.map(section => (
                    <section key={section.year} id={`year-${section.year}`} aria-labelledby={`year-${section.year}-title`}
                             className={"flex flex-col gap-3 scroll-mt-20 lg:scroll-mt-24"}>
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
                        <ul className={"flex flex-col divide-y rounded-xl border bg-white shadow-sm"}>
                            {section.posts.map(post => (
                                // 整列可點:標題連結的 after: 墊層鋪滿這一列(同首頁文章卡片的做法,票 34vsz)
                                <li key={post.id}
                                    className={"group relative flex min-h-11 flex-wrap items-baseline gap-x-4 gap-y-1 px-3 py-2.5 transition-colors hover:bg-slate-50 active:bg-slate-100 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo-500"}>
                                    <span className={"text-sm text-gray-400 shrink-0 tabular-nums"}>{post.displayDate}</span>
                                    <Link to={`/single-post?post_id=${post.id}`}
                                          className={"min-w-0 flex-1 font-semibold break-words select-none hover:text-blue-600 group-hover:text-blue-600 active:text-blue-800 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"}>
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
