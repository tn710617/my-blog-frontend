import {useMemo} from "react";
import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {useAuthStore} from "../stores";
import useAxios from "./useAxios";
import {useIntl} from "react-intl";
import toast from "react-hot-toast";
import {loadSnapshot, saveSnapshot} from "../offline/travelPinsDb";

// Query Keys
export const TRAVEL_PINS_QUERY_KEYS = {
    all: ['travel-pins'],
    lists: () => [...TRAVEL_PINS_QUERY_KEYS.all, 'list'],
    list: (filters) => [...TRAVEL_PINS_QUERY_KEYS.lists(), {filters}],
    details: () => [...TRAVEL_PINS_QUERY_KEYS.all, 'detail'],
    detail: (id) => [...TRAVEL_PINS_QUERY_KEYS.details(), id],
    shared: (token) => [...TRAVEL_PINS_QUERY_KEYS.all, 'shared', token],
};

// 與 travel-trips.js 的 TRAVEL_TRIPS_QUERY_KEY 同一個(那一支 import 本檔,這裡不反過來 import 它)
const TRIPS_KEY = [...TRAVEL_PINS_QUERY_KEYS.all, 'trips'];

// Helper function to transform API data to frontend format
export const transformPinFromAPI = (apiPin) => {
    return {
        id: apiPin.id,
        title: apiPin.title,
        note: apiPin.note,
        visited_at: apiPin.visited_at,
        photo_url: apiPin.photo_url,
        // 照先後排好、第一張是封面(決策 24vsz-1 第 8 點);每張 {id, url}
        photos: Array.isArray(apiPin.photos) ? apiPin.photos : [],
        // 照先後排好的錄音,每段 {id, url, duration}(秒;決策 24vsz-1 第 11 點)
        voice_notes: Array.isArray(apiPin.voice_notes) ? apiPin.voice_notes : [],
        visibility: apiPin.visibility,
        recorded_at: apiPin.recorded_at,
        day_order: apiPin.day_order, // 同一天之內的手動順序,null = 沒排過(決策 24vsz-1 第 22 點)
        travel_trip: apiPin.travel_trip, // {id, name} 或 null = 不屬於任何一趟
        // YouTube 影片 {url, youtube_id} 與連到的文章 {id, title, locale, is_unpublished},都照先後排(決策 24vsz-1 第 13、14 點)
        videos: Array.isArray(apiPin.videos) ? apiPin.videos : [],
        posts: Array.isArray(apiPin.posts) ? apiPin.posts : [],
        coordinates: [Number(apiPin.longitude), Number(apiPin.latitude)], // API: lat/lng separate, Frontend: [lng, lat]
        created_at: apiPin.created_at,
        updated_at: apiPin.updated_at,
    };
};

// 一張照片在請求裡的樣子:原有的用 id 留下、新貼的網址用 url、新選的檔用 file(後端〈Photos〉)
const photoItemToAPI = (photo) => {
    if (photo.file) return {file: photo.file};
    if (photo.id != null) return {id: photo.id};
    return {url: photo.url};
};

// 一段錄音在請求裡的樣子:原有的用 id 留下、這次錄的或選的檔用 file + duration(後端〈Voice notes〉)
const voiceNoteItemToAPI = (note) => (note.file ? {file: note.file, duration: note.duration} : {id: note.id});

