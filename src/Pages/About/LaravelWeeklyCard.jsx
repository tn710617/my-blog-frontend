import {useIntl} from "react-intl";
import {Link} from "react-router";
import {laravelWeeklyHref} from "./aboutData";

// Laravel 週報小卡(決策 18-1 第 10 點):講成一段完成的紀錄(2022–2025,Laravel 9 到 12),不寫「持續」;
// 連到依「Laravel 週報」標籤篩的首頁列表。「關於我」文章年表區與年表頁都放這一張。
export default function LaravelWeeklyCard() {
    const intl = useIntl()
    return (
        <Link to={laravelWeeklyHref} data-testid={"laravel-weekly-card"}
              className={"flex flex-col gap-1 rounded-xl border border-blue-200 bg-blue-50 p-4 shadow-sm hover:bg-blue-100 transition-colors"}>
            <span className={"font-bold text-lg"}>{intl.formatMessage({id: "about.weekly.card_title"})}</span>
            <span className={"text-sm text-gray-700"}>{intl.formatMessage({id: "about.weekly.card_body"})}</span>
            <span className={"text-sm text-blue-600"}>{intl.formatMessage({id: "about.weekly.card_link"})} →</span>
        </Link>
    )
}
