import React, {useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {PhotoTooLargeError, shrinkPhoto} from '../../utils/shrinkPhoto';
import {readPhotoExif} from '../../utils/readPhotoExif';

// 一個地圖點最多幾張照片;與後端 TravelPin::MAX_PHOTOS 同一個數(決策 24vsz-1 第 8 點)
export const MAX_PHOTOS = 10;

// 至少 44px、按下有變化、長按不選字、Tab 焦點看得見(手機 App 體驗標準)。
const FIELD_BUTTON = "min-h-[44px] px-4 rounded-lg border text-sm font-medium transition-colors select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";
const LINK_BUTTON = "min-h-[44px] px-1 text-sm text-slate-500 underline underline-offset-2 hover:text-slate-800 active:text-slate-900 select-none disabled:opacity-50 disabled:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 rounded";

let nextKey = 0;
const newKey = () => `new-${nextKey += 1}`;

/** 地圖點原有的照片 → 照片欄的一項。 */
export const photoItemsFromPin = (pin) => (pin?.photos || []).map((photo) => ({key: `id-${photo.id}`, id: photo.id, url: photo.url}));

const moveItem = (items, from, to) => {
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    return next;
};

const PhotoTile = ({item, index, count, dragging, over, onRemove, onMove, onDragStart, onDragMove, onDragEnd, t, intl}) => {
    const [broken, setBroken] = useState(false);
    const src = item.preview || item.url;
    useEffect(() => setBroken(false), [src]);

    const onHandleKeyDown = (event) => {
        if ((event.key === 'ArrowLeft' || event.key === 'ArrowUp') && index > 0) {
            event.preventDefault();
            onMove(index, index - 1);
        } else if ((event.key === 'ArrowRight' || event.key === 'ArrowDown') && index < count - 1) {
            event.preventDefault();
            onMove(index, index + 1);
        }
    };

    return (
        <li
            data-photo-index={index}
            data-testid="photo-tile"
            className={`flex flex-col gap-1 rounded-lg transition-opacity ${dragging ? 'opacity-40' : ''} ${over ? 'ring-2 ring-pink-500 ring-offset-2' : ''}`}
        >
            <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-slate-100">
                {broken ? (
                    <div className="absolute inset-0 flex items-center justify-center p-1 text-center text-xs text-slate-500">
                        {t('travel_pins.photo.cannot_display')}
                    </div>
                ) : (
                    <img
                        src={src}
                        alt={intl.formatMessage({id: 'travel_pins.photo.thumbnail_alt_n'}, {n: index + 1})}
                        data-testid="photo-thumbnail"
                        draggable={false}
                        className="absolute inset-0 h-full w-full object-cover"
                        onError={() => setBroken(true)}
                    />
                )}
                {index === 0 && (
                    <span data-testid="photo-cover-badge" className="absolute left-1 bottom-1 rounded-full bg-pink-600 px-2 py-0.5 text-xs font-semibold text-white shadow">
                        {t('travel_pins.photo.cover')}
                    </span>
                )}
                {count > 1 && (
                    <button
                        type="button"
                        aria-label={intl.formatMessage({id: 'travel_pins.photo.drag_handle'}, {n: index + 1})}
                        data-testid="photo-drag-handle"
                        onPointerDown={(event) => onDragStart(event, index)}
                        onPointerMove={onDragMove}
                        onPointerUp={onDragEnd}
                        onPointerCancel={onDragEnd}
                        onKeyDown={onHandleKeyDown}
                        className="absolute right-0 top-0 flex h-11 w-11 cursor-grab items-center justify-center rounded-bl-lg bg-black/45 text-white select-none hover:bg-black/60 active:cursor-grabbing active:bg-black/70 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
                        style={{touchAction: 'none'}}
                    >
                        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                            <circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/>
                            <circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/>
                            <circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/>
                        </svg>
                    </button>
                )}
            </div>
            <button
                type="button"
                onClick={() => onRemove(index)}
                aria-label={intl.formatMessage({id: 'travel_pins.photo.remove_n'}, {n: index + 1})}
                className={`${FIELD_BUTTON} w-full px-2 border-red-200 bg-white text-red-600 hover:bg-red-50 active:bg-red-100`}
            >
                {t('travel_pins.photo.remove')}
            </button>
        </li>
    );
};

/**
 * 地圖點的照片欄(決策 24vsz-1 第 8~10 點;三種來源照決策 23vsz-1 第 9 點):最多 MAX_PHOTOS 張,每張是縮圖與「移除」,
 * 第一張標「封面」,拖右上角的把手(或 Tab 到把手按方向鍵)調順序。「加照片」一次可選多張(手機由系統問相簿或相機),
 * 旁邊固定一行提醒在這裡拍的不會進相簿;「或貼網址」點了才展開,每加一個網址多一張。
 * `value` 是照順序的陣列,每項 `{key, id?, url, file?, preview?}`:`id` 是原有的那張、`file` 是縮好待送的檔。
 * `onChange` 收新陣列或更新函式。選了照片時,這一批第一張讀得到拍攝地點或時間的,交給 `onPhotoInfo`(縮小前讀)。
 */
const PhotoField = ({value, onChange, onBusyChange, onPhotoInfo}) => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const inputRef = useRef(null);
    const [urlOpen, setUrlOpen] = useState(false);
    const [urlText, setUrlText] = useState('');
    const [busy, setBusy] = useState(false);
    const [errors, setErrors] = useState([]);
    const [drag, setDrag] = useState(null);

    useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);

    const count = value.length;
    const full = count >= MAX_PHOTOS;

    const onPick = async (event) => {
        const picked = Array.from(event.target.files || []);
        event.target.value = '';
        if (picked.length === 0) return;
        const room = MAX_PHOTOS - count;
        const accepted = picked.slice(0, room);
        const problems = picked.length > room ? [t('travel_pins.photo.over_limit', {max: MAX_PHOTOS, added: accepted.length})] : [];
        setErrors(problems);
        setBusy(true);
        let infoFound = false;
        try {
            for (const file of accepted) {
                // 拍攝地點與時間要在縮小之前讀:縮小時會把它們拿掉(決策 24vsz-1 第 10 點)
                if (!infoFound && onPhotoInfo) {
                    const info = await readPhotoExif(file);
                    if (info) {
                        infoFound = true;
                        onPhotoInfo(info);
                    }
                }
                try {
                    const shrunk = await shrinkPhoto(file);
                    const item = {key: newKey(), url: '', file: shrunk, preview: URL.createObjectURL(shrunk)};
                    onChange((items) => [...items, item].slice(0, MAX_PHOTOS));
                } catch (err) {
                    problems.push(t(err instanceof PhotoTooLargeError ? 'travel_pins.photo.too_large' : 'travel_pins.photo.unreadable'));
                    setErrors([...problems]);
                }
            }
        } finally {
            setBusy(false);
        }
    };

    const addUrl = () => {
        const url = urlText.trim();
        if (!url || full) return;
        onChange((items) => [...items, {key: newKey(), url}].slice(0, MAX_PHOTOS));
        setUrlText('');
        setErrors([]);
    };

    const onRemove = (index) => {
        const removed = value[index];
        if (removed?.preview) URL.revokeObjectURL(removed.preview);
        setErrors([]);
        onChange((items) => items.filter((_, i) => i !== index));
    };

    const onMove = (from, to) => onChange((items) => moveItem(items, from, to));

    // 拖曳用 pointer 事件自己算(滑鼠與手指同一套):把手抓住指標,放開時落在哪一張上就移到那一格
    const tileIndexAt = (event) => {
        const element = document.elementFromPoint?.(event.clientX, event.clientY);
        const tile = element?.closest?.('[data-photo-index]');
        return tile ? Number(tile.getAttribute('data-photo-index')) : null;
    };
    const onDragStart = (event, index) => {
        event.currentTarget.setPointerCapture?.(event.pointerId);
        setDrag({from: index, over: index, pointerId: event.pointerId});
    };
    const onDragMove = (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return;
        const over = tileIndexAt(event);
        if (over != null && over !== drag.over) setDrag({...drag, over});
    };
    const onDragEnd = (event) => {
        if (!drag || event.pointerId !== drag.pointerId) return;
        const over = event.type === 'pointercancel' ? null : (tileIndexAt(event) ?? drag.over);
        if (over != null && over !== drag.from) onMove(drag.from, over);
        setDrag(null);
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-gradient-to-br from-pink-400 to-rose-500 rounded-lg flex items-center justify-center text-white text-sm" aria-hidden="true">📷</div>
                <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.photo.label')}</h4>
                <span className="ml-auto text-xs text-slate-500" data-testid="photo-count">{t('travel_pins.photo.count', {count, max: MAX_PHOTOS})}</span>
            </div>
            <div className="bg-gradient-to-br from-pink-50 to-rose-50 border border-pink-200/50 rounded-xl p-4 space-y-3">
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                    data-testid="photo-file-input"
                    onChange={onPick}
                />
                {count > 0 && (
                    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5" aria-label={t('travel_pins.photo.label')}>
                        {value.map((item, index) => (
                            <PhotoTile
                                key={item.key}
                                item={item}
                                index={index}
                                count={count}
                                dragging={drag?.from === index}
                                over={drag != null && drag.over === index && drag.from !== index}
                                onRemove={onRemove}
                                onMove={onMove}
                                onDragStart={onDragStart}
                                onDragMove={onDragMove}
                                onDragEnd={onDragEnd}
                                t={t}
                                intl={intl}
                            />
                        ))}
                    </ul>
                )}
                {count > 1 && <p className="text-xs text-slate-500">{t('travel_pins.photo.reorder_hint')}</p>}
                <div className="space-y-1">
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        disabled={busy || full}
                        aria-describedby="photo-camera-hint"
                        className={`${FIELD_BUTTON} w-full border-pink-300 bg-white text-pink-700 hover:bg-pink-50 active:bg-pink-100 disabled:opacity-50 disabled:hover:bg-white`}
                    >
                        {t('travel_pins.photo.add')}
                    </button>
                    <p id="photo-camera-hint" className="text-xs text-slate-500">{t('travel_pins.photo.camera_roll_hint')}</p>
                </div>
                {full && <p className="text-sm text-slate-600" data-testid="photo-limit-note">{t('travel_pins.photo.limit_reached', {max: MAX_PHOTOS})}</p>}
                {busy && <p className="text-sm text-slate-500" role="status">{t('travel_pins.photo.processing')}</p>}
                {errors.map((message, i) => <p key={i} className="text-sm text-red-600" role="alert">{message}</p>)}
                {urlOpen ? (
                    <div className="flex gap-2">
                        <input
                            type="url"
                            inputMode="url"
                            value={urlText}
                            disabled={full}
                            onChange={(event) => setUrlText(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault();
                                    addUrl();
                                }
                            }}
                            aria-label={t('travel_pins.photo.url_label')}
                            placeholder={t('travel_pins.form.photo_url_placeholder')}
                            className="min-w-0 flex-1 min-h-[44px] border border-gray-300 bg-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-pink-400 disabled:bg-slate-100"
                            style={{fontSize: '16px'}}
                            autoFocus
                        />
                        <button
                            type="button"
                            onClick={addUrl}
                            disabled={full || !urlText.trim()}
                            className={`${FIELD_BUTTON} shrink-0 border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100 disabled:opacity-50`}
                        >
                            {t('travel_pins.photo.add_url')}
                        </button>
                    </div>
                ) : (
                    <button type="button" onClick={() => setUrlOpen(true)} disabled={full} className={LINK_BUTTON}>
                        {t('travel_pins.photo.paste_url')}
                    </button>
                )}
            </div>
        </div>
    );
};

export default PhotoField;
