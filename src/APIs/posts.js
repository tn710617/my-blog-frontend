import {useInfiniteQuery, useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import queryString from "query-string";
import {useIntl} from "react-intl";
import useAxios from "./useAxios";

// 「程式技術」分類的編號(後端 CategorySeeder:1 全部、2 coding、3 life)。
// 「關於我」與年表頁預設只列這一類(決策 18-1 第 1、4 點)。
export const CODING_CATEGORY_ID = 2

// 文章年表的資料(年 → 月 → 文章,不分語系)。categoryId 給了就只取那一個分類(決策 18-1 第 1、4 點)。
export function useIndexGroupsPosts(options = {}, categoryId = null) {
    const intl = useIntl()
    const axios = useAxios()
    return useQuery({
        queryKey: ['grouped-posts', 'category', categoryId, 'locale', intl.locale],
        queryFn: async () => {
            const queryObject = {
                locale: intl.locale,
                category_id: categoryId ?? undefined,
            }
            const query = queryString.stringify(queryObject, {arrayFormat: 'bracket'})
            const res = await axios.get(`grouped-posts?${query}`)
            return res.data.data
        },
        ...options
    })
}

export function useDeletePost() {
    const axios = useAxios()
    return useMutation({
        mutationFn: async (postId) => {
            const res = await axios.delete(`posts/${postId}`)
            return res.data.data
        },
    })
}

export function useUpdatePost() {
    const axios = useAxios()
    const queryClient = useQueryClient()
    return useMutation({
        networkMode: 'always',
        mutationFn: async (data) => {
            const res = await axios.put(`posts/${data.postId}`, data)
            return res.data.data
        },
        // 改成草稿或把草稿改成公開 / 不公開,待審清單與導覽列篇數都要跟上(決策 18-1 第 5 點)
        onSuccess: () => queryClient.invalidateQueries({queryKey: DRAFTS_QUERY_KEY}),
    })
}

export function useInfinitePosts(options = {}, categoryId = null, tagIds = [], sort = null, search = null) {
    const intl = useIntl()
    const axios = useAxios()
    return useInfiniteQuery({
        queryKey: ['posts', 'category', categoryId, 'tags', tagIds, 'sort', sort, 'search', search, 'locale', intl.locale],
        queryFn: async ({pageParam}) => {
            const queryObject = {
                category_id: categoryId,
                tag_ids: tagIds,
                sort: sort,
                page: pageParam,
                search: search,
                locale: intl.locale
            }
            const query = queryString.stringify(queryObject, {arrayFormat: 'bracket'})
            const res = await axios.get(`posts?${query}`)
            return res.data
        },
        initialPageParam: 0,
        getNextPageParam: (lastPage) => {
            const currentPage = lastPage.meta.current_page
            const nextPage = currentPage + 1
            const finalPage = lastPage.meta.last_page
            return nextPage > finalPage ? null : nextPage
        },
        ...options
    })
}

export function useIndexPosts(options = {}, page = 1, categoryId = null, tagIds = [], sort = null, search = null) {
    const intl = useIntl()
    const axios = useAxios()
    return useQuery({
        queryKey: ['posts', 'category', categoryId, 'tags', tagIds, 'sort', sort, 'page', page, 'search', search, 'locale', intl.locale],
        queryFn: async () => {
            const queryObject = {
                category_id: categoryId,
                tag_ids: tagIds,
                sort: sort,
                page: page,
                search: search,
                locale: intl.locale
            }
            const query = queryString.stringify(queryObject, {arrayFormat: 'bracket'})
            const res = await axios.get(`posts?${query}`)
            return res.data
        },
        ...options
    })
}

export function useShowPost(id, options = {}) {
    const intl = useIntl()
    const axios = useAxios()
    return useQuery({
        queryKey: ['posts', id, 'locale', intl.locale],
        queryFn: async () => {
            const queryObject = {
                locale: intl.locale
            }
            const query = queryString.stringify(queryObject, {arrayFormat: 'bracket'})
            const res = await axios.get(`posts/${id}?${query}`)
            return res.data.data
        },
        ...options
    })
}

export function useStorePost() {
    const axios = useAxios()
    const queryClient = useQueryClient()
    return useMutation({
        networkMode: 'always',
        mutationFn: async (data) => {
            const res = await axios.post('posts', data)
            return res.data.data
        },
        // 建立草稿後,待審清單與導覽列篇數要跟上(決策 18-1 第 5 點)
        onSuccess: () => queryClient.invalidateQueries({queryKey: DRAFTS_QUERY_KEY}),
    })
}
export function useSemanticSearchPosts(query = "", options = {}) {
    const intl = useIntl()
    const axios = useAxios()
    return useQuery({
        queryKey: ['semantic-posts', 'query', query, 'locale', intl.locale],
        queryFn: async () => {
            const queryObject = {
                query: query,
                locale: intl.locale
            }
            const queryStr = queryString.stringify(queryObject)
            const res = await axios.get(`posts/semantic-search?${queryStr}`)
            return res.data
        },
        // Shape into the same {pages:[{data}]} structure as the infinite query so the
        // result dropdown/components can be reused. Semantic results are a single top-N page.
        select: (res) => ({pages: [{data: res.data}]}),
        enabled: query !== "",
        // Each query hits the embedding API server-side; reuse the cached result for repeat searches.
        staleTime: 5 * 60 * 1000,
        ...options
    })
}

// 相關文章(票 15,決策 17-1 第 8 點):與本篇至少共用一個標籤、最新的、不含本篇,最多 limit 篇。
// 用首頁同一支文章列表 API:後端對 tag_ids 是 whereHas('tags', whereIn ids),也就是「有一個就算」,
// 所以一次把本篇所有標籤送出去就是「至少共用一個」;預設依 created_at 由新到舊,取第一頁(10 篇)就夠挑 3 篇。
// 登入的人列表會拿到不公開的文章,這裡一律濾掉,跟讀者看到的一樣。
// 語系照「本篇」的(postLocale),不照介面語系:讀英文文章就推英文文章,本篇的另一語系譯本也因此不會被列進來
// (票 15 拷問,需求方拍板)。本篇沒帶語系時才退回介面語系。
export function useRelatedPosts(postId, tagIds = [], postLocale, limit = 3, options = {}) {
    const intl = useIntl()
    const axios = useAxios()
    const locale = postLocale || intl.locale
    return useQuery({
        queryKey: ['related-posts', postId, 'tags', tagIds, 'locale', locale],
        queryFn: async () => {
            const query = queryString.stringify({tag_ids: tagIds, locale}, {arrayFormat: 'bracket'})
            const res = await axios.get(`posts?${query}`)
            return res.data.data
        },
        select: (posts) => posts
            .filter((post) => String(post.id) !== String(postId) && post.is_public !== false)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, limit),
        enabled: tagIds.length > 0,
        ...options
    })
}

