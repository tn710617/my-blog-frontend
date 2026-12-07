// 地圖點錄音的上限與共用小工具(決策 24vsz-1 第 11 點)。數字與後端 TravelPin 的同名常數是同一組:
// MAX_VOICE_NOTES、VOICE_NOTE_MAX_SECONDS、VOICE_NOTE_DURATION_TOLERANCE_SECONDS、VOICE_NOTE_MAX_KILOBYTES。

export const MAX_VOICE_NOTES = 5;
export const VOICE_NOTE_MAX_SECONDS = 180;
export const VOICE_NOTE_DURATION_TOLERANCE_SECONDS = 1;
export const VOICE_NOTE_MAX_BYTES = 10240 * 1024;

// 錄之前先問瀏覽器支援哪種,照這個順序挑第一個:MP4 / AAC 在 Safari 與 Chrome 都播得出來,所以排最前;
// 錄不了它的瀏覽器才退到 WebM / Opus(Safari 播 WebM 有失敗的回報)。
export const RECORDING_MIME_TYPES = [
    'audio/mp4;codecs=mp4a.40.2',
    'audio/mp4',
    'audio/webm;codecs=opus',
    'audio/webm',
];

/** 這台瀏覽器能錄的第一種格式;一種都問不到(或沒有 isTypeSupported)回 '',交給瀏覽器用它的預設。 */
export const pickRecordingMimeType = (Recorder = globalThis.MediaRecorder) => {
    if (typeof Recorder?.isTypeSupported !== 'function') return '';
    return RECORDING_MIME_TYPES.find((type) => {
        try {
            return Recorder.isTypeSupported(type);
        } catch {
            return false;
        }
    }) || '';
};

/** 錄好的檔名副檔名;後端照內容判格式,檔名只是給人看。 */
export const extensionForMimeType = (mimeType = '') => {
    if (mimeType.includes('mp4') || mimeType.includes('aac')) return 'm4a';
    if (mimeType.includes('webm')) return 'webm';
    if (mimeType.includes('ogg')) return 'ogg';
    return 'audio';
};

/** 秒數 → m:ss。 */
export const formatClock = (seconds) => {
    const whole = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

export const isLongerThanLimit = (seconds) => seconds > VOICE_NOTE_MAX_SECONDS + VOICE_NOTE_DURATION_TOLERANCE_SECONDS;
