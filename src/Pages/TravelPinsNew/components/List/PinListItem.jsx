import React from 'react';
import {useIntl} from 'react-intl';
import removeMarkdown from 'remove-markdown';
import {FOCUS} from './listClass';
import useOnlineStatus from '../../../../hooks/useOnlineStatus';
import OfflinePhotoThumb from '../Offline/OfflinePhotoThumb';

// 清單的一則(決策 24vsz-1 第 21 點):封面縮圖(回應的 photo_url 就是第一張,沒有照片時是佔位圖)、標題、造訪日期、
// 筆記前兩行;只有自己看的點有鎖頭(訪客拿不到這種點,所以只有管理者看得到);有錄音的點在鎖頭旁邊多一個麥克風、有影片的再多一個 🎬(決策 24vsz-1 第 21 點)。
// 選取模式時左邊多一格勾選,點整列是勾 / 取消;管理者在同一天有兩則以上時右邊多一個拖曳把手(dragHandle)。
const PinListItem = ({pin, sectionKey, highlighted, selectMode, selected, onToggleSelected, onOpen, dragHandle, dragState}) => {
    const intl = useIntl();
    const online = useOnlineStatus();
    const t = (id, values) => intl.formatMessage({id}, values);
    const note = pin.note ? removeMarkdown(pin.note).trim() : '';
    const isPrivate = pin.visibility === 'private';
    const voiceCount = pin.voice_notes?.length || 0;
    const videoCount = pin.videos?.length || 0;

    return (
        <li
            data-pin-id={pin.id}
            data-day={pin.visited_at}
            data-section={sectionKey}
            aria-current={highlighted ? 'true' : undefined}
            className={`flex items-stretch gap-1 rounded-xl transition-colors ${highlighted ? 'bg-indigo-50 ring-2 ring-indigo-400' : ''} ${dragState === 'dragging' ? 'opacity-50' : ''} ${dragState === 'over' ? 'ring-2 ring-indigo-300 ring-dashed bg-indigo-50/60' : ''}`}
        >
            {selectMode && (
                <label className={`flex min-h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg select-none hover:bg-slate-100 active:bg-slate-200`}>
                    <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => onToggleSelected(pin.id)}
                        aria-label={t('travel_pins.list.select_pin', {title: pin.title})}
                        className={`h-5 w-5 rounded border-slate-300 text-indigo-600 ${FOCUS}`}
                    />
                </label>
            )}
            <button
                type="button"
                onClick={() => (selectMode ? onToggleSelected(pin.id) : onOpen(pin))}
                className={`flex min-h-11 min-w-0 flex-1 items-start gap-3 rounded-xl p-2 text-left transition-colors hover:bg-slate-100 active:bg-slate-200 ${FOCUS}`}
            >
                {pin.photo_url && online ? (
                    <img src={pin.photo_url} alt="" loading="lazy" data-testid="pin-list-thumb"
                         className="h-14 w-14 shrink-0 rounded-lg bg-slate-100 object-cover"/>
                ) : pin.photo_url ? (
                    <OfflinePhotoThumb className="h-14 w-14 rounded-lg"/>
                ) : (
                    <span data-testid="pin-list-thumb-placeholder" aria-hidden="true"
                          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xl text-slate-400">📍</span>
                )}
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                        {isPrivate && (
                            <span data-testid="pin-list-lock" title={t('travel_pins.visibility.private')}>
                                <span aria-hidden="true">🔒</span>
                                <span className="sr-only">{t('travel_pins.visibility.private')}</span>
                            </span>
                        )}
                        {voiceCount > 0 && (
                            <span data-testid="pin-list-voice" title={t('travel_pins.voice.list_badge', {count: voiceCount})}>
                                <span aria-hidden="true">🎙️</span>
                                <span className="sr-only">{t('travel_pins.voice.list_badge', {count: voiceCount})}</span>
                            </span>
                        )}
                        {videoCount > 0 && (
                            <span data-testid="pin-list-video" title={t('travel_pins.links.list_badge', {count: videoCount})}>
                                <span aria-hidden="true">🎬</span>
                                <span className="sr-only">{t('travel_pins.links.list_badge', {count: videoCount})}</span>
                            </span>
                        )}
                        <span className="truncate font-medium text-slate-900">{pin.title}</span>
                    </span>
                    <span className="block text-xs text-slate-500">
                        {pin.visited_at ? intl.formatDate(new Date(pin.visited_at), {timeZone: 'UTC'}) : ''}
                    </span>
                    {note && (
                        <span data-testid="pin-list-note" className="mt-0.5 line-clamp-2 text-sm text-slate-600">{note}</span>
                    )}
                </span>
            </button>
            {dragHandle}
        </li>
    );
};

export default PinListItem;