// Helper function to transform frontend data to API format
// 照片清單只在呼叫的人帶了 photos 才送:一送就是整份取代,清單裡沒有的那幾張後端會刪掉、連檔一起(決策 24vsz-1 第 8 點、決策 23vsz-1 第 12 點)。
const transformPinToAPI = (frontendPin) => {
    return {
        title: frontendPin.title,
        note: frontendPin.note || null,
        visited_at: frontendPin.visited_at || null,
        ...(Array.isArray(frontendPin.photos) ? {photos: frontendPin.photos.map(photoItemToAPI)} : {}),
        // 錄音同照片:帶了才送,一送就是整份取代(決策 24vsz-1 第 11 點、決策 23vsz-1 第 12 點)
        ...(Array.isArray(frontendPin.voice_notes) ? {voice_notes: frontendPin.voice_notes.map(voiceNoteItemToAPI)} : {}),
        ...(frontendPin.visibility ? {visibility: frontendPin.visibility} : {}),
        // 貓掌現場記的點帶按下那一刻、套用了照片的點帶拍攝時間(決策 24vsz-1 第 7、10 點);其餘不帶,後端保留原值
        ...(frontendPin.recorded_at ? {recorded_at: frontendPin.recorded_at} : {}),
        ...('travel_trip_id' in frontendPin ? {travel_trip_id: frontendPin.travel_trip_id ?? null} : {}),
        // 影片網址與文章編號同照片:帶了才送,一送就是整份取代(後端〈Videos and posts〉)
        ...(Array.isArray(frontendPin.video_urls) ? {video_urls: frontendPin.video_urls} : {}),
        ...(Array.isArray(frontendPin.post_ids) ? {post_ids: frontendPin.post_ids} : {}),
        // 離線排隊的那一筆補送時帶著排隊當下產生的識別碼,後端認得同一筆、送兩次只建一個點(決策 28vsz-2)
        ...(frontendPin.client_ref ? {client_ref: frontendPin.client_ref} : {}),
        latitude: frontendPin.coordinates ? frontendPin.coordinates[1] : null, // Frontend: [lng, lat], API: separate fields
        longitude: frontendPin.coordinates ? frontendPin.coordinates[0] : null,
    };
};

const MULTIPART = {headers: {'Content-Type': 'multipart/form-data'}};

const hasUploadFile = (frontendPin) => ['photos', 'voice_notes'].some((field) =>
    Array.isArray(frontendPin[field]) && frontendPin[field].some((item) => item.file));

// 帶照片檔或錄音檔時整張表單改用 multipart 送,每張照片是 photos[<順序>][id|url|file]、每段錄音是
// voice_notes[<順序>][id] 或 voice_notes[<順序>][file] + [duration];修改用 POST + _method=PUT,
// 因為 PHP 只在 POST 解析 multipart(後端 TRAVEL_PINS_FRONTEND_API_GUIDE.md〈Photos〉〈Voice notes〉)。
// 清單帶了但是空的(全部移除)送空字串,後端當成空清單。
const toUploadForm = (frontendPin, {isUpdate = false} = {}) => {
    const form = new FormData();
    const {photos, voice_notes: voiceNotes, video_urls: videoUrls, post_ids: postIds, ...fields} = transformPinToAPI(frontendPin);
    Object.entries(fields).forEach(([key, value]) => {
        form.append(key, value ?? '');
    });
    [['video_urls', videoUrls], ['post_ids', postIds]].forEach(([key, list]) => {
        if (!list) return;
        if (list.length === 0) form.append(key, '');
        list.forEach((value, index) => form.append(`${key}[${index}]`, String(value)));
    });
    if (photos?.length === 0) form.append('photos', '');
    (photos || []).forEach((photo, index) => {
        if (photo.file) form.append(`photos[${index}][file]`, photo.file, photo.file.name || 'photo.jpg');
        else if (photo.id != null) form.append(`photos[${index}][id]`, String(photo.id));
        else form.append(`photos[${index}][url]`, photo.url);
    });
    if (voiceNotes?.length === 0) form.append('voice_notes', '');
    (voiceNotes || []).forEach((note, index) => {
        if (note.file) {
            form.append(`voice_notes[${index}][file]`, note.file, note.file.name || 'voice-note.m4a');
            form.append(`voice_notes[${index}][duration]`, String(note.duration));
        } else {
            form.append(`voice_notes[${index}][id]`, String(note.id));
        }
    });
    if (isUpdate) form.append('_method', 'PUT');
    return form;
};

