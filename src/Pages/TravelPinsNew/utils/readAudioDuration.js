// 讀一個音檔有多長(秒),在這台裝置上用 <audio> 解標頭,不上傳。
// Chrome 錄的 WebM 標頭沒有長度,<audio> 先回 Infinity;那時把播放位置設到很後面,瀏覽器掃完整個檔才給得出真正的長度。
// 解不開(不是音檔、這台瀏覽器不支援那種格式)或逾時就丟 AudioUnreadableError。

export class AudioUnreadableError extends Error {
    constructor() {
        super('audio unreadable');
        this.name = 'AudioUnreadableError';
    }
}

export const readAudioDuration = (file, {timeoutMs = 10000} = {}) => new Promise((resolve, reject) => {
    const audio = document.createElement('audio');
    const url = URL.createObjectURL(file);
    let settled = false;
    const finish = (error, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        audio.removeAttribute('src');
        URL.revokeObjectURL(url);
        if (error) reject(error);
        else resolve(value);
    };
    const timer = setTimeout(() => finish(new AudioUnreadableError()), timeoutMs);
    const report = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) finish(null, audio.duration);
    };

    audio.preload = 'metadata';
    audio.addEventListener('loadedmetadata', () => {
        if (audio.duration === Infinity) {
            audio.addEventListener('durationchange', report);
            audio.currentTime = 1e7;
            return;
        }
        if (Number.isFinite(audio.duration) && audio.duration > 0) report();
        else finish(new AudioUnreadableError());
    });
    audio.addEventListener('error', () => finish(new AudioUnreadableError()));
    audio.src = url;
});
