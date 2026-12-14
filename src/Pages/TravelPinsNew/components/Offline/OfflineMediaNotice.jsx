import React from 'react';
import {useIntl} from 'react-intl';

const OfflineMediaNotice = ({messageId, icon}) => {
    const intl = useIntl();
    return (
        <p role="note" data-testid="offline-media-notice"
           className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-sm text-slate-600">
            <span aria-hidden="true">{icon}</span>
            <span>{intl.formatMessage({id: messageId})}</span>
        </p>
    );
};

export default OfflineMediaNotice;
