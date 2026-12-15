import {create} from 'zustand';
import {listQueued} from '../../../offline/travelPinsDb';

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
