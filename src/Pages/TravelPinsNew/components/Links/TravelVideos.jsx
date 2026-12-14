import React, {createContext, useContext, useEffect, useState} from 'react';
import {useIntl} from 'react-intl';
import {youtubeEmbedUrl, youtubeThumbnailUrl, youtubeWatchUrl} from '../../utils/travelLinks';
import {FOCUS, HEADING} from './linkClass';
import useOnlineStatus from '../../../../hooks/useOnlineStatus';
import OfflineMediaNotice from '../Offline/OfflineMediaNotice';

// 地圖點內容與旅程顯示區的影片(決策 24vsz-1 第 13 點)。每支先是一張縮圖,點了才在原地換成播放器並開始播,
// 沒點的不載入播放器(__tests__/TravelPinLinks.test.js 斷言點之前頁面裡沒有播放器框),掛了好幾支的點只多幾張縮圖;同時只開一支。
// 每支旁邊固定一顆「到 YouTube 看」(新分頁):YouTube 設成「私人」的影片內嵌播不出來、iPhone 瀏覽器裡的 360 影片
// 不能轉視角,這兩種都靠它去 YouTube 看,所以不能省。
// compact:地圖旁那張卡片(只佔地圖區塊不到一半高)用,縮圖兩欄,點開播放的那一支佔滿一列,地圖不被一張大縮圖蓋住。
export const VideosHiddenContext = createContext(false);

const TravelVideos = ({videos, title, compact = false}) => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const hidden = useContext(VideosHiddenContext);
    const online = useOnlineStatus();
    const [playing, setPlaying] = useState(null);
    useEffect(() => {
        if (hidden) setPlaying(null);
    }, [hidden]);
    // 後端認不出編號的那一支(存進去之後規則才變)沒有縮圖可畫,不顯示
    videos = (videos || []).filter((video) => video.youtube_id);

    if (!videos.length) return null;

    return (
        <section className="space-y-3" data-testid="travel-videos">
            <h4 className={HEADING}>
                <span className="text-base" aria-hidden="true">🎬</span>
                {t('travel_pins.links.videos')}
            </h4>
            {!online ? <OfflineMediaNotice icon="🎬" messageId="travel_pins.offline.videos_unavailable"/> : (
            <ul className={`grid gap-3 ${compact ? 'grid-cols-2' : ''}`}>
                {videos.map((video, index) => (
                    <li key={`${video.youtube_id}-${index}`} className={`space-y-1 ${compact && playing === index ? 'col-span-2' : ''}`}>
                        {playing === index && !hidden ? (
                            <iframe
                                src={youtubeEmbedUrl(video.youtube_id)}
                                title={t('travel_pins.links.player_title', {n: index + 1, title: title || ''})}
                                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                                allowFullScreen
                                referrerPolicy="strict-origin-when-cross-origin"
                                className="aspect-video w-full rounded-xl bg-black"
                            />
                        ) : (
                            <button
                                type="button"
                                data-testid="video-thumbnail"
                                onClick={() => setPlaying(index)}
                                aria-label={t('travel_pins.links.play_video', {n: index + 1})}
                                className={`group relative block min-h-11 aspect-video w-full overflow-hidden rounded-xl bg-slate-900 select-none transition-transform active:scale-[0.99] hover:brightness-110 ${FOCUS}`}
                            >
                                <img src={youtubeThumbnailUrl(video.youtube_id)} alt="" loading="lazy" className="h-full w-full object-cover"/>
                                <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
                                    <span className={`flex items-center justify-center rounded-full bg-black/70 text-white transition-colors group-hover:bg-red-600 ${compact ? 'h-9 w-9 text-base' : 'h-14 w-14 text-2xl'}`}>▶</span>
                                </span>
                            </button>
                        )}
                        <a
                            href={youtubeWatchUrl(video.youtube_id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-red-700 select-none transition-colors hover:bg-red-50 hover:text-red-800 active:bg-red-100 ${FOCUS}`}
                        >
                            {t('travel_pins.links.watch_on_youtube')}
                            <span aria-hidden="true">↗</span>
                            <span className="sr-only">{t('travel_pins.links.opens_new_tab')}</span>
                        </a>
                    </li>
                ))}
            </ul>
            )}
        </section>
    );
};

export default TravelVideos;
