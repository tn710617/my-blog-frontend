import React from 'react';
import {useIntl} from 'react-intl';
import {useVoicePlayerStore} from '../stores/voicePlayerStore';
import {formatClock} from '../utils/voiceNotes';

// 一段錄音的一列:播放 / 暫停鈕、第幾段、進度條與「已播 / 長度」(決策 24vsz-1 第 11 點)。
// 長度用後端記的 duration(Chrome 錄的 WebM 標頭沒有長度,<audio> 給的是 Infinity)。
// 播放狀態在 voicePlayerStore(元件樹外),這一列只是它的一個開關,卸載也不會停。
const VoiceNotePlayer = ({noteKey, src, duration, index, trailing = null}) => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const isCurrent = useVoicePlayerStore((s) => s.key === noteKey);
    const playing = useVoicePlayerStore((s) => s.key === noteKey && s.playing);
    const currentTime = useVoicePlayerStore((s) => (s.key === noteKey ? s.currentTime : 0));
    const failed = useVoicePlayerStore((s) => s.failedKey === noteKey);
    const toggle = useVoicePlayerStore((s) => s.toggle);

    const total = Number(duration) || 0;
    const played = Math.min(currentTime, total || currentTime);
    const percent = total > 0 ? Math.min(100, (played / total) * 100) : 0;
    const n = index + 1;

    return (
        <li className="flex items-center gap-3 rounded-xl border border-violet-200/70 bg-white px-2 py-2" data-testid="voice-note">
            <button
                type="button"
                onClick={() => toggle({key: noteKey, src})}
                aria-label={t(playing ? 'travel_pins.voice.pause_n' : 'travel_pins.voice.play_n', {n})}
                aria-pressed={playing}
                data-testid="voice-note-toggle"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white select-none transition-colors hover:bg-violet-700 active:bg-violet-800 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
            >
                {playing ? (
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>
                ) : (
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>
                )}
            </button>
            <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-700">{t('travel_pins.voice.nth', {n})}</span>
                    <span className="tabular-nums text-xs text-slate-500" data-testid="voice-note-time">
                        {isCurrent ? `${formatClock(played)} / ${formatClock(total)}` : formatClock(total)}
                    </span>
                </div>
                <div
                    role="progressbar"
                    aria-label={t('travel_pins.voice.progress_n', {n})}
                    aria-valuemin={0}
                    aria-valuemax={Math.round(total)}
                    aria-valuenow={Math.round(played)}
                    className="h-1.5 overflow-hidden rounded-full bg-violet-100"
                >
                    <div className="h-full rounded-full bg-violet-500 transition-[width] duration-200" style={{width: `${percent}%`}}/>
                </div>
                {failed && <p className="text-xs text-red-600" role="alert">{t('travel_pins.voice.cannot_play')}</p>}
            </div>
            {trailing}
        </li>
    );
};

export default VoiceNotePlayer;