export const postNewPin = async (axios, pinData) => {
    const response = hasUploadFile(pinData)
        ? await axios.post('travel-pins', toUploadForm(pinData), MULTIPART)
        : await axios.post('travel-pins', transformPinToAPI(pinData));
    return transformPinFromAPI(response.data.data);
};

// 離線時(請求沒有回應)改讀上次載入過的那一份;管理者與訪客各存一份,登出後訪客讀不到只有自己看的點(決策 24vsz-1 第 18、25 點)
export const withOfflineSnapshot = async (key, fetchFresh) => {
    try {
        const data = await fetchFresh();
        saveSnapshot(key, data).catch(() => {});
        return data;
    } catch (error) {
        if (!error?.response) {
            const saved = await loadSnapshot(key).catch(() => null);
            if (saved) return saved;
        }
        throw error;
    }
};

export const snapshotKey = (name, isLoggedIn) => `${name}:${isLoggedIn ? 'admin' : 'guest'}`;

// 非公開連結的識別碼放在地圖頁網址的 share 參數(決策 24vsz-1 第 19 點);只收英數字,其餘當成沒有
export const SHARE_PARAM = 'share';
export const getShareTokenFromUrl = (search = window.location.search) => {
    const token = new URLSearchParams(search).get(SHARE_PARAM);
    return token && /^[A-Za-z0-9]+$/.test(token) ? token : null;
};

// 以非公開連結讀被分享的那一份(後端 TRAVEL_PINS_FRONTEND_API_GUIDE.md〈Private share links〉):
// {type: 'pin', pins: [那一個點]} 或 {type: 'trip', trip, pins: [那一趟全部的點,含只有自己看的]}。
// 識別碼不存在或已關掉時後端回 404,這裡照樣丟錯,由頁面顯示失效的說明。
export function useSharedContent() {
    const axios = useAxios();
    const token = getShareTokenFromUrl();

    return useQuery({
        queryKey: TRAVEL_PINS_QUERY_KEYS.shared(token),
        queryFn: async () => {
            const {data} = (await axios.get(`travel-share-links/${token}`)).data;
            return data.type === 'pin'
                ? {type: 'pin', token, pins: [transformPinFromAPI(data.pin)]}
                : {type: 'trip', token, trip: data.trip, pins: data.pins.map(transformPinFromAPI)};
        },
        enabled: !!token,
        retry: false,
        staleTime: 5 * 60 * 1000,
    });
}

// 地圖、清單、路線讀的那一份點:一般清單,加上非公開連結分享出來、清單裡還沒有的點;
// 拿連結的人因此只多看到被分享的那一份(決策 24vsz-1 第 19 點)。
const mergeSharedPins = (pins, shared) => {
    if (!shared?.pins?.length) return pins;
    const base = pins || [];
    const known = new Set(base.map((pin) => pin.id));
    const extra = shared.pins.filter((pin) => !known.has(pin.id));
    return extra.length ? [...base, ...extra] : base;
};

// 不必登入就能讀;訪客拿到的只有公開的點(決策 24vsz-1 第 18 點),網址帶非公開連結時再多被分享的那一份
export function useTravelPins(options = {}) {
    const axios = useAxios();
    const {data: shared} = useSharedContent();
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn);

    const query = useQuery({
        queryKey: TRAVEL_PINS_QUERY_KEYS.list(),
        queryFn: () => withOfflineSnapshot(snapshotKey('pins', isLoggedIn), async () => {
            const response = await axios.get('travel-pins');
            return response.data.data.map(transformPinFromAPI);
        }),
        staleTime: 5 * 60 * 1000, // 5 minutes
        cacheTime: 10 * 60 * 1000, // 10 minutes
        ...options
    });

    const data = useMemo(
        () => (query.data === undefined ? undefined : mergeSharedPins(query.data, shared)),
        [query.data, shared],
    );
    return shared ? {...query, data} : query;
}

