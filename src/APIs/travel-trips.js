import {useMemo} from "react";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {useIntl} from "react-intl";
import toast from "react-hot-toast";
import useAxios from "./useAxios";
import {TRAVEL_PINS_QUERY_KEYS, snapshotKey, useSharedContent, withOfflineSnapshot} from "./travel-pins";
import {useAuthStore} from "../stores";

// 旅程(決策 24vsz-1 第 15、16 點)。查詢鍵掛在旅遊標記底下:登入狀態一變,地圖頁把 TRAVEL_PINS_QUERY_KEYS.all
// 整組重設,旅程清單跟著重抓(訪客只拿得到裡面至少有一個公開點的旅程,第 18 點)。
// API 契約正本:後端 TRAVEL_PINS_FRONTEND_API_GUIDE.md〈Trips〉。
export const TRAVEL_TRIPS_QUERY_KEY = [...TRAVEL_PINS_QUERY_KEYS.all, 'trips'];

// 新建的在前;每一趟 {id, name, started_on, ended_on, videos, posts},沒有點的旅程起訖是 null。
// 網址帶一趟旅程的非公開連結時,那一趟換成連結讀回來的版本(起訖照全部的點算;訪客清單裡可能沒有它,決策 24vsz-1 第 19 點)。
export function useTravelTrips(options = {}) {
    const axios = useAxios();
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
    const {data: shared} = useSharedContent();

    const query = useQuery({
        queryKey: TRAVEL_TRIPS_QUERY_KEY,
        queryFn: () => withOfflineSnapshot(snapshotKey('trips', isLoggedIn), async () => (await axios.get('travel-trips')).data.data),
        staleTime: 5 * 60 * 1000,
        ...options,
    });

    const sharedTrip = shared?.type === 'trip' ? shared.trip : null;
    const data = useMemo(() => {
        if (!sharedTrip || query.data === undefined) return query.data;
        return [sharedTrip, ...query.data.filter((trip) => trip.id !== sharedTrip.id)];
    }, [query.data, sharedTrip]);
    return sharedTrip ? {...query, data} : query;
}

// 點的回應只帶 {id, name},改名或刪除後把快取裡那幾個點一起換掉,畫面不必等重抓
const patchPinsTrip = (queryClient, tripId, nextTrip) => {
    const patch = (pin) => (pin?.travel_trip?.id === tripId ? {...pin, travel_trip: nextTrip} : pin);
    queryClient.setQueriesData({queryKey: TRAVEL_PINS_QUERY_KEYS.lists()}, (old) => (Array.isArray(old) ? old.map(patch) : old));
    queryClient.setQueriesData({queryKey: TRAVEL_PINS_QUERY_KEYS.details()}, (old) => (old ? patch(old) : old));
};

export function useCreateTravelTrip() {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const axios = useAxios();

    return useMutation({
        mutationFn: async (name) => (await axios.post('travel-trips', {name})).data.data,
        onSuccess: (trip) => {
            queryClient.setQueryData(TRAVEL_TRIPS_QUERY_KEY, (old) => [trip, ...(old || [])]);
            queryClient.invalidateQueries({queryKey: TRAVEL_TRIPS_QUERY_KEY});
        },
        onError: () => toast.error(intl.formatMessage({id: 'travel_pins.trip.toast_create_error'})),
    });
}

export function useRenameTravelTrip() {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const axios = useAxios();

    return useMutation({
        mutationFn: async ({id, name}) => (await axios.patch(`travel-trips/${id}`, {name})).data.data,
        onSuccess: (trip) => {
            queryClient.setQueryData(TRAVEL_TRIPS_QUERY_KEY, (old) => (old || []).map((t) => (t.id === trip.id ? trip : t)));
            patchPinsTrip(queryClient, trip.id, {id: trip.id, name: trip.name});
            queryClient.invalidateQueries({queryKey: TRAVEL_TRIPS_QUERY_KEY});
        },
        onError: () => toast.error(intl.formatMessage({id: 'travel_pins.trip.toast_rename_error'})),
    });
}

// 旅程的影片網址與連到的文章(決策 24vsz-1 第 13、14 點):兩份都是整份取代,只送這兩格、不送名字
export function useUpdateTravelTripLinks() {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const axios = useAxios();

    return useMutation({
        mutationFn: async ({id, videoUrls, postIds}) =>
            (await axios.patch(`travel-trips/${id}`, {video_urls: videoUrls, post_ids: postIds})).data.data,
        onSuccess: (trip) => {
            queryClient.setQueryData(TRAVEL_TRIPS_QUERY_KEY, (old) => (old || []).map((t) => (t.id === trip.id ? trip : t)));
        },
        onError: () => toast.error(intl.formatMessage({id: 'travel_pins.links.trip_save_error'})),
    });
}

// 刪旅程拆掉分組:裡面的點留著、變回不屬於任何一趟(第 16 點);那一趟自己的影片與文章連結由後端一起刪掉
export function useDeleteTravelTrip() {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const axios = useAxios();

    return useMutation({
        mutationFn: async (id) => {
            await axios.delete(`travel-trips/${id}`);
            return id;
        },
        onSuccess: (id) => {
            queryClient.setQueryData(TRAVEL_TRIPS_QUERY_KEY, (old) => (old || []).filter((t) => t.id !== id));
            patchPinsTrip(queryClient, id, null);
            queryClient.invalidateQueries({queryKey: TRAVEL_TRIPS_QUERY_KEY});
            toast.success(intl.formatMessage({id: 'travel_pins.trip.toast_deleted'}));
        },
        onError: () => toast.error(intl.formatMessage({id: 'travel_pins.trip.toast_delete_error'})),
    });
}
