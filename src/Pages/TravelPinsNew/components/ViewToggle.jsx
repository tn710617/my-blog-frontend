import React from 'react';
import {useIntl} from 'react-intl';
import {useListStore} from '../stores/listStore';
import {FOCUS} from './List/listClass';

// 手機寬地圖頁上方的「地圖 / 清單」切換(決策 24vsz-1 第 21 點);電腦寬清單固定在左欄,不畫它。
const ViewToggle = () => {
    const intl = useIntl();
    const view = useListStore((s) => s.view);
    const setView = useListStore((s) => s.setView);

    const tab = (value, labelId) => (
        <button
            type="button"
            role="tab"
            aria-selected={view === value}
            onClick={() => setView(value)}
            className={`flex-1 min-h-11 rounded-lg text-sm font-semibold select-none transition-colors ${FOCUS} ${view === value
                ? 'bg-white text-slate-900 shadow-sm hover:bg-white active:bg-slate-100'
                : 'text-slate-600 hover:bg-white/60 active:bg-white/80'}`}
        >
            {intl.formatMessage({id: labelId})}
        </button>
    );

    return (
        <div className="shrink-0 bg-gray-50 px-3 py-1.5 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
            <div role="tablist" aria-label={intl.formatMessage({id: 'travel_pins.list.view_toggle'})}
                 className="flex gap-1 rounded-xl bg-slate-200/70 p-1">
                {tab('map', 'travel_pins.list.view_map')}
                {tab('list', 'travel_pins.list.view_list')}
            </div>
        </div>
    );
};

export default ViewToggle;
