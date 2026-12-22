import {useIntl} from "react-intl";
import {Link} from "react-router";
import portfolioData from "./portfolioData.json";
import AboutSection from "./AboutSection";
import {CARD_LINK_CLASS, FOCUS_RING, TEXT_LINK_CLASS} from "./aboutClass";

const CARD_CLASS = "flex flex-col gap-3 border rounded-xl shadow-xl bg-white overflow-hidden"

// 作品集卡片:圖、名稱、一句話介紹、技術標籤;完整介紹交給文章(決策 16-1 第 3 點)。
// 有 demo 的卡不能整張一個連結,「看 demo」「讀文章」要各自可點,圖與標題仍開文章(決策 31ve4-1 第 6 點)。
export default function Portfolio() {
    const intl = useIntl()
    const portfolios = intl.locale === "en" ? portfolioData.en : portfolioData.zh_TW
    const articleHref = (portfolio) => `/single-post?post_id=${portfolio.post_id}`
    const readArticle = `${intl.formatMessage({id: "about.portfolio.read_article"})} →`

    const image = (portfolio) => (
        <img src={portfolio.imageUrl} alt={portfolio.title}
             className={"w-full aspect-video object-cover"}/>
    )
    const title = (portfolio) => <h3 className={"font-bold text-2xl"}>{portfolio.title}</h3>
    const details = (portfolio) => (
        <>
            <p className={"grow"}>{portfolio.summary}</p>
            <ul className={"flex flex-wrap gap-1"}>
                {portfolio.tags.map(tag => (
                    <li key={tag}
                        className={"py-0.5 px-2 rounded-2xl text-xs font-semibold bg-slate-200"}>{tag}</li>
                ))}
            </ul>
        </>
    )

    return (
        <AboutSection id={"portfolio"} title={intl.formatMessage({id: "about.portfolio"})}>
            <div className={"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"}>
                {portfolios.map(portfolio => portfolio.demo ? (
                    <article key={portfolio.post_id} data-portfolio-card={true} className={CARD_CLASS}>
                        <a href={articleHref(portfolio)} target={"_blank"} rel={"noreferrer"}
                           className={`flex flex-col gap-3 hover:opacity-90 ${CARD_LINK_CLASS}`}>
                            {image(portfolio)}
                            <span className={"px-3"}>{title(portfolio)}</span>
                        </a>
                        <div className={"flex flex-col gap-2 px-3 pb-3 grow"}>
                            {details(portfolio)}
                            <div className={"flex flex-wrap items-center gap-x-4 gap-y-1"}>
                                <Link to={portfolio.demo}
                                      className={`inline-flex min-h-11 items-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white select-none transition hover:bg-indigo-500 active:scale-[0.98] active:bg-indigo-700 ${FOCUS_RING}`}>
                                    {intl.formatMessage({id: "about.portfolio.view_demo"})}
                                </Link>
                                <a href={articleHref(portfolio)} target={"_blank"} rel={"noreferrer"}
                                   className={`text-sm ${TEXT_LINK_CLASS}`}>
                                    {readArticle}
                                </a>
                            </div>
                        </div>
                    </article>
                ) : (
                    <a key={portfolio.post_id} data-portfolio-card={true}
                       href={articleHref(portfolio)}
                       target={"_blank"} rel={"noreferrer"}
                       className={`${CARD_CLASS} hover:shadow-2xl ${CARD_LINK_CLASS}`}>
                        {image(portfolio)}
                        <div className={"flex flex-col gap-2 px-3 pb-3 grow"}>
                            {title(portfolio)}
                            {details(portfolio)}
                            <span className={"text-sm text-blue-600"}>{readArticle}</span>
                        </div>
                    </a>
                ))}
            </div>
        </AboutSection>
    )
}
