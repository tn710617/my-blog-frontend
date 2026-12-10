import {useMutation, useQueries, useQuery, useQueryClient} from "@tanstack/react-query";
import {useIntl} from "react-intl";
import queryString from "query-string";
import useAxios from "./useAxios";
import {useAuthStore} from "../stores";

export function useIndexPopularTags(options = {}) {
    const intl = useIntl()
    const axios = useAxios()
    return useQuery({
        queryKey: ['popular-tags', 'locale', intl.locale],
        queryFn: async () => {
            const queryObject = {
                locale: intl.locale
            }
            const query = queryString.stringify(queryObject, {arrayFormat: 'bracket'})
            const res = await axios.get(`popular-tags?${query}`)
            return res.data.data
        },
        ...options
    })
}

export function useTags(options = {}) {
    const intl = useIntl()
    const axios = useAxios()
    return useQuery({
        queryKey: ['tags', 'locale', intl.locale],
        queryFn: async () => {
            const queryObject = {
                locale: intl.locale
            }
            const query = queryString.stringify(queryObject, {arrayFormat: 'bracket'})
            const res = await axios.get(`tags?${query}`)
            return res.data.data
        },
        ...options
    })
}

// 首頁補已選的冷門標籤時逐個查,不為它們抓全部標籤(決策 25vsz-1 第 3 點)
export function useTagsByIds(ids) {
    const axios = useAxios()
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn)
    return useQueries({
        queries: ids.map((id) => ({
            queryKey: ['tag', String(id), 'detail', isLoggedIn ? 'admin' : 'guest'],
            queryFn: async () => {
                const res = await axios.get(`tags/${id}`)
                return res.data.data
            },
            staleTime: 5 * 60 * 1000,
        })),
        combine: (results) => results
            .filter((result) => result.isSuccess)
            .map((result) => result.data)
            .filter((tag) => isLoggedIn || !tag.is_private),
    })
}

// ---- 標籤管理(決策 21vsz,票 25vsz)。契約正本在後端 CLAUDE.md〈Tags〉,這裡不另寫。

const invalidateTagLists = (queryClient) => Promise.all([
    queryClient.invalidateQueries({queryKey: ['tags']}),
    queryClient.invalidateQueries({queryKey: ['popular-tags']}),
    queryClient.invalidateQueries({queryKey: ['tag']}),
])

// 同名被擋時後端回 422 + conflicting_tag;取出撞到的那個標籤名,不是同名錯誤就回 null。
export function conflictingTagName(error) {
    return error?.response?.status === 422 ? (error.response.data?.conflicting_tag?.tag_name ?? null) : null
}

// 查一個標籤還在不在,不看介面語言(決策 21vsz-1 第 14 點)。
// 回 true(還在)/ false(被刪了,後端 404)/ undefined(還在查);查不到以外的錯誤當成還在,維持原本的畫面。
export function useTagExists(tagId) {
    const axios = useAxios()
    const query = useQuery({
        queryKey: ['tag', tagId],
        queryFn: async () => {
            try {
                await axios.get(`tags/${tagId}`)
                return true
            } catch (error) {
                if (error?.response?.status === 404) return false
                throw error
            }
        },
        staleTime: 5 * 60 * 1000,
    })
    if (query.isError) return true
    return query.data
}

export function useCreateTag() {
    const axios = useAxios()
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (tagName) => {
            const res = await axios.post('tags', {tag_name: tagName})
            return res.data.data
        },
        onSuccess: () => invalidateTagLists(queryClient),
    })
}

// 改名({id, tag_name})與切換私人({id, is_private})走同一支
export function useUpdateTag() {
    const axios = useAxios()
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async ({id, ...changes}) => {
            const res = await axios.patch(`tags/${id}`, changes)
            return res.data.data
        },
        onSuccess: () => invalidateTagLists(queryClient),
    })
}

export function useDeleteTag() {
    const axios = useAxios()
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (id) => {
            await axios.delete(`tags/${id}`)
        },
        onSuccess: () => invalidateTagLists(queryClient),
    })
}

// 刪除前的確認畫面用:當場數掛著它的文章(含草稿與不公開)
export function useTagPostCount(tagId, options = {}) {
    const axios = useAxios()
    return useQuery({
        queryKey: ['tag-post-count', tagId],
        queryFn: async () => {
            const res = await axios.get(`tags/${tagId}/post-count`)
            return res.data.data.post_count
        },
        enabled: tagId != null,
        staleTime: 0,
        gcTime: 0,
        ...options,
    })
}
