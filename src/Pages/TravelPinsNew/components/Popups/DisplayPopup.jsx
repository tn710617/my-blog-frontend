import React, {useState} from 'react';
import {useIntl} from 'react-intl';
import {useModalStore} from '../../stores/modalStore';
import {useMapStore} from '../../stores/mapStore';
import {markdownToHtml} from '../../utils/markdownUtils';
import {copyPinUrlToClipboard, copyTextToClipboard, generateShareUrl} from '../../utils/urlUtils';
import {usePinFromCache} from '../../hooks/useTravelPinsApi';
import {useSharedContent} from '../../../../APIs/travel-pins';
import ShareLinkControls from '../Share/ShareLinkControls';
import {createModalClasses} from '../../utils/modalStyles';
import {useAuthStore} from '../../../../stores';
import PhotoCarousel from './PhotoCarousel';
import VoiceNotePlayer from '../VoiceNotePlayer';
import {useTravelTrips} from '../../../../APIs/travel-trips';
import {useTripDates} from '../Modals/TripField';
import TravelVideos from '../Links/TravelVideos';
import RelatedTravelPosts from '../Links/RelatedTravelPosts';
import useOnlineStatus from '../../../../hooks/useOnlineStatus';
import OfflineMediaNotice from '../Offline/OfflineMediaNotice';

// 至少 44px、按下有變化、長按不選字(決策 23vsz-1 第 3 點採用的手機 App 體驗標準)。
const ACTION_BUTTON = "flex-1 min-h-[44px] font-medium py-2.5 px-4 rounded-lg transition-colors text-sm flex items-center justify-center gap-2 select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";

