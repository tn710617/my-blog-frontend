import React from 'react';
import {useIntl} from 'react-intl';
import useOnlineStatus from '../../../../hooks/useOnlineStatus';
import {useAuthStore} from '../../../../stores';
import {useOfflineQueueStore} from '../../offline/offlineQueueStore';
import {PRIMARY} from './offlineClass';

const SendNowButton = () => {
    const intl = useIntl();
    const online = useOnlineStatus();
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const sending = useOfflineQueueStore((s) => s.sending);
    const sendNow = useOfflineQueueStore((s) => s.sendNow);

    return (
        <button type="button" onClick={() => sendNow()} disabled={!online || !isLoggedIn || sending}
                aria-busy={sending} className={PRIMARY}>
            {sending && <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"/>}
            {intl.formatMessage({id: sending ? 'travel_pins.offline.sending' : 'travel_pins.offline.send_now'})}
        </button>
    );
};

export default SendNowButton;
