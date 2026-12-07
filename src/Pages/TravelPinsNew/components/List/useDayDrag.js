import {useCallback, useEffect, useRef, useState} from 'react';

// 管理者在清單裡拖曳調整同一個造訪日期之內的先後(決策 24vsz-1 第 22 點)。
// 用 pointer 事件自己算,滑鼠與手指同一套:按住把手 → 移到哪一則就以 elementFromPoint 找到那一則的 <li>
// (帶 data-pin-id / data-day / data-section)→ 放開時,只有同一天的那一則才算數,被拖的那一則換到它在那一天的位置;
// 拖到別的日期或清單外,什麼都不送。落在別一段同一天的那一則上,呼叫的人把被拖的那一則搬進那一段,
// 清單上才看得到新的先後(段是照旅程分的)。把手也收上下方向鍵,只在同一段同一天裡一次移一格,所以看得到的先後與存的一致。
// 存檔由呼叫的人做:onReorder({visitedAt, pinIds, pinId, fromSection, toSection}),pinIds 是那一天全部的點(不分段)、照新順序。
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
        if (commit && current && target != null && target.id !== current.pinId) {
            const from = current.dayIds.indexOf(current.pinId);
            const to = current.dayIds.indexOf(target.id);
            onReorder({
                visitedAt: current.day,
                pinIds: moveItem(current.dayIds, from, to),
                pinId: current.pinId,
                fromSection: current.section,
                toSection: target.section,
            });
        }
    }, [onReorder]);

    useEffect(() => {
        if (!drag) return undefined;
        const onMove = (event) => {
            const el = document.elementFromPoint?.(event.clientX ?? 0, event.clientY ?? 0)?.closest?.('[data-pin-id]');
            const sameDay = el && el.dataset.day === drag.day;
            overRef.current = sameDay ? {id: Number(el.dataset.pinId), section: el.dataset.section} : null;
            setOverId(overRef.current?.id ?? null);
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

    const handleProps = useCallback(({pin, section, dayIds, sectionDayIds}) => ({
        onPointerDown: (event) => {
            event.preventDefault();
            start({pinId: pin.id, day: pin.visited_at, section, dayIds});
        },
        onKeyDown: (event) => {
            const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
            if (!step) return;
            event.preventDefault();
            const from = sectionDayIds.indexOf(pin.id);
            const to = from + step;
            if (to < 0 || to >= sectionDayIds.length) return;
            const moved = moveItem(sectionDayIds, from, to);
            let next = 0;
            const pinIds = dayIds.map((id) => (sectionDayIds.includes(id) ? moved[next++] : id));
            onReorder({visitedAt: pin.visited_at, pinIds, pinId: pin.id, fromSection: section, toSection: section});
        },
    }), [onReorder]);

    const dragStateOf = (pinId) => (drag?.pinId === pinId ? 'dragging' : overId === pinId ? 'over' : undefined);

    return {handleProps, dragStateOf};
};
