import React, {useState} from 'react';
import {useIntl} from 'react-intl';
import {useAuthStore} from '../../../../stores';
import {useUpdateTravelTripLinks} from '../../../../APIs/travel-trips';
import TravelVideos from './TravelVideos';
import RelatedTravelPosts from './RelatedTravelPosts';
import VideoLinksField from './VideoLinksField';
import PostLinksField from './PostLinksField';
import {PRIMARY_BUTTON, SECONDARY_BUTTON} from './linkClass';

// 旅程的影片與文章(決策 24vsz-1 第 13、14 點),登記在「旅程的顯示區」(stores/tripPanelStore.js 的 registerTripPanelSection),
// 所以清單每一趟段標題底下與選了那一趟時地圖旁的卡片兩處都有。訪客看得到縮圖與相關文章;
// 登入的管理者多一顆「編輯影片與文章」,在原地展開兩個欄位(不另開彈出視窗),儲存送出那一趟的修改。
const TripLinks = ({trip, where}) => {
    const intl = useIntl();
    const t = (id) => intl.formatMessage({id});
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const [editing, setEditing] = useState(false);
    const [videos, setVideos] = useState([]);
    const [posts, setPosts] = useState([]);
    const save = useUpdateTravelTripLinks();

    const currentVideos = trip.videos || [];
    const currentPosts = trip.posts || [];
    const hasLinks = currentVideos.length > 0 || currentPosts.length > 0;
    if (!isLoggedIn && !hasLinks) return null;

    const startEditing = () => {
        setVideos(currentVideos);
        setPosts(currentPosts);
        setEditing(true);
    };

    const onSave = () => {
        save.mutate(
            {id: trip.id, videoUrls: videos.map((video) => video.url), postIds: posts.map((post) => post.id)},
            {onSuccess: () => setEditing(false)},
        );
    };

    if (editing) {
        return (
            <div data-testid="trip-links-editor" className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <VideoLinksField value={videos} onChange={setVideos}/>
                <PostLinksField value={posts} onChange={setPosts}/>
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setEditing(false)} disabled={save.isPending} className={SECONDARY_BUTTON}>
                        {t('travel_pins.links.trip_cancel')}
                    </button>
                    <button type="button" onClick={onSave} disabled={save.isPending} className={PRIMARY_BUTTON}>
                        {save.isPending ? t('travel_pins.links.trip_saving') : t('travel_pins.links.trip_save')}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div data-testid="trip-links" className="space-y-3">
            <TravelVideos videos={currentVideos} title={trip.name} compact={where === 'map'}/>
            <RelatedTravelPosts posts={currentPosts}/>
            {isLoggedIn && (
                <button type="button" onClick={startEditing} className={`${SECONDARY_BUTTON} w-full sm:w-auto`}>
                    {t('travel_pins.links.trip_edit')}
                </button>
            )}
        </div>
    );
};

// 地圖旁那張卡片換一趟時重用同一個掛載點(TripPanel 以登記的 key 畫),編輯中的草稿是前一趟的;
// 以旅程編號當 key,換一趟就整個重掛、草稿丟掉,不會拿前一趟的連結去存後一趟(__tests__/TravelPinLinks.test.js 守)。
const TripLinksSection = ({trip, where}) => <TripLinks key={trip.id} trip={trip} where={where}/>;

export default TripLinksSection;
