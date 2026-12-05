import {useIntl} from "react-intl";
import {BsEnvelope, BsLinkedin, BsMedium} from "react-icons/bs";
import avatar from "./logo.png"
import {getContacts} from "./aboutData";
import {getWorkExperiencesZhTw} from "./WorkExperiencesZhTw";
import portfolioData from "./portfolioData.json";
import {Link} from "react-router";
import {CODING_CATEGORY_ID, useIndexGroupsPosts} from "../../APIs/posts";
import {FOCUS_RING, PILL_CLASS} from "./aboutClass";
import {isLaravelWeeklyLinked, laravelWeeklyHref, useLaravelWeeklyTagExists} from "./aboutData";

// 文章年表的資料(各年 article_count)加總成篇數、取最早的一年;數字跟著實際公開文章走,不寫死。
export function summarizeGroupedPosts(groupedPosts) {
    const years = Object.keys(groupedPosts ?? {})
    if (years.length === 0) return null
    return {
        total: years.reduce((sum, year) => sum + Number(groupedPosts[year].article_count || 0), 0),
        since: years.sort()[0],
    }
}

export default function Title() {
    const intl = useIntl()
    const contacts = getContacts()
    // 篇數與「最近 5 篇」同一個算法:只算程式技術分類、中英都算(決策 18-1 第 1 點)
    const groupedPosts = useIndexGroupsPosts({}, CODING_CATEGORY_ID)
    const summary = groupedPosts.isSuccess ? summarizeGroupedPosts(groupedPosts.data) : null
    const weeklyTagExists = useLaravelWeeklyTagExists()

    const contactLinks = [
        contacts.email && {key: "email", href: `mailto:${contacts.email}`, icon: <BsEnvelope/>},
        contacts.linkedin && {key: "linkedin", href: contacts.linkedin, icon: <BsLinkedin/>},
        contacts.medium && {key: "medium", href: contacts.medium, icon: <BsMedium/>},
    ].filter(Boolean)

    const stats = [
        summary && intl.formatMessage({id: "about.stats.since"}, {year: summary.since}),
        summary && intl.formatMessage({id: "about.stats.posts"}, {count: summary.total}),
        intl.formatMessage({id: "about.stats.experiences"}, {count: getWorkExperiencesZhTw().length}),
        intl.formatMessage({id: "about.stats.portfolios"}, {count: portfolioData.zh_TW.length}),
    ].filter(Boolean).map(text => ({key: text, content: text}))
    // 週報那一格(決策 18-1 第 10 點):完成的紀錄。中文介面連到依「Laravel 週報」標籤篩的列表;
    // 英文介面那個列表必空(週報全是中文),只留文字並補一句「中文寫成」。
    // 週報標籤在後台被刪掉時這一格中英都不顯示(決策 21vsz-1 第 14 點)
    const weeklyText = intl.formatMessage({id: "about.stats.weekly"})
    if (weeklyTagExists === true) stats.push({
        key: "weekly",
        content: isLaravelWeeklyLinked(intl.locale)
            ? <Link to={laravelWeeklyHref}
                    className={`relative rounded text-blue-600 hover:underline active:text-blue-800 after:absolute after:inset-x-0 after:-inset-y-3 after:content-[''] ${FOCUS_RING}`}>{weeklyText}</Link>
            : <span className={"inline-flex flex-wrap gap-x-1"}>
                <span>{weeklyText}</span>
                <span className={"text-gray-400"}>{intl.formatMessage({id: "about.weekly.written_in_chinese"})}</span>
            </span>,
    })

    return (
        <header className={"flex flex-col md:flex-row items-center gap-6"}>
            <img className={"rounded-xl xl:w-48 xl:h-48 md:w-36 md:h-36 w-24 h-24 object-cover shrink-0"} src={avatar}
                 alt={"avatar"}/>
            <div className={"flex flex-col items-center md:items-start gap-3 text-center md:text-left"}>
                <h1 className={"font-bold text-4xl"}>{intl.formatMessage({id: "about.name"})}</h1>
                <div className={"text-2xl"}>{intl.formatMessage({id: "about.job_title"})}</div>
                <p className={"text-gray-700 max-w-2xl"}>{intl.formatMessage({id: "about.position"})}</p>
                <div className={"flex flex-wrap justify-center md:justify-start gap-2"}>
                    {contactLinks.map(({key, href, icon}) => (
                        <a key={key} href={href} target={key === "email" ? undefined : "_blank"} rel={"noreferrer"}
                           className={`${PILL_CLASS} border-2 border-blue-400 bg-slate-200 hover:bg-slate-400 active:bg-slate-500`}>
                            {icon}
                            <span>{intl.formatMessage({id: `about.contact.${key}`})}</span>
                        </a>
                    ))}
                </div>
                <ul className={"flex flex-wrap justify-center md:justify-start gap-x-2 text-gray-500 text-sm"}>
                    {stats.map((stat, index) => (
                        <li key={stat.key} className={"flex gap-2"}>
                            {index > 0 && <span aria-hidden={"true"}>·</span>}
                            <span>{stat.content}</span>
                        </li>
                    ))}
                </ul>
            </div>
        </header>
    )
}
