import {Link} from "react-router";
import {useIntl} from "react-intl";
import usePageMeta from "../hooks/usePageMeta";

// 找不到頁(決策 17-1 第 5 點,票 13):網址不存在、文章不存在或不公開時顯示,文字跟著語系。
// 只改畫面,伺服器回的狀態碼不在這張票(票面〈明確不在本票〉)。
export default function NotFound() {
    const intl = useIntl()
    const title = intl.formatMessage({id: "not_found.title"})
    usePageMeta(title)

    return (
        <div className={"m-4 flex justify-center"} data-testid={"not-found"}>
            <div className={"flex flex-col items-center gap-4 rounded-xl w-full 2xl:w-7/12 shadow-xl bg-gray-50 px-4 py-16 text-center"}>
                <div className={"text-6xl font-bold text-gray-300"}>404</div>
                <h1 className={"font-semibold text-3xl"}>{title}</h1>
                <p className={"text-gray-500"}>{intl.formatMessage({id: "not_found.message"})}</p>
                <Link to={"/"}
                      className={"mt-2 rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-500"}>
                    {intl.formatMessage({id: "not_found.back_home"})}
                </Link>
            </div>
        </div>
    )
}