// Get Single Travel Pin (Public)
export function useTravelPin(id, options = {}) {
    const axios = useAxios();

    return useQuery({
        queryKey: TRAVEL_PINS_QUERY_KEYS.detail(id),
        queryFn: async () => {
            const response = await axios.get(`travel-pins/${id}`);
            return transformPinFromAPI(response.data.data);
        },
        enabled: !!id,
        staleTime: 5 * 60 * 1000,
        cacheTime: 10 * 60 * 1000,
        ...options
    });
}

// Create Travel Pin (Authenticated)
export function useCreateTravelPin() {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
    const axios = useAxios();

    return useMutation({
        mutationFn: async (pinData) => {
            if (!isLoggedIn) {
                throw new Error('Authentication required');
            }

            return postNewPin(axios, pinData);
        },
        onSuccess: (newPin) => {
            // Add the new pin to the cache
            queryClient.setQueryData(TRAVEL_PINS_QUERY_KEYS.list(), (oldData) => {
                if (!oldData) return [newPin];
                return oldData.some((pin) => pin.id === newPin.id) ? oldData : [...oldData, newPin];
            });

            // Invalidate and refetch
            queryClient.invalidateQueries(TRAVEL_PINS_QUERY_KEYS.lists());
            // 旅程的起訖日期由裡面的點算(決策 24vsz-1 第 15 點),點變了就重抓
            queryClient.invalidateQueries({queryKey: TRIPS_KEY});

            toast.success(intl.formatMessage({id: 'travel_pins.toast.pin_created'}));
        },
        onError: (error) => {
            console.error('Create travel pin error:', error);
            // 沒有回應(沒有網路)時表單會把這一筆存進裝置,不是失敗,不跳失敗提示(決策 24vsz-1 第 25 點)
            if (!error.response) return;

            if (error.response?.status === 401) {
                toast.error(intl.formatMessage({id: 'travel_pins.toast.auth_required'}));
            } else if (error.response?.status === 422) {
                // Validation errors
                const errors = error.response.data.errors;
                if (errors) {
                    Object.values(errors).flat().forEach(message => {
                        toast.error(message);
                    });
                } else {
                    toast.error(intl.formatMessage({id: 'travel_pins.toast.validation_error'}));
                }
            } else {
                toast.error(intl.formatMessage({id: 'travel_pins.toast.create_error'}));
            }
        }
    });
}

// Update Travel Pin (Authenticated, Owner only)
export function useUpdateTravelPin() {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
    const axios = useAxios();

    return useMutation({
        mutationFn: async ({id, pinData}) => {
            if (!isLoggedIn) {
                throw new Error('Authentication required');
            }

            const response = hasUploadFile(pinData)
                ? await axios.post(`travel-pins/${id}`, toUploadForm(pinData, {isUpdate: true}), MULTIPART)
                : await axios.put(`travel-pins/${id}`, transformPinToAPI(pinData));
            return transformPinFromAPI(response.data.data);
        },
        onSuccess: (updatedPin) => {
            // Update the pin in the cache
            queryClient.setQueryData(TRAVEL_PINS_QUERY_KEYS.list(), (oldData) => {
                return oldData ? oldData.map(pin =>
                    pin.id === updatedPin.id ? updatedPin : pin
                ) : [updatedPin];
            });

            // Update individual pin cache if it exists
            queryClient.setQueryData(
                TRAVEL_PINS_QUERY_KEYS.detail(updatedPin.id),
                updatedPin
            );

            // Invalidate queries to ensure fresh data
            queryClient.invalidateQueries(TRAVEL_PINS_QUERY_KEYS.detail(updatedPin.id));
            queryClient.invalidateQueries({queryKey: TRIPS_KEY});

            toast.success(intl.formatMessage({id: 'travel_pins.toast.pin_updated'}));
        },
        onError: (error) => {
            console.error('Update travel pin error:', error);

            if (error.response?.status === 401) {
                toast.error(intl.formatMessage({id: 'travel_pins.toast.auth_required'}));
            } else if (error.response?.status === 403) {
                toast.error(intl.formatMessage({id: 'travel_pins.toast.unauthorized'}));
            } else if (error.response?.status === 404) {
                toast.error(intl.formatMessage({id: 'travel_pins.toast.pin_not_found'}));
            } else if (error.response?.status === 422) {
                // Validation errors
                const errors = error.response.data.errors;
                if (errors) {
                    Object.values(errors).flat().forEach(message => {
                        toast.error(message);
                    });
                } else {
                    toast.error(intl.formatMessage({id: 'travel_pins.toast.validation_error'}));
                }
            } else {
                toast.error(intl.formatMessage({id: 'travel_pins.toast.update_error'}));
            }
        }
    });
}

