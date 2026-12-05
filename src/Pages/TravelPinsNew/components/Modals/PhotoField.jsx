import React, {useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {PhotoTooLargeError, shrinkPhoto} from '../../utils/shrinkPhoto';

// 至少 44px、按下有變化、長按不選字、Tab 焦點看得見(手機 App 體驗標準)。
const FIELD_BUTTON = "min-h-[44px] px-4 rounded-lg border text-sm font-medium transition-colors select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";
const LINK_BUTTON = "min-h-[44px] px-1 text-sm text-slate-500 underline underline-offset-2 hover:text-slate-800 active:text-slate-900 select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 rounded";

export const NO_PHOTO = {url: '', file: null, preview: null, changed: false};

/**
 * 地圖點的照片欄(決策 23vsz-1 第 9 點):一顆「加照片」(手機由系統問相簿或相機)、底下「或貼網址」點了才展開;
 * 已有照片時是縮圖與「換掉」「移除」。三種來源互相取代,`value` 一次只有一種:
 * `{url}` 外部連結或原本的照片網址、`{file, preview}` 縮好待送的檔、兩者皆空 = 沒有照片;`changed` 表示這次編輯動過照片。
 */
const PhotoField = ({value, onChange, onBusyChange}) => {
    const intl = useIntl();
    const t = (id) => intl.formatMessage({id});
    const inputRef = useRef(null);
    const [urlOpen, setUrlOpen] = useState(false);
    const [urlText, setUrlText] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [thumbBroken, setThumbBroken] = useState(false);

    const thumbSrc = value.preview || value.url;
    useEffect(() => setThumbBroken(false), [thumbSrc]);
    useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);

    const replaceWith = (next) => {
        if (value.preview) URL.revokeObjectURL(value.preview);
        onChange({...NO_PHOTO, ...next, changed: true});
    };

    const onPick = async (event) => {
        const picked = event.target.files?.[0];
        event.target.value = '';
        if (!picked) return;
        setError('');
        setBusy(true);
        try {
            const file = await shrinkPhoto(picked);
            replaceWith({file, preview: URL.createObjectURL(file)});
            setUrlText('');
        } catch (err) {
            setError(t(err instanceof PhotoTooLargeError ? 'travel_pins.photo.too_large' : 'travel_pins.photo.unreadable'));
        } finally {
            setBusy(false);
        }
    };

    const onUrlChange = (event) => {
        setUrlText(event.target.value);
        setError('');
        replaceWith({url: event.target.value.trim()});
    };

    const onRemove = () => {
        setUrlText('');
        setError('');
        replaceWith({});
    };

    const pickButton = (labelId, className) => (
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className={className}>
            {t(labelId)}
        </button>
    );

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-gradient-to-br from-pink-400 to-rose-500 rounded-lg flex items-center justify-center text-white text-sm">📷</div>
                <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.photo.label')}</h4>
            </div>
            <div className="bg-gradient-to-br from-pink-50 to-rose-50 border border-pink-200/50 rounded-xl p-4 space-y-3">
                <input
                    ref={inputRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                    data-testid="photo-file-input"
                    onChange={onPick}
                />
                {thumbSrc ? (
                    <div className="flex items-center gap-4">
                        <div className="relative w-24 h-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                            {thumbBroken ? (
                                <div className="absolute inset-0 flex items-center justify-center p-1 text-center text-xs text-slate-500">
                                    {t('travel_pins.photo.cannot_display')}
                                </div>
                            ) : (
                                <img
                                    src={thumbSrc}
                                    alt={t('travel_pins.photo.thumbnail_alt')}
                                    data-testid="photo-thumbnail"
                                    className="absolute inset-0 w-full h-full object-cover"
                                    onError={() => setThumbBroken(true)}
                                />
                            )}
                        </div>
                        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
                            {pickButton('travel_pins.photo.replace', `${FIELD_BUTTON} border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100 disabled:opacity-50`)}
                            <button type="button" onClick={onRemove} disabled={busy}
                                    className={`${FIELD_BUTTON} border-red-200 bg-white text-red-600 hover:bg-red-50 active:bg-red-100 disabled:opacity-50`}>
                                {t('travel_pins.photo.remove')}
                            </button>
                        </div>
                    </div>
                ) : (
                    pickButton('travel_pins.photo.add', `${FIELD_BUTTON} w-full border-pink-300 bg-white text-pink-700 hover:bg-pink-50 active:bg-pink-100 disabled:opacity-50`)
                )}
                {busy && <p className="text-sm text-slate-500" role="status">{t('travel_pins.photo.processing')}</p>}
                {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
                {urlOpen ? (
                    <input
                        type="url"
                        inputMode="url"
                        value={urlText}
                        onChange={onUrlChange}
                        aria-label={t('travel_pins.photo.url_label')}
                        placeholder={t('travel_pins.form.photo_url_placeholder')}
                        className="w-full min-h-[44px] border border-gray-300 bg-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-pink-400"
                        style={{fontSize: '16px'}}
                        autoFocus
                    />
                ) : (
                    <button type="button" onClick={() => setUrlOpen(true)} className={LINK_BUTTON}>
                        {t('travel_pins.photo.paste_url')}
                    </button>
                )}
            </div>
        </div>
    );
};

export default PhotoField;
