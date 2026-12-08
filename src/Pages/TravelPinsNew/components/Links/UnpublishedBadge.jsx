import React from 'react';
import {useIntl} from 'react-intl';

// 未公開(草稿或不公開)文章的標示;只有用網站登入的管理者拿得到這種文章(決策 24vsz-1 第 14 點)。
const UnpublishedBadge = () => {
    const intl = useIntl();
    return (
        <span data-testid="post-unpublished-badge" className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
            {intl.formatMessage({id: 'travel_pins.links.unpublished'})}
        </span>
    );
};

export default UnpublishedBadge;