// Delete Travel Pin (Authenticated, Owner only)
export function useDeleteTravelPin() {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
    const axios = useAxios();

    return useMutation({
        mutationFn: async (id) => {
            if (!isLoggedIn) {
                throw new Error('Authentication required');
            }

            await axios.delete(`travel-pins/${id}`);
            return {id};
        },
        onSuccess: ({id}) => {
            // Remove the pin from the cache
            queryClient.setQueryData(TRAVEL_PINS_QUERY_KEYS.list(), (oldData) => {
                return oldData ? oldData.filter(pin => pin.id !== id) : [];
            });

            // Remove individual pin cache
            queryClient.removeQueries(TRAVEL_PINS_QUERY_KEYS.detail(id));

            // Invalidate queries to ensure consistency
            queryClient.invalidateQueries(TRAVEL_PINS_QUERY_KEYS.lists());
            queryClient.invalidateQueries({queryKey: TRIPS_KEY});

            toast.success(intl.formatMessage({id: 'travel_pins.toast.pin_deleted'}));
        },
        onError: (error) => {
            console.error('Delete travel pin error:', error);

            if (error.response?.status === 401) {
                toast.error(intl.formatMessage({id: 'travel_pins.toast.auth_required'}));
            } else if (error.response?.status === 403) {
                toast.error(intl.formatMessage({id: 'travel_pins.toast.unauthorized'}));
            } else if (error.response?.status === 404) {
                toast.error(intl.formatMessage({id: 'travel_pins.toast.pin_not_found'}));
            } else {
                toast.error(intl.formatMessage({id: 'travel_pins.toast.delete_error'}));
            }
        }
    });
}

const replacePinsInList = (queryClient, pins) => {
    const byId = new Map(pins.map((pin) => [pin.id, pin]));
    queryClient.setQueryData(TRAVEL_PINS_QUERY_KEYS.list(), (old) => (old
        ? old.map((pin) => (byId.has(pin.id) ? {...byId.get(pin.id), day_order: pin.day_order} : pin))
        : old));
};

const setDayOrders = (queryClient, orderOf) => {
    queryClient.setQueryData(TRAVEL_PINS_QUERY_KEYS.list(), (old) => (old
        ? old.map((pin) => (orderOf.has(pin.id) ? {...pin, day_order: orderOf.get(pin.id)} : pin))
        : old));
};

// 同一天之內的手動順序(決策 24vsz-1 第 22 點):{visitedAt, pinIds} 照先後存成 day_order 1、2、3⋯。
// 先在快取裡換好讓清單立刻照新順序,失敗再換回來。契約正本:後端 TRAVEL_PINS_FRONTEND_API_GUIDE.md〈Day order〉。
export function useSaveDayOrder() {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const axios = useAxios();

    return useMutation({
        mutationFn: async ({visitedAt, pinIds}) => {
            const response = await axios.put('travel-pins/day-order', {visited_at: visitedAt, pin_ids: pinIds});
            return response.data.data.map(transformPinFromAPI);
        },
        onMutate: ({pinIds}) => {
            const current = queryClient.getQueryData(TRAVEL_PINS_QUERY_KEYS.list()) || [];
            const ids = new Set(pinIds);
            const previous = new Map(current.filter((pin) => ids.has(pin.id)).map((pin) => [pin.id, pin.day_order]));
            setDayOrders(queryClient, new Map(pinIds.map((id, index) => [id, index + 1])));
            return {previous};
        },
        onSuccess: (pins) => setDayOrders(queryClient, new Map(pins.map((pin) => [pin.id, pin.day_order]))),
        onError: (error, variables, context) => {
            if (context?.previous) setDayOrders(queryClient, context.previous);
            toast.error(intl.formatMessage({id: 'travel_pins.list.toast_order_error'}));
        },
    });
}

