import {create} from 'zustand';
import {listQueued} from '../../../offline/travelPinsDb';

export const useOfflineQueueStore = create((set) => ({
    entries: [],
    loaded: false,
    sending: false,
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
    setAuthNeeded: (authNeeded) => set({authNeeded}),
    registerSendNow: (sendNow) => set({sendNow}),
}));
