import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {useIntl} from "react-intl";
import toast from "react-hot-toast";
import useAxios from "./useAxios";
import {TRAVEL_PINS_QUERY_KEYS} from "./travel-pins";

// 管理者替自己的地圖點或旅程管理非公開連結(決策 24vsz-1 第 19 點):查看、產生、關掉。
// 以連結讀取那一支在 travel-pins.js 的 useSharedContent。API 契約正本:後端 TRAVEL_PINS_FRONTEND_API_GUIDE.md〈Private share links〉。
// kind 是 'pin' 或 'trip'。查詢鍵掛在旅遊標記底下,登入狀態一變跟著整組重設。
const PATHS = {pin: 'travel-pins', trip: 'travel-trips'};
const path = (kind, id) => `${PATHS[kind]}/${id}/share-link`;
export const shareLinkQueryKey = (kind, id) => [...TRAVEL_PINS_QUERY_KEYS.all, 'share-link', kind, id];

// 回 {token, created_at} 或 null(沒有有效連結)
export function useShareLink(kind, id, options = {}) {
    const axios = useAxios();

    return useQuery({
        queryKey: shareLinkQueryKey(kind, id),
        queryFn: async () => (await axios.get(path(kind, id))).data.data,
        enabled: id != null,
        staleTime: 5 * 60 * 1000,
        ...options,
    });
}

// 已有有效連結時後端回同一個(契約〈Private share links〉),不換新的
export function useCreateShareLink(kind, id) {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const axios = useAxios();

    return useMutation({
        mutationFn: async () => (await axios.post(path(kind, id))).data.data,
        onSuccess: (link) => queryClient.setQueryData(shareLinkQueryKey(kind, id), link),
        onError: () => toast.error(intl.formatMessage({id: 'travel_pins.share.toast_create_error'})),
    });
}

// 關掉後舊網址立刻失效;再產生是新的識別碼
export function useCloseShareLink(kind, id) {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const axios = useAxios();

    return useMutation({
        mutationFn: async () => {
            await axios.delete(path(kind, id));
        },
        onSuccess: () => queryClient.setQueryData(shareLinkQueryKey(kind, id), null),
        onError: () => toast.error(intl.formatMessage({id: 'travel_pins.share.toast_close_error'})),
    });
}