const DisplayPopup = () => {
    const intl = useIntl();
    const online = useOnlineStatus();
    const activeModal = useModalStore((s) => s.activeModal);
    const modalData = useModalStore((s) => s.modalData);
    const openModal = useModalStore((s) => s.openModal);
    const [copied, setCopied] = useState(false);
    const [copyError, setCopyError] = useState('');

    const pinId = modalData?.pinId || modalData?.pin?.id;
    const latestPin = usePinFromCache(pinId);
    const pin = latestPin || modalData?.pin;
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const mapInstance = useMapStore((s) => s.mapInstance);
    const {data: trips = []} = useTravelTrips();
    const tripDates = useTripDates();
    const {data: shared} = useSharedContent();

    if (activeModal !== 'display' || !pinId || !pin) return null;

    const t = (id) => intl.formatMessage({id});
    const photos = pin.photos || [];
    const voiceNotes = pin.voice_notes || [];
    const formatDate = (date) => intl.formatDate(new Date(date));

    const onFlyTo = () => {
        if (!mapInstance || !pin.coordinates) return;

        // 直接使用 pin.coordinates，與深連結功能一致
        mapInstance.flyTo({
            center: pin.coordinates, // pin.coordinates 已經是 Mapbox 格式 [lng, lat]
            zoom: 15,
            duration: 2000
        });
    };

    // 拿非公開連結來看的人複製只有自己看的點時,給的是那條分享網址;帶點編號的網址對別人只會是找不到(決策 24vsz-1 第 18、19 點)
    const sharedUrl = !isLoggedIn && pin.visibility === 'private' && shared?.token ? generateShareUrl(shared.token) : null;

    const onCopy = async () => {
        setCopyError('');
        const res = sharedUrl ? await copyTextToClipboard(sharedUrl) : await copyPinUrlToClipboard(pin.id);
        if (res?.success) {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } else {
            setCopyError(res?.error || '');
        }
    };

    const onEdit = () => openModal('form', {pin});
    const onDelete = () => openModal('delete', {pin, pinId: pin.id});

    // 點任一張打開放大畫面,放大畫面裡可以在這幾張之間換(決策 24vsz-1 第 8 點)
    const onPhoto = (index) => {
        openModal('photo', {photos, index, title: pin.title, pin, pinId: pin.id});
    };

    return (
        <div className={createModalClasses.body()}>
            {/* 訪客看不到的點要一眼分得出來(決策 24vsz-1 第 17、18 點) */}
            {pin.visibility === 'private' && (
                <p data-testid="pin-private-badge"
                   className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 text-white text-xs font-medium px-3 py-1">
                    <span aria-hidden="true">🔒</span>
                    {t('travel_pins.visibility.private')}
                </p>
            )}

            {pin.visited_at && (
                <p className="text-sm text-slate-500">📍 {formatDate(pin.visited_at)}</p>
            )}

            {/* 這個點屬於哪一趟旅程與那一趟的起訖(決策 24vsz-1 第 15 點);起訖從旅程清單拿,點的回應只帶編號與名字 */}
            {pin.travel_trip && (() => {
                const dates = tripDates(trips.find((trip) => trip.id === pin.travel_trip.id));
                return (
                    <p data-testid="pin-trip-line" className="flex flex-wrap items-baseline gap-x-2 text-sm text-slate-700">
                        <span aria-hidden="true">🧳</span>
                        <span className="sr-only">{t('travel_pins.trip.label')}:</span>
                        <span className="font-medium">{pin.travel_trip.name}</span>
                        {dates && <span className="text-slate-500">{dates}</span>}
                    </p>
                );
            })()}

            {pin.note && (
                <section className="space-y-3">
                    <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                        <span className="text-base">📝</span>
                        {t('travel_pins.popup.travel_notes')}
                    </h4>
                    <div
                        className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/50 rounded-xl p-4">
                        <div className="text-sm text-slate-700 leading-relaxed max-w-none"
                             dangerouslySetInnerHTML={{__html: markdownToHtml(pin.note)}}/>
                    </div>
                </section>
            )}

            {photos.length > 0 && (
                <section className="space-y-3">
                    <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                        <span className="text-base">📷</span>
                        {t('travel_pins.popup.photo')}
                    </h4>
                    {online ? <PhotoCarousel photos={photos} title={pin.title} onOpen={onPhoto}/>
                        : <OfflineMediaNotice icon="📷" messageId="travel_pins.offline.photos_unavailable"/>}
                </section>
            )}

            {/* 錄音排在照片正下方:一邊聽一邊滑照片;播放器在 voicePlayerStore,打開照片放大畫面也不停(決策 24vsz-1 第 11 點) */}
            {voiceNotes.length > 0 && (
                <section className="space-y-3" data-testid="pin-voice-notes">
                    <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide flex items-center gap-2">
                        <span className="text-base" aria-hidden="true">🎙️</span>
                        {t('travel_pins.popup.voice_notes')}
                    </h4>
                    {online ? (
                        <ul className="space-y-2">
                            {voiceNotes.map((note, index) => (
                                <VoiceNotePlayer key={note.id} noteKey={`pin-${pin.id}-voice-${note.id}`} src={note.url}
                                                 duration={note.duration} index={index}/>
                            ))}
                        </ul>
                    ) : <OfflineMediaNotice icon="🎙️" messageId="travel_pins.offline.voice_unavailable"/>}
                </section>
            )}

            {/* 影片與相關文章排在照片、錄音之後(決策 24vsz-1 第 13、14 點);換一個點時整塊重掛,播放器跟著收起 */}
            <TravelVideos key={`videos-${pin.id}`} videos={pin.videos} title={pin.title}/>
            <RelatedTravelPosts posts={pin.posts}/>

            {/* 只有自己看的點可以用非公開連結分享給朋友;公開的點用下面一般的複製連結就好(決策 24vsz-1 第 19 點) */}
            {isLoggedIn && online && pin.visibility === 'private' && <ShareLinkControls kind="pin" id={pin.id}/>}

            <footer className="space-y-3 pt-2">
                {/* 第一排：無需登入的功能 */}
                <div className="flex gap-3">
                    <button
                        type="button"
                        onClick={onFlyTo}
                        className={`${ACTION_BUTTON} bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white`}
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                            <circle cx="12" cy="10" r="3"/>
                        </svg>
                        {t('travel_pins.popup.fly_to')}
                    </button>

                    <button
                        type="button"
                        onClick={onCopy}
                        className={`${ACTION_BUTTON} bg-gray-200 hover:bg-gray-300 active:bg-gray-400 text-gray-700`}
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            {copied ? (
                                <polyline points="20,6 9,17 4,12"/>
                            ) : (
                                <>
                                    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
                                    <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
                                </>
                            )}
                        </svg>
                        {copied ? t('travel_pins.popup.copied') : t('travel_pins.popup.copy_link')}
                    </button>
                </div>

                {copyError && (
                    <div className="text-red-600 text-xs text-center">{copyError}</div>
                )}

                {/* 第二排：需要登入的功能 */}
                {isLoggedIn && (
                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onEdit}
                            className={`${ACTION_BUTTON} bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white`}
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M12 20h9"/>
                                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                            </svg>
                            {t('travel_pins.popup.edit_button')}
                        </button>

                        <button
                            type="button"
                            onClick={onDelete}
                            className={`${ACTION_BUTTON} bg-red-600 hover:bg-red-700 active:bg-red-800 text-white`}
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <polyline points="3,6 5,6 21,6"/>
                                <path d="m19,6v14a2,2 0,0 1,-2,2H7a2,2 0,0 1,-2,-2V6m3,0V4a2,2 0,0 1,2,-2h4a2,2 0,0 1,2,2V6"/>
                            </svg>
                            {t('travel_pins.popup.delete_button')}
                        </button>
                    </div>
                )}
            </footer>
        </div>
    );
};

export default DisplayPopup;