// 待審草稿(決策 18-1 第 5 點):不分語系。後台設定頁的待審草稿區用它;導覽列入口的篇數是它加上待審修訂版(決策 31ve4-1 第 13 點)。
export const DRAFTS_QUERY_KEY = ['drafts']

export function useDrafts(options = {}) {
    const axios = useAxios()
    return useQuery({
        queryKey: DRAFTS_QUERY_KEY,
        queryFn: async () => {
            const res = await axios.get('posts/drafts')
            return res.data.data
        },
        ...options
    })
}

// 發布一篇草稿(決策 18-1 第 2 點)。後端只對草稿有效;勾了 Medium 轉發的在這一刻才轉。
export function usePublishPost() {
    const axios = useAxios()
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (postId) => {
            const res = await axios.post(`posts/${postId}/publish`)
            return res.data.data
        },
        onSuccess: () => {
            queryClient.invalidateQueries({queryKey: DRAFTS_QUERY_KEY})
            queryClient.invalidateQueries({queryKey: ['posts']})
            queryClient.invalidateQueries({queryKey: ['grouped-posts']})
        },
    })
}

// 文章修訂版(決策 31ve4-1 第 12、13 點):AI 鑰匙替公開文章送的修訂,待審區比對後發布或丟棄。
export const REVISIONS_QUERY_KEY = ['post-revisions']

