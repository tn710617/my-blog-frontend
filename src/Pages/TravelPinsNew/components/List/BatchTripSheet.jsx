import React, {useState} from 'react';
import {useIntl} from 'react-intl';
import BottomSheet from '../../../../Components/BottomSheet';
import {useCreateTravelTrip, useTravelTrips} from '../../../../APIs/travel-trips';
import {useTripDates} from '../Modals/TripField';
import {FOCUS, PRIMARY} from './listClass';

const ROW = `flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left select-none transition-colors hover:bg-slate-100 active:bg-slate-200 disabled:opacity-50 ${FOCUS}`;

// 「歸進旅程」的底部面板(決策 24vsz-1 第 16 點):選一趟,勾著的點全部歸進去;選「不屬於任何一趟」就全部拿出來;
// 也可以打一個新名字,先建立那一趟再歸進去(旅程只要一個名字,同 44vsz 的旅程欄)。
const BatchTripSheet = ({open, count, onClose, onPick, busy}) => {
    const intl = useIntl();
    const t = (id, values) => intl.formatMessage({id}, values);
    const {data: trips = []} = useTravelTrips();
    const tripDates = useTripDates();
    const createTrip = useCreateTravelTrip();
    const [name, setName] = useState('');

    const createAndPick = (event) => {
        event.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) return;
        createTrip.mutate(trimmed, {
            onSuccess: (trip) => {
                setName('');
                onPick(trip.id);
            },
        });
    };

    return (
        <BottomSheet open={open} onClose={onClose} title={t('travel_pins.list.assign_title', {count})} testId="batch-trip-sheet">
            <ul className="flex flex-col gap-0.5">
                {trips.map((trip) => (
                    <li key={trip.id}>
                        <button type="button" disabled={busy} onClick={() => onPick(trip.id)} className={ROW}>
                            <span className="truncate font-medium text-slate-900">🧳 {trip.name}</span>
                            <span className="shrink-0 text-xs text-slate-500">{tripDates(trip) || t('travel_pins.trip.no_dates')}</span>
                        </button>
                    </li>
                ))}
                <li>
                    <button type="button" disabled={busy} onClick={() => onPick(null)} className={`${ROW} text-slate-600`}>
                        {t('travel_pins.trip.none')}
                    </button>
                </li>
            </ul>
            <form onSubmit={createAndPick} className="mt-4 flex gap-2 border-t border-slate-200 pt-4">
                <label className="sr-only" htmlFor="batch-new-trip">{t('travel_pins.list.new_trip_label')}</label>
                <input
                    id="batch-new-trip"
                    type="text"
                    enterKeyHint="done"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder={t('travel_pins.list.new_trip_placeholder')}
                    className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <button type="submit" disabled={!name.trim() || busy || createTrip.isPending} className={PRIMARY}>
                    {t('travel_pins.list.new_trip_submit')}
                </button>
            </form>
        </BottomSheet>
    );
};

export default BatchTripSheet;
