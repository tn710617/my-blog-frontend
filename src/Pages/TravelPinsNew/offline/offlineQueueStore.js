import {create} from 'zustand';
import {listQueued} from '../../../offline/travelPinsDb';

// 在動作的當下讀,不靠畫面上已經停用的按鈕:補送鎖住一筆到畫面跟上之間還點得到(決策 24vsz-1 第 25 點)
export const isQueuedSending = (id) => id != null && useOfflineQueueStore.getState().sendingId === id;

export const useOfflineQueueStore = create((set) => ({
    entries: [],
    loaded: false,
    sending: false,
    sendingId: null,
    authNeeded: false,
    sendNow: () => {},
    refresh: async () => {
        try {
            set({entries: await listQueued(), loaded: true});
        } catch {
            set({loaded: true});
        }
    },
    setSending: (sending) => set({sending}),
    setSendingId: (sendingId) => set({sendingId}),
    setAuthNeeded: (authNeeded) => set({authNeeded}),
    registerSendNow: (sendNow) => set({sendNow}),
}));
