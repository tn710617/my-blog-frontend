import {useCallback, useMemo} from "react";
import {useLocation, useNavigate} from "react-router";

// 首頁文章列表的頁數、分類、排序、標籤放在網址上(決策 17-1 第 7 點,票 14):
// 重新整理、上一頁、把網址傳給別人,都回到同一頁同一個分類同一個排序。
// 網址形狀:/?category=2&sort=updated_at&page=3&tags=5&tags=8;等於預設值的那幾樣不寫進網址,
// 所以不帶參數的舊網址照舊是第一頁、全部分類、最新排序。
// 守它的是 src/Pages/Posts/__tests__/PostListUrl.test.js。

export const POST_LIST_PATH = "/"
// 分類 1 是「All」(後端 PostController 收到 category_id 為 1 時不篩分類)
export const DEFAULT_CATEGORY_ID = 1
export const DEFAULT_SORT = "created_at"
const SORTS = ["created_at", "updated_at"]

const DEFAULTS = {page: 1, categoryId: DEFAULT_CATEGORY_ID, sort: DEFAULT_SORT, tags: []}

function toPositiveInt(value, fallback) {
    return /^[1-9]\d*$/.test(value ?? "") ? Number(value) : fallback
}

// 網址查詢字串 → 列表參數;不合法的值當成沒帶
export function parsePostListParams(searchParams) {
    const sort = searchParams.get("sort")
    return {
        page: toPositiveInt(searchParams.get("page"), DEFAULTS.page),
        categoryId: toPositiveInt(searchParams.get("category"), DEFAULTS.categoryId),
        sort: SORTS.includes(sort) ? sort : DEFAULTS.sort,
        tags: searchParams.getAll("tags"),
    }
}

// 列表參數 → 首頁網址(等於預設值的不寫)
export function postListUrl({page = 1, categoryId = DEFAULT_CATEGORY_ID, sort = DEFAULT_SORT, tags = []} = {}) {
    const params = new URLSearchParams()
    if (Number(categoryId) !== DEFAULT_CATEGORY_ID) params.set("category", String(categoryId))
    if (sort !== DEFAULT_SORT) params.set("sort", sort)
    if (Number(page) !== 1) params.set("page", String(page))
    tags.forEach((tag) => params.append("tags", String(tag)))
    const search = params.toString()
    return search ? `${POST_LIST_PATH}?${search}` : POST_LIST_PATH
}

// 在首頁讀網址上的列表參數(不在首頁時是預設值);setParams 改其中幾樣並導到對應的首頁網址。
// 只要沒有明說 page,改了分類、排序或標籤就回到第一頁。
export default function usePostListParams() {
    const location = useLocation()
    const navigate = useNavigate()
    const isOnPostList = location.pathname === POST_LIST_PATH
    const params = useMemo(
        () => isOnPostList ? parsePostListParams(new URLSearchParams(location.search)) : DEFAULTS,
        [isOnPostList, location.search]
    )

    const setParams = useCallback((changes) => {
        navigate(postListUrl({...params, page: 1, ...changes}))
    }, [navigate, params])

    return {...params, setParams}
}
