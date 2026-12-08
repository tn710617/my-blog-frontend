// 地圖點與旅程的 YouTube 影片連結與文章連結(決策 24vsz-1 第 13、14 點)。
// 認得的網址樣子與後端 App\Rules\V1\YouTubeVideoUrl 同一份:表單上當場擋,送出後後端再擋一次。
// 兩邊各自由測試守(前端 __tests__/TravelPinLinks.test.js、後端 TravelLinksTest)。

// 與後端 TravelPin::MAX_VIDEOS / MAX_POSTS 同一個數
export const MAX_VIDEOS = 5;
export const MAX_POSTS = 5;

const ID = /^[A-Za-z0-9_-]{11}$/;
const PATH = /^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})(?:[/?]|$)/;
const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'];

// 從網址取出 11 碼的影片編號;不是 YouTube 影片網址回 null
export const youtubeVideoId = (raw) => {
    let url;
    try {
        url = new URL(String(raw).trim());
    } catch {
        return null;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    const host = url.hostname.toLowerCase();
    if (host === 'youtu.be') {
        const id = url.pathname.replace(/^\//, '').split('/')[0];
        return ID.test(id) ? id : null;
    }
    if (!YOUTUBE_HOSTS.includes(host)) return null;
    if (url.pathname === '/watch') {
        const id = url.searchParams.get('v');
        return id && ID.test(id) ? id : null;
    }
    const match = url.pathname.match(PATH);
    return match ? match[1] : null;
};

export const youtubeThumbnailUrl = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const youtubeWatchUrl = (id) => `https://www.youtube.com/watch?v=${id}`;
// 不留 cookie 的那個網域;前端主機 CSP 的 frame-src 放行它(deployment/nginx/blog.learn-or-die.com.conf)
export const youtubeEmbedUrl = (id) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;

export const postUrl = (id) => `/single-post?post_id=${id}`;
