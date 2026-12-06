import React, {useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';
import {useModalStore} from '../stores/modalStore';

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const DOUBLE_TAP_MS = 300;
const TAP_SLOP = 10;
// 沒放大時往下拖超過這個距離(px)放手就關,與 BottomSheet 的把手同一個數
const SWIPE_CLOSE_DISTANCE = 80;
// 沒放大時左右拖超過這個距離(px)放手就換上一張 / 下一張
const SWIPE_CHANGE_DISTANCE = 60;

const NAV_BUTTON = "absolute top-1/2 z-10 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-black/50 text-white select-none transition-colors hover:bg-black/70 active:bg-black/80 disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a, b) => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});

/**
 * 照片放大畫面的內容(決策 23vsz-1 第 14 點),放在 PinSheet 的全螢幕面板裡:載入中提示、打不開時的說明、
 * 兩指縮放 / 點兩下放大 / 放大後拖著看,沒放大時往下滑關閉,點照片外的黑色區域關閉。
 * 一個點有多張時(決策 24vsz-1 第 8 點)在這幾張之間換:左右兩顆鈕、鍵盤左右鍵,以及沒放大時左右滑;
 * 放大時拖動是看照片的別處、不換張,換張後回到原大小。滑動先看第一段往哪個方向動:橫的算換張、往下的算關閉。
 * 手勢全部自己用 pointer 事件算(容器 touch-action: none,瀏覽器不替這一塊做捲動與縮放)。
 */
const PhotoViewer = () => {
    const intl = useIntl();
    const t = (id) => intl.formatMessage({id});
    const modalData = useModalStore((s) => s.modalData);
    const stepBack = useModalStore((s) => s.stepBack);
    const photos = modalData?.photos ?? (modalData?.url ? [{url: modalData.url}] : []);
    const count = photos.length;
    const [index, setIndex] = useState(() => Math.min(Math.max(0, modalData?.index ?? 0), Math.max(0, count - 1)));
    const url = photos[index]?.url;

    const [status, setStatus] = useState('loading');
    const [view, setView] = useState({scale: 1, x: 0, y: 0});
    const [dragY, setDragY] = useState(0);
    const [dragX, setDragX] = useState(0);
    const pressedControlRef = useRef(false);
    const containerRef = useRef(null);
    const imageRef = useRef(null);
    const pointersRef = useRef(new Map());
    const gestureRef = useRef(null);
    const lastTapRef = useRef(null);
    const suppressClickRef = useRef(false);
    const pressedImageRef = useRef(false);
    const lastPointerTypeRef = useRef('mouse');
    const viewRef = useRef(view);
    viewRef.current = view;

    useEffect(() => {
        setStatus('loading');
        setView({scale: 1, x: 0, y: 0});
    }, [url]);

    useEffect(() => {
        // 圖已在快取裡時 load 事件可能早於 React 掛上處理函式
        const image = imageRef.current;
        if (image?.complete && image.naturalWidth > 0) setStatus('loaded');
    }, [url]);

    const goTo = (next) => {
        if (next < 0 || next >= count) return;
        setIndex(next);
    };

    // 電腦上左右鍵換張(Esc 由 BottomSheet 管)
    useEffect(() => {
        if (count < 2) return undefined;
        const onKey = (event) => {
            if (event.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
            if (event.key === 'ArrowRight') setIndex((i) => Math.min(count - 1, i + 1));
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [count]);

    const centerOffset = (point) => {
        const rect = containerRef.current.getBoundingClientRect();
        return {x: point.x - (rect.left + rect.width / 2), y: point.y - (rect.top + rect.height / 2)};
    };

    // 放大後拖動不讓照片整個跑出畫面
    const bounded = ({scale, x, y}) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect || scale <= 1) return {scale: Math.max(1, scale), x: 0, y: 0};
        const limitX = (rect.width * (scale - 1)) / 2;
        const limitY = (rect.height * (scale - 1)) / 2;
        return {scale, x: clamp(x, -limitX, limitX), y: clamp(y, -limitY, limitY)};
    };

    // 以畫面上的某一點為中心縮放:那一點底下的照片位置不動
    const zoomAround = (point, nextScale, from = viewRef.current) => {
        const scale = clamp(nextScale, 1, MAX_SCALE);
        const p = centerOffset(point);
        const ratio = scale / from.scale;
        return bounded({scale, x: p.x - (p.x - from.x) * ratio, y: p.y - (p.y - from.y) * ratio});
    };

    const toggleZoom = (point) => {
        setView(viewRef.current.scale > 1 ? {scale: 1, x: 0, y: 0} : zoomAround(point, DOUBLE_TAP_SCALE));
    };

    const onPointerDown = (event) => {
        // 上一張 / 下一張鈕自己處理點擊,不當成拖動,也不當成點黑色區域
        pressedControlRef.current = !!event.target.closest?.('[data-viewer-control]');
        if (pressedControlRef.current) return;
        // 抓住指標之後 click 會改發在容器上,看不出點的是不是照片,所以在按下時記
        pressedImageRef.current = event.target === imageRef.current;
        lastPointerTypeRef.current = event.pointerType || 'mouse';
        if (status !== 'loaded') return;
        containerRef.current?.setPointerCapture?.(event.pointerId);
        const point = {x: event.clientX, y: event.clientY};
        pointersRef.current.set(event.pointerId, point);
        const points = [...pointersRef.current.values()];
        if (points.length === 2) {
            gestureRef.current = {kind: 'pinch', startDistance: distance(points[0], points[1]), startMid: midpoint(points[0], points[1]), from: viewRef.current};
        } else if (points.length === 1) {
            gestureRef.current = {kind: 'drag', start: point, from: viewRef.current, startedAt: Date.now(), moved: false};
        }
    };

    const onPointerMove = (event) => {
        if (!pointersRef.current.has(event.pointerId)) return;
        const point = {x: event.clientX, y: event.clientY};
        pointersRef.current.set(event.pointerId, point);
        const gesture = gestureRef.current;
        if (!gesture) return;
        if (gesture.kind === 'pinch') {
            const points = [...pointersRef.current.values()];
            if (points.length < 2 || gesture.startDistance === 0) return;
            const mid = midpoint(points[0], points[1]);
            const next = zoomAround(gesture.startMid, gesture.from.scale * distance(points[0], points[1]) / gesture.startDistance, gesture.from);
            setView(bounded({...next, x: next.x + mid.x - gesture.startMid.x, y: next.y + mid.y - gesture.startMid.y}));
            return;
        }
        const dx = point.x - gesture.start.x;
        const dy = point.y - gesture.start.y;
        if (Math.hypot(dx, dy) > TAP_SLOP) {
            gesture.moved = true;
            // 沒放大時,第一段動作的方向決定這一下是換張(橫)還是關閉(往下),之後不再改
            if (!gesture.axis) gesture.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        }
        if (gesture.from.scale > 1) {
            setView(bounded({scale: gesture.from.scale, x: gesture.from.x + dx, y: gesture.from.y + dy}));
        } else if (gesture.axis === 'x') {
            if (count > 1) setDragX(dx);
        } else if (gesture.axis === 'y' && event.pointerType !== 'mouse') {
            setDragY(Math.max(0, dy));
        }
    };

    const onPointerUp = (event) => {
        if (!pointersRef.current.delete(event.pointerId)) return;
        const gesture = gestureRef.current;
        if (pointersRef.current.size > 0) {
            // 兩指放掉一指:剩下那一指接著拖
            const [rest] = pointersRef.current.values();
            suppressClickRef.current = true;
            gestureRef.current = {kind: 'drag', start: rest, from: viewRef.current, startedAt: Date.now(), moved: true};
            return;
        }
        gestureRef.current = null;
        // 拖過、捏過的那一下放手後瀏覽器仍會補一個 click,不能被當成「點黑色區域」關掉
        suppressClickRef.current = gesture?.kind !== 'drag' || gesture.moved;
        if (gesture?.kind !== 'drag') return;
        if (gesture.axis === 'x' && gesture.from.scale <= 1) {
            setDragX(0);
            if (dragX <= -SWIPE_CHANGE_DISTANCE) goTo(index + 1);
            else if (dragX >= SWIPE_CHANGE_DISTANCE) goTo(index - 1);
            return;
        }
        if (dragY > SWIPE_CLOSE_DISTANCE) {
            setDragY(0);
            stepBack();
            return;
        }
        setDragY(0);
        const isTap = !gesture.moved && Date.now() - gesture.startedAt < DOUBLE_TAP_MS;
        if (!isTap || event.pointerType === 'mouse') return;
        const point = {x: event.clientX, y: event.clientY};
        const last = lastTapRef.current;
        if (last && Date.now() - last.at < DOUBLE_TAP_MS && distance(last.point, point) < TAP_SLOP * 3) {
            lastTapRef.current = null;
            toggleZoom(point);
        } else {
            lastTapRef.current = {at: Date.now(), point};
        }
    };

    const onWheel = (event) => {
        if (status !== 'loaded') return;
        setView(zoomAround({x: event.clientX, y: event.clientY}, viewRef.current.scale * Math.exp(-event.deltaY / 300)));
    };

    // 點照片外的黑色區域關閉(電腦上用滑鼠點;手機上碰到黑色區域也一樣)
    const onBackgroundClick = (event) => {
        const suppressed = suppressClickRef.current;
        const onImage = pressedImageRef.current || event.target === imageRef.current;
        const onControl = pressedControlRef.current || !!event.target.closest?.('[data-viewer-control]');
        suppressClickRef.current = false;
        pressedImageRef.current = false;
        pressedControlRef.current = false;
        if (suppressed || onImage || onControl) return;
        stepBack();
    };

    // 觸控與觸控筆的點兩下已在 onPointerUp 切換過;瀏覽器之後補發的 dblclick 再切一次就會縮回去,所以只有滑鼠走這裡
    const onDoubleClick = (event) => {
        if (status !== 'loaded' || lastPointerTypeRef.current !== 'mouse') return;
        toggleZoom({x: event.clientX, y: event.clientY});
    };

    if (!url) return null;

    return (
        <div
            ref={containerRef}
            data-testid="photo-viewer"
            className="absolute inset-0 flex items-center justify-center overflow-hidden select-none"
            style={{touchAction: 'none'}}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={onWheel}
            onClick={onBackgroundClick}
            onDoubleClick={onDoubleClick}
        >
            {status === 'loading' && (
                <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/80 pointer-events-none">
                    <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-hidden="true"/>
                    <span className="text-sm">{t('travel_pins.photo.loading')}</span>
                </div>
            )}
            {status === 'error' ? (
                <div role="alert" className="flex flex-col items-center gap-2 px-6 text-center text-white/80 pointer-events-none">
                    <span className="text-3xl" aria-hidden="true">📷</span>
                    <span className="text-base">{t('travel_pins.photo.cannot_display')}</span>
                </div>
            ) : (
                <img
                    ref={imageRef}
                    src={url}
                    alt={modalData?.title || ''}
                    draggable={false}
                    onLoad={() => setStatus('loaded')}
                    onError={() => setStatus('error')}
                    className={`max-h-full max-w-full object-contain ${status === 'loaded' ? '' : 'invisible'}`}
                    style={{
                        transform: `translate(${view.x + dragX}px, ${view.y + dragY}px) scale(${view.scale})`,
                        transition: gestureRef.current ? 'none' : 'transform 150ms ease-out',
                        opacity: dragY ? Math.max(0.4, 1 - dragY / 400) : 1,
                        cursor: view.scale > 1 ? 'grab' : 'zoom-in',
                    }}
                />
            )}
            {count > 1 && (
                <>
                    <span data-testid="photo-viewer-position" aria-live="polite"
                          className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-sm font-medium text-white">
                        {intl.formatMessage({id: 'travel_pins.popup.photo_position'}, {current: index + 1, count})}
                    </span>
                    <button type="button" data-viewer-control onClick={(event) => { event.stopPropagation(); goTo(index - 1); }}
                            disabled={index === 0} aria-label={t('travel_pins.photo.previous')} className={`${NAV_BUTTON} left-3`}>
                        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                    </button>
                    <button type="button" data-viewer-control onClick={(event) => { event.stopPropagation(); goTo(index + 1); }}
                            disabled={index === count - 1} aria-label={t('travel_pins.photo.next')} className={`${NAV_BUTTON} right-3`}>
                        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>
                    </button>
                </>
            )}
        </div>
    );
};

export default PhotoViewer;
