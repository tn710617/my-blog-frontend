import React, {useMemo, useState} from 'react';
import {useIntl} from 'react-intl';
import {useRenameTravelTrip, useTravelTrips} from '../../../../APIs/travel-trips';

// 至少 44px、按下有變化、滑鼠移上有回饋、Tab 焦點看得見(決策 23vsz-1 第 3、6 點)
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500';
const ROW_BUTTON = `min-h-11 rounded-lg select-none transition-colors ${FOCUS}`;
const ICON_BUTTON = `${ROW_BUTTON} w-11 shrink-0 flex items-center justify-center text-slate-500 hover:bg-slate-100 active:bg-slate-200`;
const INPUT = 'w-full min-h-11 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500';

const sameName = (a, b) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

export const useTripDates = () => {
    const intl = useIntl();
    return (trip) => {
        if (!trip?.started_on) return '';
        // 起訖是曆日(YYYY-MM-DD),new Date 解成 UTC 午夜;照 UTC 排版,UTC 西側的裝置才不會顯示成前一天
        const day = (ymd) => intl.formatDate(new Date(ymd), {timeZone: 'UTC'});
        const from = day(trip.started_on);
        const to = day(trip.ended_on || trip.started_on);
        return from === to ? from : `${from} – ${to}`;
    };
};

/**
 * 表單的旅程欄(決策 24vsz-1 第 16 點):選既有的一趟、選「不屬於任何一趟」,或打一個新名字當場建立並選上
 * (真的建立在按儲存時,見 EditPinModal)。展開的清單裡每一趟可以改名、刪除;刪除交給 onRequestDelete,
 * 由同一個底部面板問一次。value 是 {id} 或 {newName};carried = 這一趟是自動帶上來的(第 5 點)。
 */
