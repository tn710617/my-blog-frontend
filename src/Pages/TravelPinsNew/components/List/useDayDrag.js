import {useCallback, useEffect, useRef, useState} from 'react';

// 管理者在清單裡拖曳調整同一個造訪日期之內的先後(決策 24vsz-1 第 22 點)。
// 用 pointer 事件自己算,滑鼠與手指同一套:按住把手 → 移到哪一則就以 elementFromPoint 找到那一則的 <li>
// (帶 data-pin-id / data-day / data-section)→ 放開時,只有同一段、同一天的那一則才算數,被拖的那一則換到它的位置;
// 拖到別的日期或清單外,什麼都不送。把手也收上下方向鍵,一次移一格(鍵盤用得到)。
// 存檔由呼叫的人做:onReorder({visitedAt, pinIds}) 拿到的是那一天(那一段裡)全部的點、照新順序。
const moveItem = (ids, from, to) => {
    const next = [...ids];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    return next;
};

export const useDayDrag = ({onReorder}) => {
    const [drag, setDrag] = useState(null); // {pinId, day, section, dayIds}
    const [overId, setOverId] = useState(null);
    const dragRef = useRef(null);
    const overRef = useRef(null);

    const start = (next) => {
        dragRef.current = next;
        overRef.current = null;
        setDrag(next);
    };

    const finish = useCallback((commit) => {
        const current = dragRef.current;
        const target = overRef.current;
        dragRef.current = null;
        overRef.current = null;
        setDrag(null);
        setOverId(null);
        if (commit && current && target != null && target !== current.pinId) {
            const from = current.dayIds.indexOf(current.pinId);
            const to = current.dayIds.indexOf(target);
            onReorder({visitedAt: current.day, pinIds: moveItem(current.dayIds, from, to)});
        }
    }, [onReorder]);

    useEffect(() => {
        if (!drag) return undefined;
        const onMove = (event) => {
            const el = document.elementFromPoint?.(event.clientX ?? 0, event.clientY ?? 0)?.closest?.('[data-pin-id]');
            const sameDay = el && el.dataset.day === drag.day && el.dataset.section === drag.section;
            const next = sameDay ? Number(el.dataset.pinId) : null;
            overRef.current = next;
            setOverId(next);
        };
        const onUp = () => finish(true);
        const onCancel = () => finish(false);
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onCancel);
        return () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onCancel);
        };
    }, [drag, finish]);

    const handleProps = useCallback(({pin, section, dayIds}) => ({
        onPointerDown: (event) => {
            event.preventDefault();
            start({pinId: pin.id, day: pin.visited_at, section, dayIds});
        },
        onKeyDown: (event) => {
            const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
            if (!step) return;
            event.preventDefault();
            const from = dayIds.indexOf(pin.id);
            const to = from + step;
            if (to < 0 || to >= dayIds.length) return;
            onReorder({visitedAt: pin.visited_at, pinIds: moveItem(dayIds, from, to)});
        },
    }), [onReorder]);

    const dragStateOf = (pinId) => (drag?.pinId === pinId ? 'dragging' : overId === pinId ? 'over' : undefined);

    return {handleProps, dragStateOf};
};
