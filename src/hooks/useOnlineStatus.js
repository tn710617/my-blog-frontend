import {useSyncExternalStore} from 'react';

const subscribe = (onChange) => {
    window.addEventListener('online', onChange);
    window.addEventListener('offline', onChange);
    return () => {
        window.removeEventListener('online', onChange);
        window.removeEventListener('offline', onChange);
    };
};

export const isOnlineNow = () => (typeof navigator === 'undefined' || navigator.onLine !== false);

export default function useOnlineStatus() {
    return useSyncExternalStore(subscribe, isOnlineNow, () => true);
}