export function useRevisions(options = {}) {
    const axios = useAxios()
    return useInfiniteQuery({
        queryKey: REVISIONS_QUERY_KEY,
        queryFn: async ({pageParam}) => {
            const res = await axios.get(`posts/revisions?${queryString.stringify({page: pageParam})}`)
            return res.data
        },
        initialPageParam: 1,
        getNextPageParam: (lastPage) => lastPage.meta.current_page < lastPage.meta.last_page ? lastPage.meta.current_page + 1 : null,
        ...options
    })
}

// 導覽列待審篇數的修訂那一半(決策 31ve4-1 第 13 點):後端分頁回應的 meta.total。
export function useRevisionsTotal() {
    const revisions = useRevisions()
    return revisions.data?.pages?.[0]?.meta?.total ?? 0
}

function withoutRevision(data, postId) {
    if (!data) return data
    const removed = data.pages.reduce((count, page) => count + page.data.filter((revision) => revision.post_id === postId).length, 0)
    return {
        ...data,
        pages: data.pages.map((page) => ({
            ...page,
            data: page.data.filter((revision) => revision.post_id !== postId),
            meta: {...page.meta, total: Math.max(0, page.meta.total - removed)},
        })),
    }
}

function useRevisionMutation(request, onSuccess) {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: request,
        onMutate: async ({postId}) => {
            await queryClient.cancelQueries({queryKey: REVISIONS_QUERY_KEY})
            const previous = queryClient.getQueryData(REVISIONS_QUERY_KEY)
            queryClient.setQueryData(REVISIONS_QUERY_KEY, (data) => withoutRevision(data, postId))
            return {previous}
        },
        onError: (error, variables, context) => {
            queryClient.setQueryData(REVISIONS_QUERY_KEY, context?.previous)
        },
        onSuccess,
        onSettled: () => queryClient.invalidateQueries({queryKey: REVISIONS_QUERY_KEY}),
    })
}

export function usePublishRevision() {
    const axios = useAxios()
    const queryClient = useQueryClient()
    return useRevisionMutation(
        async ({postId, version}) => (await axios.post(`posts/${postId}/revision/publish`, {version})).data.data,
        () => {
            queryClient.invalidateQueries({queryKey: ['posts']})
            queryClient.invalidateQueries({queryKey: ['grouped-posts']})
        },
    )
}

export function useDiscardRevision() {
    const axios = useAxios()
    return useRevisionMutation(
        async ({postId, version}) => axios.delete(`posts/${postId}/revision`, {data: {version}}),
    )
}

// 連文章用的挑選(旅遊地圖點與旅程,決策 24vsz-1 第 14 點):沿用文章列表的 `search`,
// 文章列表只回一個語系,所以中英各查一次、合在一起;每篇 {id, title, locale, is_unpublished}。沒打字不查。
export function usePostPicker(search, options = {}) {
    const axios = useAxios()
    const words = (search || '').trim()
    return useQuery({
        queryKey: ['post-picker', words],
        queryFn: async () => {
            const pages = await Promise.all(['zh-TW', 'en'].map((locale) =>
                axios.get(`posts?${queryString.stringify({search: words, locale})}`)))
            return pages.flatMap((res) => res.data.data.map((post) => ({id: post.id, title: post.post_title, locale: post.locale, is_unpublished: post.is_public === false})))
        },
        enabled: words.length > 0,
        staleTime: 60 * 1000,
        ...options
    })
}
