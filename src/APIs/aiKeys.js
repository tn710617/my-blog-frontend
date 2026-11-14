import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import useAxios from "./useAxios";

// AI 鑰匙管理(決策 18-1 第 6 點)。能力與拒絕清單的正本在後端 CLAUDE.md〈AI keys (draft-only access)〉,這裡不另寫。
// 明文只在產生的那一次回應裡(plain_text_token);列表不含明文,這一側也不把明文放進快取或 localStorage。
const AI_KEYS_QUERY_KEY = ['ai-keys']

export function useAiKeys(options = {}) {
    const axios = useAxios()
    return useQuery({
        queryKey: AI_KEYS_QUERY_KEY,
        queryFn: async () => {
            const res = await axios.get('ai-keys')
            return res.data.data
        },
        ...options
    })
}

export function useCreateAiKey() {
    const axios = useAxios()
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (name) => {
            const res = await axios.post('ai-keys', {name})
            return res.data.data
        },
        onSuccess: () => queryClient.invalidateQueries({queryKey: AI_KEYS_QUERY_KEY}),
    })
}

export function useRevokeAiKey() {
    const axios = useAxios()
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (id) => {
            await axios.delete(`ai-keys/${id}`)
        },
        onSuccess: () => queryClient.invalidateQueries({queryKey: AI_KEYS_QUERY_KEY}),
    })
}
