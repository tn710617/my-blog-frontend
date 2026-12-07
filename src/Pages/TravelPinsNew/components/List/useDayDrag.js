import {useCallback, useEffect, useRef, useState} from 'react';

// 管理者在清單裡拖曳調整同一個造訪日期之內的先後(決策 24vsz-1 第 22 點)。
// 用 pointer 事件自己算,滑鼠與手指同一套:按住把手 → 移到哪一則就以 elementFromPoint 找到那一則的 <li>
// (帶 data-pin-id / data-day / data-section)→ 放開時,只有同一天、同一段的那一則才算數,被拖的那一則換到它的位置;
// 拖到別的日期、別一段或清單外,彈回、什麼都不送(改歸屬走選取模式的「歸進」,決策 24vsz-1 第 16、22 點)。
// 把手也收上下方向鍵,一次移一格。
// 存檔由呼叫的人做:onReorder({visitedAt, pinIds}),pinIds 是那一天全部的點、只有這一段的那幾個換了位置,
// 所以同一天在別段的點相對先後不變,每一段看得到的先後都與存的一致。
const moveItem = (ids, from, to) => {
    const next = [...ids];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    return next;
};

const reorderWithinSection = ({dayIds, sectionDayIds}, from, to) => {
    const moved = moveItem(sectionDayIds, from, to);
    let next = 0;
    return dayIds.map((id) => (sectionDayIds.includes(id) ? moved[next++] : id));
};

export const useDayDrag = ({onReorder, disabled = false}) => {
    const [drag, setDrag] = useState(null); // {pinId, day, section, dayIds, sectionDayIds}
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
            const from = current.sectionDayIds.indexOf(current.pinId);
            const to = current.sectionDayIds.indexOf(target);
            onReorder({visitedAt: current.day, pinIds: reorderWithinSection(current, from, to)});
        }
    }, [onReorder]);

    useEffect(() => {
        if (!drag) return undefined;
        const onMove = (event) => {
            const el = document.elementFromPoint?.(event.clientX ?? 0, event.clientY ?? 0)?.closest?.('[data-pin-id]');
            const sameDayAndSection = el && el.dataset.day === drag.day && el.dataset.section === drag.section;
            overRef.current = sameDayAndSection ? Number(el.dataset.pinId) : null;
            setOverId(overRef.current);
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
            if (disabled) return;
            start({pinId: pin.id, day: pin.visited_at, section, dayIds, sectionDayIds});
        },
        onKeyDown: (event) => {
            const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
            if (!step) return;
            event.preventDefault();
            if (disabled) return;
            const from = sectionDayIds.indexOf(pin.id);
            const to = from + step;
            if (to < 0 || to >= sectionDayIds.length) return;
            onReorder({visitedAt: pin.visited_at, pinIds: reorderWithinSection({dayIds, sectionDayIds}, from, to)});
        },
    }), [onReorder, disabled]);

    const dragStateOf = (pinId) => (drag?.pinId === pinId ? 'dragging' : overId === pinId ? 'over' : undefined);

    return {handleProps, dragStateOf};
};
