import React from 'react';
import {useAuthStore} from '../../../../stores';
import ShareLinkControls from './ShareLinkControls';

// 登記在「旅程的顯示區」的分享連結那一塊(決策 24vsz-1 第 19 點)。只畫在選了某一趟時地圖旁的卡片裡:
// 清單每一趟段標題底下都畫的話,一打開清單就要替每一趟各查一次有沒有連結。只有登入的管理者看得到。
const TripShareLinkSection = ({trip, where}) => {
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    if (!isLoggedIn || where !== 'map') return null;
    return <ShareLinkControls kind="trip" id={trip.id}/>;
};

export default TripShareLinkSection;
