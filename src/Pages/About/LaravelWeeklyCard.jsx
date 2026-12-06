import {useIntl} from "react-intl";
import {Link} from "react-router";
import {CARD_LINK_CLASS} from "./aboutClass";
import {isLaravelWeeklyLinked, laravelWeeklyHref, useLaravelWeeklyTagExists} from "./aboutData";

// Laravel 週報小卡(決策 18-1 第 10 點):講成一段完成的紀錄(2022–2025,Laravel 9 到 12),不寫「持續」。
// 中文介面連到依「Laravel 週報」標籤篩的首頁列表;英文介面那個列表必空(週報全是中文),
// 所以不給連結、改說明「中文寫成」。「關於我」文章年表區與年表頁都放這一張。
// 週報標籤在後台被刪掉時中英兩邊都不顯示;「英文沒有文章」不算被刪(決策 21vsz-1 第 14 點)。
export default function LaravelWeeklyCard() {
    const intl = useIntl()
    const tagExists = useLaravelWeeklyTagExists()
    if (tagExists !== true) return null
    const linked = isLaravelWeeklyLinked(intl.locale)
    const body = <>
        <span className={"font-bold text-lg"}>{intl.formatMessage({id: "about.weekly.card_title"})}</span>
        <span className={"text-sm text-gray-700"}>{intl.formatMessage({id: "about.weekly.card_body"})}</span>
        {linked
            ? <span className={"text-sm text-blue-600"}>{intl.formatMessage({id: "about.weekly.card_link"})} →</span>
            : <span className={"text-sm text-gray-500"}>{intl.formatMessage({id: "about.weekly.written_in_chinese"})}</span>}
    </>
    const className = "flex flex-col gap-1 rounded-xl border border-blue-200 bg-blue-50 p-4 shadow-sm"
    return linked
        ? <Link to={laravelWeeklyHref} data-testid={"laravel-weekly-card"}
                className={`${className} hover:bg-blue-100 active:bg-blue-200 ${CARD_LINK_CLASS}`}>{body}</Link>
        : <div data-testid={"laravel-weekly-card"} className={className}>{body}</div>
}
