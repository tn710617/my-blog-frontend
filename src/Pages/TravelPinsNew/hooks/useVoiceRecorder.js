import {useCallback, useEffect, useRef, useState} from 'react';
import {extensionForMimeType, pickRecordingMimeType, VOICE_NOTE_MAX_SECONDS} from '../utils/voiceNotes';

// 在頁面裡直接錄一段(決策 24vsz-1 第 11 點):按一下開始、再按一下停止,錄到 maxSeconds 自動停。
// 錄之前先問瀏覽器能錄哪種格式(utils/voiceNotes.js 的 pickRecordingMimeType),互播才有機會。
// 中途被打斷(頁面切到背景:iPhone 切 App、鎖螢幕;麥克風被系統收走)時主動停下,已錄到的那一段照樣交出去,
// 並把 stopReason 設成 'interrupted' 讓畫面講一聲 —— 切到背景後瀏覽器還錄不錄是各家自己的事,停在這裡至少留得住前面那一段。
// 元件卸下時(按取消、關面板)錄到一半的那一段丟掉,麥克風一定放掉;還在等瀏覽器問麥克風權限時卸下,權限之後才給也照樣放掉、不在背後開始錄。
// status:'starting' 是在等麥克風(瀏覽器正在問權限),這時還沒有在錄。
//
// error:'unsupported'(沒有 getUserMedia 或 MediaRecorder)、'denied'(權限被拒)、'no_device'(沒有麥克風)、'failed'(其他)。
// stopReason:'limit'(錄滿)、'interrupted'(被打斷);自己按停止是 null。
const BITS_PER_SECOND = 64000;

export default function useVoiceRecorder({onRecorded, maxSeconds = VOICE_NOTE_MAX_SECONDS}) {
    const [status, setStatus] = useState('idle'); // idle | starting | recording
    const [elapsed, setElapsed] = useState(0);
    const [error, setError] = useState(null);
    const [stopReason, setStopReason] = useState(null);
    const session = useRef(null);
    const starting = useRef(false);
    const unmounted = useRef(false);
    const onRecordedRef = useRef(onRecorded);
    onRecordedRef.current = onRecorded;

    const release = (current) => {
        clearInterval(current.timer);
        document.removeEventListener('visibilitychange', current.onVisibility);
        current.stream.getTracks().forEach((track) => track.stop());
    };

    const stop = useCallback((reason = null) => {
        const current = session.current;
        if (!current || current.stopping) return;
        current.stopping = true;
        current.reason = reason;
        current.duration = Math.min((Date.now() - current.startedAt) / 1000, maxSeconds);
        clearInterval(current.timer);
        if (current.recorder.state !== 'inactive') current.recorder.stop();
        else current.finish();
    }, [maxSeconds]);

    const start = useCallback(async () => {
        if (session.current || starting.current) return;
        setError(null);
        setStopReason(null);
        if (!navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === 'undefined') {
            setError('unsupported');
            return;
        }
        setStatus('starting');
        starting.current = true;
        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({audio: true});
        } catch (err) {
            starting.current = false;
            if (unmounted.current) return;
            const name = err?.name;
            setError(name === 'NotAllowedError' || name === 'SecurityError' ? 'denied'
                : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'no_device' : 'failed');
            setStatus('idle');
            return;
        }
        starting.current = false;
        if (unmounted.current) {
            stream.getTracks().forEach((track) => track.stop());
            return;
        }

        const mimeType = pickRecordingMimeType(window.MediaRecorder);
        let recorder;
        try {
            recorder = new window.MediaRecorder(stream, {...(mimeType ? {mimeType} : {}), audioBitsPerSecond: BITS_PER_SECOND});
        } catch {
            try {
                recorder = new window.MediaRecorder(stream);
            } catch {
                stream.getTracks().forEach((track) => track.stop());
                setError('failed');
                setStatus('idle');
                return;
            }
        }

        const chunks = [];
        const current = {recorder, stream, chunks, startedAt: Date.now(), stopping: false, discard: false, reason: null, duration: 0};
        current.finish = () => {
            if (current.finished) return;
            current.finished = true;
            release(current);
            session.current = null;
            if (current.discard) return;
            setStatus('idle');
            setElapsed(0);
            setStopReason(current.reason);
            const type = recorder.mimeType || mimeType || chunks[0]?.type || 'audio/mp4';
            // 檔案的型別只留主型別(audio/mp4),codecs 參數不帶進上傳的 Content-Type
            const fileType = type.split(';')[0].trim();
            const blob = new Blob(chunks, {type: fileType});
            if (blob.size === 0 || current.duration <= 0) return;
            const file = new File([blob], `voice-note.${extensionForMimeType(fileType)}`, {type: fileType});
            onRecordedRef.current?.({file, duration: current.duration, mimeType: type});
        };
        recorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) chunks.push(event.data);
        };
        recorder.onstop = () => current.finish();
        recorder.onerror = () => stop('interrupted');
        current.onVisibility = () => {
            if (document.visibilityState === 'hidden') stop('interrupted');
        };
        document.addEventListener('visibilitychange', current.onVisibility);
        stream.getTracks().forEach((track) => track.addEventListener?.('ended', () => stop('interrupted')));
        current.timer = setInterval(() => {
            const seconds = (Date.now() - current.startedAt) / 1000;
            setElapsed(Math.min(seconds, maxSeconds));
            if (seconds >= maxSeconds) stop('limit');
        }, 250);

        session.current = current;
        // 每秒交一塊資料:中途被打斷時,已錄到的部分已經在手上
        recorder.start(1000);
        setElapsed(0);
        setStatus('recording');
    }, [maxSeconds, stop]);

    // 開發模式的 StrictMode 會先清一次再掛:掛上時把旗子放回來,不然「等麥克風」之後永遠當成已卸下
    useEffect(() => {
        unmounted.current = false;
        return () => {
            unmounted.current = true;
            const current = session.current;
            if (!current) return;
            current.discard = true;
            if (current.recorder.state !== 'inactive') {
                try { current.recorder.stop(); } catch { /* 已經停了 */ }
            }
            release(current);
            session.current = null;
        };
    }, []);

    return {status, elapsed, error, stopReason, start, stop: () => stop(null)};
}
