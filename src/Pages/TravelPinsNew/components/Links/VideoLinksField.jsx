import React, {useId, useState} from 'react';
import {useIntl} from 'react-intl';
import {MAX_VIDEOS, youtubeThumbnailUrl, youtubeVideoId} from '../../utils/travelLinks';
import {HEADING, ICON_BUTTON, INPUT, SECONDARY_BUTTON} from './linkClass';

// 表單「更多」與旅程顯示區裡的影片欄(決策 24vsz-1 第 13 點):一次貼一個、加到五支、上下移、移除。
// 貼的不是 YouTube 影片網址就當場說明、不加進去,不必等到存檔才被後端擋。
// value 是照先後排的 [{url, youtube_id}]。
const VideoLinksField = ({value, onChange}) => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const inputId = useId();
    const [text, setText] = useState('');
    const [invalid, setInvalid] = useState(false);
    const full = value.length >= MAX_VIDEOS;

    const add = () => {
        const url = text.trim();
        if (!url || full) return;
        const id = youtubeVideoId(url);
        if (!id) {
            setInvalid(true);
            return;
        }
        onChange([...value, {url, youtube_id: id}]);
        setText('');
        setInvalid(false);
    };

    const move = (index, delta) => {
        const next = [...value];
        const [item] = next.splice(index, 1);
        next.splice(index + delta, 0, item);
        onChange(next);
    };

    return (
        <div className="space-y-3" data-testid="video-links-field">
            <label htmlFor={inputId} className={HEADING}>
                <span className="w-6 h-6 bg-gradient-to-br from-red-500 to-rose-600 rounded-lg flex items-center justify-center text-white text-sm" aria-hidden="true">🎬</span>
                <span>{t('travel_pins.links.videos_label')}</span>
            </label>
            {value.length > 0 && (
                <ol className="space-y-2">
                    {value.map((video, index) => (
                        <li key={`${video.url}-${index}`} data-testid="video-link-row" className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-1.5">
                            <img src={youtubeThumbnailUrl(video.youtube_id)} alt="" loading="lazy" className="h-10 w-16 shrink-0 rounded bg-slate-100 object-cover"/>
                            <span className="min-w-0 flex-1 truncate text-sm text-slate-700" title={video.url}>{video.url}</span>
                            <button type="button" onClick={() => move(index, -1)} disabled={index === 0}
                                    aria-label={t('travel_pins.links.move_up')} className={ICON_BUTTON}>↑</button>
                            <button type="button" onClick={() => move(index, 1)} disabled={index === value.length - 1}
                                    aria-label={t('travel_pins.links.move_down')} className={ICON_BUTTON}>↓</button>
                            <button type="button" onClick={() => onChange(value.filter((_, i) => i !== index))}
                                    aria-label={t('travel_pins.links.remove')} className={ICON_BUTTON}>✕</button>
                        </li>
                    ))}
                </ol>
            )}
            <div className="flex gap-2">
                <input
                    id={inputId}
                    type="url"
                    inputMode="url"
                    value={text}
                    disabled={full}
                    onChange={(event) => {
                        setText(event.target.value);
                        setInvalid(false);
                    }}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                            event.preventDefault();
                            add();
                        }
                    }}
                    aria-invalid={invalid || undefined}
                    aria-describedby={invalid ? `${inputId}-error` : undefined}
                    placeholder={t('travel_pins.links.video_placeholder')}
                    className={INPUT}
                    style={{fontSize: '16px'}}
                />
                <button type="button" onClick={add} disabled={full || !text.trim()} className={SECONDARY_BUTTON}>
                    {t('travel_pins.links.video_add')}
                </button>
            </div>
            {invalid && <p id={`${inputId}-error`} role="alert" className="text-sm text-red-600">{t('travel_pins.links.video_invalid')}</p>}
            {full && <p className="text-sm text-slate-600">{t('travel_pins.links.video_limit')}</p>}
        </div>
    );
};

export default VideoLinksField;
