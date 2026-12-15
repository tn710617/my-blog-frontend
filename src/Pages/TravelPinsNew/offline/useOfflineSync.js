import {useCallback, useEffect, useRef} from 'react';
import {useIntl} from 'react-intl';
import {useQueryClient} from '@tanstack/react-query';
import useAxios from '../../../APIs/useAxios';
import {postNewPin, TRAVEL_PINS_QUERY_KEYS, transformPinFromAPI} from '../../../APIs/travel-pins';
import {TRAVEL_TRIPS_QUERY_KEY} from '../../../APIs/travel-trips';
import {deleteQueued, getQueued, putQueued} from '../../../offline/travelPinsDb';
import {useModalStore} from '../stores/modalStore';
import {useAuthStore} from '../../../stores';
import {isOnlineNow} from '../../../hooks/useOnlineStatus';
import {reversePlaceName} from '../utils/placeTitle';
import {entryToPinData} from './queueEntry';
import {useOfflineQueueStore} from './offlineQueueStore';

const addPinToCache = (queryClient, pin) => {
    queryClient.setQueryData(TRAVEL_PINS_QUERY_KEYS.list(), (old) => {
        if (!old) return [pin];
        return old.some((item) => item.id === pin.id) ? old.map((item) => (item.id === pin.id ? pin : item)) : [...old, pin];
    });
};

const validationMessage = (error) => {
    const errors = error.response?.data?.errors;
    return errors ? Object.values(errors).flat().join(' ') : (error.response?.data?.message || '');
};

// 使用者正開著修改表單或刪除確認的那一筆這一輪不送:送出去的會是舊內容,或是使用者正要刪掉的(決策 24vsz-1 第 25 點)
const heldByUser = (id) => {
    const {activeModal, modalData} = useModalStore.getState();
    return (activeModal === 'form' && modalData?.queued?.id === id)
        || (activeModal === 'pending' && modalData?.pendingDelete?.id === id);
};

// 補送(決策 24vsz-1 第 25 點):頁面打開、回到前景、由離線變上線、登入後各觸發一次,另由「現在送出」觸發。
// 一筆一筆照記下的先後送;後端確認新增成功才從裝置刪掉,失敗的整筆留著(決策 28vsz-2)。
export default function useOfflineSync() {
    const axios = useAxios();
    const queryClient = useQueryClient();
    const intl = useIntl();
    const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
    const runningRef = useRef(false);
    const loggedInRef = useRef(isLoggedIn);
    loggedInRef.current = isLoggedIn;

    const sendOne = useCallback(async (queued) => {
        let entry = queued;
        if (entry.fields.trip_new_name && entry.fields.travel_trip_id == null) {
            const trip = (await axios.post('travel-trips', {name: entry.fields.trip_new_name})).data.data;
            entry = {...entry, fields: {...entry.fields, travel_trip_id: trip.id, trip_new_name: null}};
            await putQueued(entry);
        }
        const pin = await postNewPin(axios, entryToPinData(entry));
        await deleteQueued(entry.id);
        addPinToCache(queryClient, pin);

        if (!entry.titleIsAuto) return;
        const name = await reversePlaceName(entry.fields.coordinates, intl.locale);
        if (!name) return;
        try {
            const title = intl.formatMessage({id: 'travel_pins.form.title_near_place'}, {place: name});
            const renamed = (await axios.put(`travel-pins/${pin.id}`, {title})).data.data;
            addPinToCache(queryClient, transformPinFromAPI(renamed));
        } catch {
            // 換地名失敗不影響那一筆已經送到;標題留著日期時間,之後可在表單改(決策 24vsz-1 第 4 點)
        }
    }, [axios, intl, queryClient]);

    const flush = useCallback(async () => {
        const store = useOfflineQueueStore.getState();
        if (runningRef.current) return;
        if (!isOnlineNow() || !loggedInRef.current) {
            await store.refresh();
            return;
        }
        runningRef.current = true;
        let sent = false;
        try {
            await store.refresh();
            const {entries} = useOfflineQueueStore.getState();
            if (entries.length === 0) return;
            store.setSending(true);
            store.setAuthNeeded(false);
            for (const listed of entries) {
                // 先鎖再讀、讀完再看一次:鎖住之後各入口打不開這一筆,鎖住之前已經開著的這裡跳過(決策 24vsz-1 第 25 點)
                store.setSendingId(listed.id);
                if (heldByUser(listed.id)) continue;
                const entry = await getQueued(listed.id);
                if (!entry || heldByUser(entry.id)) continue;
                try {
                    await sendOne(entry);
                    sent = true;
                    await store.refresh();
                } catch (error) {
                    const status = error?.response?.status;
                    if (status === 401) {
                        store.setAuthNeeded(true);
                        break;
                    }
                    if (!error?.response) break;
                    if (status === 422) {
                        await putQueued({...entry, error: validationMessage(error) || 'invalid'});
                        continue;
                    }
                    await putQueued({...entry, error: 'server'});
                    break;
                }
            }
            store.setSendingId(null);
        } finally {
            runningRef.current = false;
            store.setSendingId(null);
            store.setSending(false);
            await store.refresh();
            if (sent) queryClient.invalidateQueries({queryKey: TRAVEL_TRIPS_QUERY_KEY});
        }
    }, [queryClient, sendOne]);

    useEffect(() => {
        useOfflineQueueStore.getState().registerSendNow(flush);
        return () => useOfflineQueueStore.getState().registerSendNow(() => {});
    }, [flush]);

    useEffect(() => {
        flush();
    }, [flush, isLoggedIn]);

    useEffect(() => {
        const onOnline = () => flush();
        const onVisible = () => {
            if (document.visibilityState === 'visible') flush();
        };
        window.addEventListener('online', onOnline);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            window.removeEventListener('online', onOnline);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [flush]);
}
