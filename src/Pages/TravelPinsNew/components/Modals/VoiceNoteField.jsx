import React, {useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import useVoiceRecorder from '../../hooks/useVoiceRecorder';
import {readAudioDuration} from '../../utils/readAudioDuration';
import {formatClock, isLongerThanLimit, MAX_VOICE_NOTES, VOICE_NOTE_MAX_BYTES, VOICE_NOTE_MAX_SECONDS} from '../../utils/voiceNotes';
import VoiceNotePlayer from '../VoiceNotePlayer';

// 至少 44px、按下有變化、長按不選字、Tab 焦點看得見(手機 App 體驗標準)。
const FIELD_BUTTON = "min-h-11 px-4 rounded-lg border text-sm font-medium transition-colors select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:opacity-50";

let nextKey = 0;
const newKey = () => `voice-new-${nextKey += 1}`;

/** 地圖點原有的錄音 → 錄音欄的一項。 */
export const voiceNoteItemsFromPin = (pin) => (pin?.voice_notes || []).map((note) => ({key: `voice-${note.id}`, id: note.id, url: note.url, duration: note.duration}));

const ERROR_MESSAGE = {
    unsupported: 'travel_pins.voice.unsupported',
    denied: 'travel_pins.voice.mic_denied',
    no_device: 'travel_pins.voice.no_mic',
    failed: 'travel_pins.voice.record_failed',
};

/**
 * 地圖點的錄音欄(決策 24vsz-1 第 3、11 點),在表單第一屏:按一下開始錄、畫面顯示正在錄與已錄秒數、再按一下停止,
 * 錄到三分鐘自動停並說明;也可以上傳現成的音檔(例如 iPhone 語音備忘錄),超過三分鐘或 10 MB 的在這裡就擋下。
 * 每一段可以試聽、可以移除;滿 MAX_VOICE_NOTES 段時錄音與上傳都不能按。麥克風被拒絕或裝置不能錄時講明原因,上傳那條路照樣能用。
 * `value` 是照順序的陣列,每項 `{key, id?, url?, file?, duration}`:`id` 是原有的那段、`file` 是這次錄的或選的檔(按儲存才送)。
 */
const VoiceNoteField = ({value, onChange, onBusyChange}) => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const inputRef = useRef(null);
    const [reading, setReading] = useState(false);
    const [uploadError, setUploadError] = useState(null);
    const previews = useRef(new Map());

    const count = value.length;
    const full = count >= MAX_VOICE_NOTES;

    const previewOf = (item) => {
        if (item.url) return item.url;
        if (!previews.current.has(item.key)) previews.current.set(item.key, URL.createObjectURL(item.file));
        return previews.current.get(item.key);
    };

    useEffect(() => () => {
        previews.current.forEach((url) => URL.revokeObjectURL(url));
        previews.current.clear();
    }, []);

    const add = (file, duration) => {
        onChange((items) => (items.length >= MAX_VOICE_NOTES ? items : [...items, {key: newKey(), file, duration}]));
    };

    const recorder = useVoiceRecorder({onRecorded: ({file, duration}) => add(file, duration)});
    const recording = recorder.status === 'recording';
    const waitingForMic = recorder.status === 'starting';

    useEffect(() => onBusyChange?.(recording || waitingForMic || reading), [recording, waitingForMic, reading, onBusyChange]);

    const onRecordClick = () => {
        setUploadError(null);
        if (recording) recorder.stop();
        else recorder.start();
    };

    const onPick = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file || full) return;
        setUploadError(null);
        if (file.size > VOICE_NOTE_MAX_BYTES) {
            setUploadError(t('travel_pins.voice.file_too_large', {mb: Math.round(VOICE_NOTE_MAX_BYTES / 1024 / 1024)}));
            return;
        }
        setReading(true);
        try {
            const duration = await readAudioDuration(file);
            if (isLongerThanLimit(duration)) {
                setUploadError(t('travel_pins.voice.file_too_long', {minutes: VOICE_NOTE_MAX_SECONDS / 60, length: formatClock(Math.ceil(duration))}));
                return;
            }
            add(file, duration);
        } catch {
            setUploadError(t('travel_pins.voice.file_unreadable'));
        } finally {
            setReading(false);
        }
    };

    const onRemove = (index) => {
        const removed = value[index];
        const url = removed && previews.current.get(removed.key);
        if (url) {
            URL.revokeObjectURL(url);
            previews.current.delete(removed.key);
        }
        onChange((items) => items.filter((_, i) => i !== index));
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-gradient-to-br from-violet-400 to-purple-500 rounded-lg flex items-center justify-center text-white text-sm" aria-hidden="true">🎙️</div>
                <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.voice.label')}</h4>
                <span className="ml-auto text-xs text-slate-500" data-testid="voice-count">{t('travel_pins.photo.count', {count, max: MAX_VOICE_NOTES})}</span>
            </div>
            <div className="bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-200/50 rounded-xl p-4 space-y-3">
                {count > 0 && (
                    <ul className="space-y-2" aria-label={t('travel_pins.voice.label')}>
                        {value.map((item, index) => (
                            <VoiceNotePlayer
                                key={item.key}
                                noteKey={`form-${item.key}`}
                                src={previewOf(item)}
                                duration={item.duration}
                                index={index}
                                trailing={(
                                    <button
                                        type="button"
                                        onClick={() => onRemove(index)}
                                        aria-label={t('travel_pins.voice.remove_n', {n: index + 1})}
                                        className={`${FIELD_BUTTON} shrink-0 px-3 border-red-200 bg-white text-red-600 hover:bg-red-50 active:bg-red-100`}
                                    >
                                        {t('travel_pins.photo.remove')}
                                    </button>
                                )}
                            />
                        ))}
                    </ul>
                )}

                {recording ? (
                    <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-white px-3 py-2" role="status" data-testid="voice-recording">
                        <span className="relative flex h-3 w-3 shrink-0" aria-hidden="true">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75 motion-reduce:animate-none"/>
                            <span className="relative inline-flex h-3 w-3 rounded-full bg-red-600"/>
                        </span>
                        <span className="text-sm font-semibold text-red-700">{t('travel_pins.voice.recording')}</span>
                        <span className="ml-auto tabular-nums text-sm text-slate-600" data-testid="voice-elapsed">
                            {formatClock(recorder.elapsed)} / {formatClock(VOICE_NOTE_MAX_SECONDS)}
                        </span>
                    </div>
                ) : null}
                {waitingForMic && <p className="text-sm text-slate-600" role="status">{t('travel_pins.voice.waiting_mic')}</p>}

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                        type="button"
                        onClick={onRecordClick}
                        disabled={!recording && (full || reading || waitingForMic)}
                        aria-pressed={recording}
                        data-testid="voice-record-button"
                        className={recording
                            ? `${FIELD_BUTTON} border-red-600 bg-red-600 text-white hover:bg-red-700 active:bg-red-800`
                            : `${FIELD_BUTTON} border-violet-300 bg-white text-violet-700 hover:bg-violet-50 active:bg-violet-100 disabled:hover:bg-white`}
                    >
                        <span aria-hidden="true" className="mr-1.5">{recording ? '⏹' : '🎙️'}</span>
                        {t(recording ? 'travel_pins.voice.stop' : 'travel_pins.voice.record')}
                    </button>
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        disabled={full || recording || waitingForMic || reading}
                        data-testid="voice-upload-button"
                        className={`${FIELD_BUTTON} border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100 disabled:hover:bg-white`}
                    >
                        {t('travel_pins.voice.upload')}
                    </button>
                </div>
                <input
                    ref={inputRef}
                    type="file"
                    accept="audio/*,.m4a,.mp3,.wav,.webm,.ogg"
                    className="sr-only"
                    tabIndex={-1}
                    aria-hidden="true"
                    data-testid="voice-file-input"
                    onChange={onPick}
                />
                <p className="text-xs text-slate-500">{t('travel_pins.voice.hint', {max: MAX_VOICE_NOTES, minutes: VOICE_NOTE_MAX_SECONDS / 60})}</p>

                {full && <p className="text-sm text-slate-600" data-testid="voice-limit-note">{t('travel_pins.voice.limit_reached', {max: MAX_VOICE_NOTES})}</p>}
                {reading && <p className="text-sm text-slate-500" role="status">{t('travel_pins.voice.reading')}</p>}
                {recorder.stopReason === 'limit' && (
                    <p className="text-sm text-amber-800" role="status" data-testid="voice-auto-stopped">{t('travel_pins.voice.auto_stopped', {minutes: VOICE_NOTE_MAX_SECONDS / 60})}</p>
                )}
                {recorder.stopReason === 'interrupted' && (
                    <p className="text-sm text-amber-800" role="status">{t('travel_pins.voice.interrupted')}</p>
                )}
                {recorder.error && (
                    <p className="text-sm text-red-600" role="alert" data-testid="voice-recorder-error">{t(ERROR_MESSAGE[recorder.error])}</p>
                )}
                {uploadError && <p className="text-sm text-red-600" role="alert">{uploadError}</p>}
            </div>
        </div>
    );
};

export default VoiceNoteField;