// 清單「選取」模式的批次動作(決策 24vsz-1 第 16、21 點):後端沒有批次端點,一個點一個請求,
// 只送要改的那一格(changes = {travel_trip_id} 或 {visibility}),其他欄位不動;每個點照舊各自驗證。
// 有幾個失敗就講幾個,成功的照樣換進快取。
export function useBatchUpdateTravelPins() {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const axios = useAxios();

    return useMutation({
        mutationFn: async ({ids, changes}) => {
            const results = await Promise.allSettled(ids.map((id) => axios.put(`travel-pins/${id}`, changes)));
            return {
                updated: results.filter((r) => r.status === 'fulfilled').map((r) => transformPinFromAPI(r.value.data.data)),
                failed: results.filter((r) => r.status === 'rejected').length,
            };
        },
        onSuccess: ({updated, failed}) => {
            replacePinsInList(queryClient, updated);
            queryClient.invalidateQueries({queryKey: TRIPS_KEY});
            if (failed > 0) {
                toast.error(intl.formatMessage({id: 'travel_pins.list.toast_batch_failed'}, {count: failed}));
            } else {
                toast.success(intl.formatMessage({id: 'travel_pins.list.toast_batch_updated'}, {count: updated.length}));
            }
        },
    });
}

export function useBatchDeleteTravelPins() {
    const queryClient = useQueryClient();
    const intl = useIntl();
    const axios = useAxios();

    return useMutation({
        mutationFn: async (ids) => {
            const results = await Promise.allSettled(ids.map((id) => axios.delete(`travel-pins/${id}`)));
            return {
                deleted: ids.filter((id, index) => results[index].status === 'fulfilled'),
                failed: results.filter((r) => r.status === 'rejected').length,
            };
        },
        onSuccess: ({deleted, failed}) => {
            queryClient.setQueryData(TRAVEL_PINS_QUERY_KEYS.list(), (old) => (old ? old.filter((pin) => !deleted.includes(pin.id)) : old));
            deleted.forEach((id) => queryClient.removeQueries({queryKey: TRAVEL_PINS_QUERY_KEYS.detail(id)}));
            queryClient.invalidateQueries({queryKey: TRIPS_KEY});
            if (failed > 0) {
                toast.error(intl.formatMessage({id: 'travel_pins.list.toast_batch_failed'}, {count: failed}));
            } else {
                toast.success(intl.formatMessage({id: 'travel_pins.list.toast_batch_deleted'}, {count: deleted.length}));
            }
        },
    });
}

// Optimistic update helper for better UX
export function useOptimisticTravelPinUpdate() {
    const queryClient = useQueryClient();

    const addOptimisticPin = (tempPin) => {
        queryClient.setQueryData(TRAVEL_PINS_QUERY_KEYS.list(), (oldData) => {
            const optimisticPin = {
                ...tempPin,
                id: `temp-${Date.now()}`, // Temporary ID
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            };
            return oldData ? [...oldData, optimisticPin] : [optimisticPin];
        });
    };

    const removeOptimisticPin = (tempId) => {
        queryClient.setQueryData(TRAVEL_PINS_QUERY_KEYS.list(), (oldData) => {
            return oldData ? oldData.filter(pin => pin.id !== tempId) : [];
        });
    };

    const updateOptimisticPin = (id, updates) => {
        queryClient.setQueryData(TRAVEL_PINS_QUERY_KEYS.list(), (oldData) => {
            return oldData ? oldData.map(pin =>
                pin.id === id ? {...pin, ...updates} : pin
            ) : [];
        });
    };

    return {
        addOptimisticPin,
        removeOptimisticPin,
        updateOptimisticPin,
    };
}