const TripField = ({value, carried, onChange, onRequestDelete}) => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const tripDates = useTripDates();
    const {data: trips = []} = useTravelTrips();
    const renameMutation = useRenameTravelTrip();

    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [editing, setEditing] = useState(null); // {id, name}

    const selected = value?.newName ? null : trips.find((trip) => trip.id === value?.id) || null;
    const filtered = useMemo(() => {
        const q = query.trim().toLocaleLowerCase();
        return q ? trips.filter((trip) => trip.name.toLocaleLowerCase().includes(q)) : trips;
    }, [trips, query]);
    const canCreate = query.trim() !== '' && !trips.some((trip) => sameName(trip.name, query));

    const pick = (next) => {
        onChange(next);
        setOpen(false);
        setQuery('');
        setEditing(null);
    };

    const saveRename = async () => {
        const name = editing.name.trim();
        if (!name) return;
        try {
            await renameMutation.mutateAsync({id: editing.id, name});
            setEditing(null);
        } catch {
            // 失敗的提示由 useRenameTravelTrip 顯示,改名框留著可重試
        }
    };

    // 這幾個輸入框在地圖點的表單裡,按 Enter 不能變成儲存地圖點
    const onEnter = (action) => (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        action();
    };

    const currentLabel = value?.newName
        ? t('travel_pins.trip.new_badge', {name: value.newName})
        : selected ? selected.name : t('travel_pins.trip.none');
    const currentDates = selected ? tripDates(selected) : '';

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-gradient-to-br from-teal-400 to-cyan-500 rounded-lg flex items-center justify-center text-white text-sm" aria-hidden="true">🧳</div>
                <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide" id="trip-field-label">{t('travel_pins.trip.label')}</h4>
            </div>

            <button
                type="button"
                data-testid="trip-field-toggle"
                aria-expanded={open}
                aria-describedby="trip-field-label"
                onClick={() => setOpen((v) => !v)}
                className={`w-full min-h-11 flex items-center justify-between gap-3 border border-gray-300 rounded-lg px-3 py-2 text-left bg-white hover:bg-slate-50 active:bg-slate-100 select-none ${FOCUS}`}
            >
                <span className="min-w-0">
                    <span className={`block truncate ${selected || value?.newName ? 'text-slate-900 font-medium' : 'text-slate-500'}`}>{currentLabel}</span>
                    {currentDates && <span className="block text-xs text-slate-500">{currentDates}</span>}
                </span>
                <span aria-hidden="true" className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
            </button>
            {carried && !open && (
                <p className="text-xs text-slate-500">{t('travel_pins.trip.carried_over')}</p>
            )}

            {open && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 space-y-2" data-testid="trip-field-panel">
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={onEnter(() => {
                            if (canCreate) pick({newName: query.trim()});
                            else if (filtered[0]) pick({id: filtered[0].id});
                        })}
                        inputMode="search"
                        enterKeyHint="search"
                        placeholder={t('travel_pins.trip.search_placeholder')}
                        className={INPUT}
                        style={{fontSize: '16px'}}
                    />
                    <ul className="max-h-72 overflow-y-auto overscroll-contain space-y-1">
                        <li>
                            <button type="button" onClick={() => pick({id: null})}
                                    className={`${ROW_BUTTON} w-full px-3 text-left text-sm ${!selected && !value?.newName ? 'bg-white font-semibold text-slate-900 shadow-sm hover:bg-slate-50 active:bg-slate-100' : 'text-slate-600 hover:bg-white active:bg-slate-100'}`}>
                                {t('travel_pins.trip.none')}
                            </button>
                        </li>
                        {canCreate && (
                            <li>
                                <button type="button" onClick={() => pick({newName: query.trim()})}
                                        className={`${ROW_BUTTON} w-full px-3 text-left text-sm font-medium text-teal-700 hover:bg-white active:bg-teal-50`}>
                                    {t('travel_pins.trip.create_option', {name: query.trim()})}
                                </button>
                            </li>
                        )}
                        {filtered.map((trip) => (
                            <li key={trip.id} data-testid={`trip-row-${trip.id}`} className="flex items-center gap-1">
                                {editing?.id === trip.id ? (
                                    <>
                                        <input
                                            type="text"
                                            value={editing.name}
                                            onChange={(e) => setEditing({...editing, name: e.target.value})}
                                            onKeyDown={onEnter(saveRename)}
                                            aria-label={t('travel_pins.trip.rename')}
                                            className={`${INPUT} flex-1 min-w-0`}
                                            style={{fontSize: '16px'}}
                                            autoFocus
                                        />
                                        <button type="button" onClick={saveRename} disabled={!editing.name.trim() || renameMutation.isPending}
                                                className={`${ROW_BUTTON} shrink-0 px-3 text-sm font-medium bg-teal-600 text-white hover:bg-teal-700 active:bg-teal-800 disabled:opacity-60`}>
                                            {t('travel_pins.trip.rename_save')}
                                        </button>
                                        <button type="button" onClick={() => setEditing(null)}
                                                className={`${ROW_BUTTON} shrink-0 px-3 text-sm text-slate-600 hover:bg-slate-200 active:bg-slate-300`}>
                                            {t('travel_pins.trip.rename_cancel')}
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        <button type="button" onClick={() => pick({id: trip.id})}
                                                className={`${ROW_BUTTON} flex-1 min-w-0 px-3 py-1.5 text-left ${trip.id === selected?.id ? 'bg-white shadow-sm hover:bg-slate-50 active:bg-slate-100' : 'hover:bg-white active:bg-slate-100'}`}>
                                            <span className={`block truncate text-sm ${trip.id === selected?.id ? 'font-semibold text-slate-900' : 'text-slate-800'}`}>{trip.name}</span>
                                            <span className="block text-xs text-slate-500">{tripDates(trip) || t('travel_pins.trip.no_dates')}</span>
                                        </button>
                                        <button type="button" aria-label={t('travel_pins.trip.rename')} title={t('travel_pins.trip.rename')}
                                                onClick={() => setEditing({id: trip.id, name: trip.name})} className={ICON_BUTTON}>
                                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                                <path d="M12 20h9"/>
                                                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                                            </svg>
                                        </button>
                                        <button type="button" aria-label={t('travel_pins.trip.delete')} title={t('travel_pins.trip.delete')}
                                                onClick={() => onRequestDelete({id: trip.id, name: trip.name})}
                                                className={`${ICON_BUTTON} hover:text-red-600 active:text-red-700`}>
                                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                                <polyline points="3,6 5,6 21,6"/>
                                                <path d="m19,6v14a2,2 0,0 1,-2,2H7a2,2 0,0 1,-2,-2V6m3,0V4a2,2 0,0 1,2,-2h4a2,2 0,0 1,2,2V6"/>
                                            </svg>
                                        </button>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default TripField;
