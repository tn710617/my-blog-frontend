import React, {useEffect, useRef, useState} from 'react';
import {useIntl} from 'react-intl';

const ARROW = "absolute top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full bg-white/85 text-slate-800 shadow select-none transition-colors hover:bg-white active:bg-slate-200 disabled:opacity-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";

/**
 * 地圖點內容上的照片(決策 24vsz-1 第 8 點):多張時左右滑(CSS scroll-snap,手指滑)、電腦上另有左右箭頭,
 * 右上角「目前 / 共幾張」;點任一張交給 `onOpen(index)` 打開放大畫面。只有一張時與原本一樣,沒有箭頭與指示。
 */
const PhotoCarousel = ({photos, title, onOpen}) => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const trackRef = useRef(null);
    const [index, setIndex] = useState(0);
    const count = photos.length;

    useEffect(() => {
        if (index > count - 1) setIndex(Math.max(0, count - 1));
    }, [count, index]);

    const goTo = (next) => {
        const target = Math.max(0, Math.min(count - 1, next));
        setIndex(target);
        const track = trackRef.current;
        if (track?.clientWidth) track.scrollTo?.({left: target * track.clientWidth, behavior: 'smooth'});
    };

    // 手指滑動時照捲到哪一格更新「第幾張」
    const onScroll = () => {
        const track = trackRef.current;
        if (!track?.clientWidth) return;
        const current = Math.round(track.scrollLeft / track.clientWidth);
        if (current !== index) setIndex(current);
    };

    const onKeyDown = (event) => {
        if (count < 2) return;
        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            goTo(index - 1);
        } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            goTo(index + 1);
        }
    };

    return (
        <div className="relative" onKeyDown={onKeyDown}>
            <div
                ref={trackRef}
                onScroll={onScroll}
                data-testid="photo-carousel"
                className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-xl no-scrollbar"
            >
                {photos.map((photo, i) => (
                    <button
                        key={photo.id ?? photo.url}
                        type="button"
                        onClick={() => onOpen(i)}
                        aria-label={t('travel_pins.popup.view_photo_n', {n: i + 1, count})}
                        aria-hidden={count > 1 && i !== index ? 'true' : undefined}
                        tabIndex={count > 1 && i !== index ? -1 : 0}
                        className="relative block w-full shrink-0 snap-center cursor-zoom-in overflow-hidden border-none bg-slate-100 p-0 active:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500"
                    >
                        <img src={photo.url} alt={count > 1 ? `${title} ${i + 1}/${count}` : title}
                             className="h-48 w-full object-cover transition-transform duration-300 hover:scale-105 lg:h-64"
                             loading="lazy" draggable={false}/>
                    </button>
                ))}
            </div>
            {count > 1 && (
                <>
                    <span data-testid="photo-position" aria-live="polite"
                          className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
                        {t('travel_pins.popup.photo_position', {current: index + 1, count})}
                    </span>
                    <button type="button" onClick={() => goTo(index - 1)} disabled={index === 0}
                            aria-label={t('travel_pins.photo.previous')} className={`${ARROW} left-2 hidden lg:flex`}>
                        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                    </button>
                    <button type="button" onClick={() => goTo(index + 1)} disabled={index === count - 1}
                            aria-label={t('travel_pins.photo.next')} className={`${ARROW} right-2 hidden lg:flex`}>
                        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>
                    </button>
                    <div className="mt-2 flex justify-center gap-1.5" aria-hidden="true">
                        {photos.map((photo, i) => (
                            <span key={photo.id ?? photo.url} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-4 bg-slate-700' : 'w-1.5 bg-slate-300'}`}/>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

export default PhotoCarousel;
