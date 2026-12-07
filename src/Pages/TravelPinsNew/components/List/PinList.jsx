import React, {useEffect, useMemo, useRef} from 'react';
import {useIntl} from 'react-intl';
import useIsDesktop from '../../../../hooks/useIsDesktop';
import {useAuthStore} from '../../../../stores';
import {useTravelPins} from '../../hooks/useTravelPinsApi';
import {useTravelTrips} from '../../../../APIs/travel-trips';
import {useBatchUpdateTravelPins, useSaveDayOrder} from '../../../../APIs/travel-pins';
import {useListStore} from '../../stores/listStore';
import {useModalStore} from '../../stores/modalStore';
import {useFocusPin} from '../../hooks/useFocusPin';
import {buildPinSections} from '../../utils/pinSections';
import {sortPins} from '../../utils/pinOrder';
import {useTripDates} from '../Modals/TripField';
import TripPanel from '../TripPanel';
import PinListItem from './PinListItem';
import SelectionBar from './SelectionBar';
import {useDayDrag} from './useDayDrag';
import {FOCUS, QUIET} from './listClass';

// 段標題黏在清單上方(sticky)的高度,捲到一則時讓它露在標題底下
const STICKY_HEADER_PX = 56;

// 只捲清單自己這一格:scrollIntoView 會連整頁一起捲,把清單的頁首推出畫面。
// 'start' 讓那一段頂到清單最上面;'nearest' 只在那一則不在可見範圍時捲最少的距離。
const scrollWithinList = (container, el, align) => {
    if (!container || !el) return;
    const box = container.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    let delta = 0;
    if (align === 'start') delta = rect.top - box.top;
    else if (rect.top < box.top + STICKY_HEADER_PX) delta = rect.top - box.top - STICKY_HEADER_PX;
    else if (rect.bottom > box.bottom) delta = rect.bottom - box.bottom;
    if (delta !== 0) container.scrollBy?.({top: delta, behavior: 'smooth'});
};

