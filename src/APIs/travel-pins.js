import {useMutation, useQuery, useQueryClient} from "@tanstack/react-query";
import {useAuthStore} from "../stores";
import useAxios from "./useAxios";
import {useIntl} from "react-intl";
import toast from "react-hot-toast";

// Query Keys
export const TRAVEL_PINS_QUERY_KEYS = {
    all: ['travel-pins'],
    lists: () => [...TRAVEL_PINS_QUERY_KEYS.all, 'list'],
    list: (filters) => [...TRAVEL_PINS_QUERY_KEYS.lists(), {filters}],
    details: () => [...TRAVEL_PINS_QUERY_KEYS.all, 'detail'],
    detail: (id) => [...TRAVEL_PINS_QUERY_KEYS.details(), id],
};

// 與 travel-trips.js 的 TRAVEL_TRIPS_QUERY_KEY 同一個(那一支 import 本檔,這裡不反過來 import 它)
const TRIPS_KEY = [...TRAVEL_PINS_QUERY_KEYS.all, 'trips'];

// Helper function to transform API data to frontend format
const transformPinFromAPI = (apiPin) => {
    return {
        id: apiPin.id,
        title: apiPin.title,
        note: apiPin.note,
        visited_at: apiPin.visited_at,
        photo_url: apiPin.photo_url,
        visibility: apiPin.visibility,
        recorded_at: apiPin.recorded_at,
        travel_trip: apiPin.travel_trip, // {id, name} 或 null = 不屬於任何一趟
        coordinates: [Number(apiPin.longitude), Number(apiPin.latitude)], // API: lat/lng separate, Frontend: [lng, lat]
        created_at: apiPin.created_at,
        updated_at: apiPin.updated_at,
    };
};

// Helper function to transform frontend data to API format
// 照片欄位只在呼叫的人帶了才送:photo_url 一送(含 null)後端就把原本上傳的照片檔刪掉(決策 23vsz-1 第 12 點)。
const transformPinToAPI = (frontendPin) => {
    return {
        title: frontendPin.title,
        note: frontendPin.note || null,
        visited_at: frontendPin.visited_at || null,
        ...('photo_url' in frontendPin ? {photo_url: frontendPin.photo_url || null} : {}),
        ...(frontendPin.visibility ? {visibility: frontendPin.visibility} : {}),
        // 貓掌現場記的點帶按下那一刻(決策 24vsz-1 第 7 點);其他新增方式與修改不帶,是票 39vsz 驗收定的範圍,後端保留原值
        ...(frontendPin.recorded_at ? {recorded_at: frontendPin.recorded_at} : {}),
        ...('travel_trip_id' in frontendPin ? {travel_trip_id: frontendPin.travel_trip_id ?? null} : {}),
        latitude: frontendPin.coordinates ? frontendPin.coordinates[1] : null, // Frontend: [lng, lat], API: separate fields
        longitude: frontendPin.coordinates ? frontendPin.coordinates[0] : null,
    };
};

const MULTIPART = {headers: {'Content-Type': 'multipart/form-data'}};

// 帶照片檔時整張表單改用 multipart 送;修改用 POST + _method=PUT,因為 PHP 只在 POST 解析 multipart
// (後端 TRAVEL_PINS_FRONTEND_API_GUIDE.md〈Photo〉)。
const toPhotoForm = (frontendPin, {isUpdate = false} = {}) => {
    const form = new FormData();
    Object.entries(transformPinToAPI(frontendPin)).forEach(([key, value]) => {
        form.append(key, value ?? '');
    });
    form.append('photo', frontendPin.photo, frontendPin.photo.name || 'photo.jpg');
    if (isUpdate) form.append('_method', 'PUT');
    return form;
};

// 不必登入就能讀;訪客拿到的只有公開的點(決策 24vsz-1 第 18 點)
export function useTravelPins(options = {}) {
    const axios = useAxios();

    return useQuery({
        queryKey: TRAVEL_PINS_QUERY_KEYS.list(),
        queryFn: async () => {
            const response = await axios.get('travel-pins');
            return response.data.data.map(transformPinFromAPI);
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
        cacheTime: 10 * 60 * 1000, // 10 minutes
        ...options
    });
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

            const response = pinData.photo
                ? await axios.post('travel-pins', toPhotoForm(pinData), MULTIPART)
                : await axios.post('travel-pins', transformPinToAPI(pinData));
            return transformPinFromAPI(response.data.data);
        },
        onSuccess: (newPin) => {
            // Add the new pin to the cache
            queryClient.setQueryData(TRAVEL_PINS_QUERY_KEYS.list(), (oldData) => {
                return oldData ? [...oldData, newPin] : [newPin];
            });

            // Invalidate and refetch
            queryClient.invalidateQueries(TRAVEL_PINS_QUERY_KEYS.lists());
            // 旅程的起訖日期由裡面的點算(決策 24vsz-1 第 15 點),點變了就重抓
            queryClient.invalidateQueries({queryKey: TRIPS_KEY});

            toast.success(intl.formatMessage({id: 'travel_pins.toast.pin_created'}));
        },
        onError: (error) => {
            console.error('Create travel pin error:', error);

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

            const response = pinData.photo
                ? await axios.post(`travel-pins/${id}`, toPhotoForm(pinData, {isUpdate: true}), MULTIPART)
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