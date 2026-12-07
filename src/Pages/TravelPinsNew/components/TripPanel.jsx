import React from 'react';
import {useTripPanelStore} from '../stores/tripPanelStore';

// 「旅程的顯示區」的掛載點(接口見 stores/tripPanelStore.js)。where 是 'list'(段標題底下)或 'map'(地圖旁的卡片),
// 讓登記的內容需要時分辨畫在哪裡。沒有內容時這個 div 沒有子元素,empty:hidden 讓它不佔位置。
const TripPanel = ({trip, where, className = ''}) => {
    const sections = useTripPanelStore((s) => s.sections);
    return (
        <div data-testid={`trip-panel-${where}-${trip.id}`} className={`empty:hidden flex flex-col gap-2 ${className}`}>
            {sections.map(({key, Component}) => <Component key={key} trip={trip} where={where}/>)}
        </div>
    );
};

export default TripPanel;