// 旅遊地圖的清單(決策 24vsz-1 第 21、22 點):手機寬是「清單」那一頁、電腦寬是左欄。
// 分段與段內順序在 utils/pinSections.js、utils/pinOrder.js;點一則 → useFocusPin;點旅程段標題 → 顯示 / 拿掉那一趟的路線;
// 電腦寬點了地圖上的足跡(面板打開那個點)→ 這裡捲到那一則並標示。登入後有「選取」模式與同一天之內的拖曳排序。
const PinList = () => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const isDesktop = useIsDesktop();
    const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
    const {data: pins = [], isLoading} = useTravelPins();
    const {data: trips = []} = useTravelTrips();
    const tripDates = useTripDates();
    const focusPin = useFocusPin();
    const saveDayOrder = useSaveDayOrder();
    const moveToSection = useBatchUpdateTravelPins();

    const shownTripId = useListStore((s) => s.shownTripId);
    const toggleTrip = useListStore((s) => s.toggleTrip);
    const setView = useListStore((s) => s.setView);
    const selectMode = useListStore((s) => s.selectMode);
    const selectedIds = useListStore((s) => s.selectedIds);
    const setSelectMode = useListStore((s) => s.setSelectMode);
    const toggleSelected = useListStore((s) => s.toggleSelected);

    const openPinId = useModalStore((s) => (s.activeModal === 'display' ? (s.modalData?.pinId ?? s.modalData?.pin?.id) : null));
    const highlightedId = isDesktop ? openPinId : null;

    const sections = useMemo(() => buildPinSections(pins, trips), [pins, trips]);
    // 同一天的全部點(不分段)照現在的先後:手動順序是一天一份,同一天分在旅程段與年份段、或兩趟旅程裡的點也互相排
    const dayIdsOf = useMemo(() => {
        const byDay = new Map();
        sortPins(pins).forEach((pin) => byDay.set(pin.visited_at, [...(byDay.get(pin.visited_at) || []), pin.id]));
        return byDay;
    }, [pins]);
    const shownSectionReady = sections.some((section) => section.key === `trip-${shownTripId}`);
    // 拖到別一段同一天的那一則上:先把被拖的點歸進那一段(那一趟,或不屬於任何一趟),再存那一天的先後 ——
    // 段是照旅程分的,不搬過去清單上就看不到存下來的順序(決策 24vsz-1 第 21、22 點)。
    const onReorder = ({visitedAt, pinIds, pinId, fromSection, toSection}) => {
        const save = () => saveDayOrder.mutate({visitedAt, pinIds});
        if (!toSection || toSection === fromSection) return save();
        const target = sections.find((section) => section.key === toSection);
        const tripId = target?.kind === 'trip' ? target.trip.id : null;
        return moveToSection.mutate({ids: [pinId], changes: {travel_trip_id: tripId}}, {
            onSuccess: ({failed}) => { if (!failed) save(); },
        });
    };
    const {handleProps, dragStateOf} = useDayDrag({onReorder});
    const listRef = useRef(null);

    // 登出時離開選取模式(勾著的點訪客看不到)
    useEffect(() => {
        if (!isLoggedIn) setSelectMode(false);
    }, [isLoggedIn, setSelectMode]);

    // 電腦寬:點了地圖上的足跡,左欄捲到那一則(決策 24vsz-1 第 21 點;手機寬不做這個方向)
    useEffect(() => {
        if (highlightedId == null) return;
        scrollWithinList(listRef.current, listRef.current?.querySelector(`li[data-pin-id="${highlightedId}"]`), 'nearest');
    }, [highlightedId]);

    // 顯示一趟旅程時清單捲到那一趟的段落(接口:stores/listStore.js 的 showTrip)。
    // showTrip 可能在地圖點與旅程還沒回來時就被呼叫(例如頁面一打開就呼叫),所以那一段出現的那一刻也要捲一次。
    useEffect(() => {
        if (shownTripId == null || !shownSectionReady) return;
        scrollWithinList(listRef.current, listRef.current?.querySelector(`section[data-section="trip-${shownTripId}"]`), 'start');
    }, [shownTripId, shownSectionReady]);

    const onTripTitle = (tripId) => {
        const showing = shownTripId !== tripId;
        toggleTrip(tripId);
        // 手機寬要看得到線,切回地圖
        if (showing && !isDesktop) setView('map');
    };

    const canDrag = isLoggedIn && !selectMode;

    const renderPins = (section) => section.pins.map((pin) => {
        const dayIds = dayIdsOf.get(pin.visited_at) || [pin.id];
        const sectionDayIds = section.pins.filter((p) => p.visited_at === pin.visited_at).map((p) => p.id);
        const handle = canDrag && dayIds.length > 1 ? (
            <button
                type="button"
                aria-label={t('travel_pins.list.drag_handle', {title: pin.title})}
                {...handleProps({pin, section: section.key, dayIds, sectionDayIds})}
                className={`flex min-h-11 w-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-slate-400 select-none hover:bg-slate-100 hover:text-slate-600 active:cursor-grabbing active:bg-slate-200 ${FOCUS}`}
            >
                <span aria-hidden="true">⠿</span>
            </button>
        ) : null;
        return (
            <PinListItem
                key={pin.id}
                pin={pin}
                highlighted={highlightedId != null && String(highlightedId) === String(pin.id)}
                selectMode={selectMode}
                selected={selectedIds.includes(pin.id)}
                onToggleSelected={toggleSelected}
                onOpen={focusPin}
                dragHandle={handle}
                dragState={dragStateOf(pin.id)}
                sectionKey={section.key}
            />
        );
    });

    return (
        <div className="flex h-full flex-col">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-3 py-1.5">
                <h2 className="text-sm font-semibold text-slate-700">
                    {t('travel_pins.list.heading', {count: pins.length})}
                </h2>
                {isLoggedIn && pins.length > 0 && (
                    <button type="button" onClick={() => setSelectMode(!selectMode)} aria-pressed={selectMode} className={QUIET}>
                        {t(selectMode ? 'travel_pins.list.select_done' : 'travel_pins.list.select')}
                    </button>
                )}
            </div>

            <div ref={listRef} data-testid="pin-list"
                 className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-4 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))]">
                {!isLoading && pins.length === 0 && (
                    <p className="px-2 py-8 text-center text-sm text-slate-500">{t('travel_pins.list.empty')}</p>
                )}
                {sections.map((section) => (
                    <section key={section.key} data-section={section.key} aria-label={section.kind === 'trip' ? section.trip.name : section.year}
                             className="pt-3">
                        {section.kind === 'trip' ? (
                            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur">
                                <button
                                    type="button"
                                    onClick={() => onTripTitle(section.trip.id)}
                                    aria-pressed={shownTripId === section.trip.id}
                                    data-testid={`trip-title-${section.trip.id}`}
                                    className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-left select-none transition-colors hover:bg-slate-100 active:bg-slate-200 ${FOCUS} ${shownTripId === section.trip.id ? 'text-indigo-700' : 'text-slate-900'}`}
                                >
                                    <span aria-hidden="true">🧳</span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-semibold">{section.trip.name}</span>
                                        <span className="block text-xs font-normal text-slate-500">{tripDates(section.trip)}</span>
                                    </span>
                                    <span className="shrink-0 text-xs font-medium">
                                        {t(shownTripId === section.trip.id ? 'travel_pins.list.route_shown' : 'travel_pins.list.show_route')}
                                    </span>
                                </button>
                            </div>
                        ) : (
                            <h3 className="sticky top-0 z-10 bg-white/95 px-2 py-2 text-sm font-semibold text-slate-500 backdrop-blur">
                                {t('travel_pins.list.year_section', {year: section.year})}
                            </h3>
                        )}
                        {section.kind === 'trip' && <TripPanel trip={section.trip} where="list" className="px-2 pb-1"/>}
                        <ul className="flex flex-col gap-0.5" data-section-list={section.key}>
                            {renderPins(section)}
                        </ul>
                    </section>
                ))}
            </div>

            {selectMode && <SelectionBar/>}
        </div>
    );
};

export default PinList;
