import {create} from 'zustand';

// 錄音的播放器只有一個,住在 React 元件樹外面(決策 24vsz-1 第 11 點「聽的時候可同時滑照片、不中斷」):
// 地圖點內容(DisplayPopup)與照片放大畫面(PhotoViewer)在同一個底部面板裡輪流渲染,播放器若放在其中一個元件裡,
// 打開放大畫面時它會被卸載、聲音就斷(票 42vsz 交辦)。什麼時候停由 PinSheet 決定:面板關掉或換到另一個點時呼叫 stop。
// 表單裡的試聽也用這一個,所以同一時間只會有一段在響。

let audio = null;

const getAudio = () => {
    if (audio) return audio;
    audio = new Audio();
    audio.preload = 'metadata';
    audio.addEventListener('timeupdate', () => useVoicePlayerStore.setState({currentTime: audio.currentTime}));
    audio.addEventListener('pause', () => useVoicePlayerStore.setState({playing: false}));
    audio.addEventListener('ended', () => useVoicePlayerStore.setState({playing: false, currentTime: 0}));
    audio.addEventListener('error', () => {
        if (!audio.getAttribute('src')) return;
        useVoicePlayerStore.setState((state) => ({playing: false, failedKey: state.key}));
    });
    return audio;
};

export const useVoicePlayerStore = create((set, get) => ({
    /** 目前載入的是哪一段(呼叫端給的鍵,例如 `pin-7-note-3`);null = 沒有 */
    key: null,
    playing: false,
    currentTime: 0,
    /** 播放失敗的那一段(這台瀏覽器解不開那種格式、網址打不開) */
    failedKey: null,

    /** 按一下播放、再按一下暫停;換一段就從頭播新的那一段。 */
    toggle: ({key, src}) => {
        const player = getAudio();
        const {key: currentKey, playing} = get();
        if (key === currentKey && playing) {
            player.pause();
            return;
        }
        if (key !== currentKey) {
            player.pause();
            player.src = src;
            set({key, currentTime: 0, failedKey: null});
        }
        set({playing: true});
        const started = player.play();
        if (started && typeof started.catch === 'function') {
            started.catch(() => {
                if (get().key === key) set({playing: false, failedKey: key});
            });
        }
    },

    stop: () => {
        if (audio) {
            audio.pause();
            audio.removeAttribute('src');
        }
        set({key: null, playing: false, currentTime: 0});
    },
}));

export const stopVoicePlayback = () => useVoicePlayerStore.getState().stop();
