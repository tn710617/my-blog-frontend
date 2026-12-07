import React from 'react';
import {useIntl} from 'react-intl';
import {useTravelPins} from '../hooks/useTravelPinsApi';
import {useTravelTrips} from '../../../APIs/travel-trips';
import {useListStore} from '../stores/listStore';
import {useTripDates} from './Modals/TripField';
import {buildPinSections} from '../utils/pinSections';
import TripPanel from './TripPanel';
import {QUIET} from './List/listClass';
import {Z_INDEX} from '../utils';

// 選了某一趟時浮在地圖旁的卡片:旅程名、起訖、拿掉路線的按鈕,以及「旅程的顯示區」的同一份內容
// (決策 24vsz-1 第 21、22 點)。旅程的資料與清單段標題同一份(buildPinSections),讀者看不到的那一趟不顯示。
const SelectedTripCard = () => {
    const intl = useIntl();
    const shownTripId = useListStore((s) => s.shownTripId);
    const showTrip = useListStore((s) => s.showTrip);
    const {data: pins = []} = useTravelPins();
    const {data: trips = []} = useTravelTrips();
    const tripDates = useTripDates();

    if (shownTripId == null) return null;
    const section = buildPinSections(pins.filter((pin) => pin.travel_trip?.id === shownTripId), trips)[0];
    if (!section) return null;
    const {trip} = section;

    return (
        <section
            data-testid="selected-trip-card"
            aria-label={trip.name}
            className="absolute inset-x-3 top-[4.25rem] flex max-h-[45%] flex-col overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur lg:inset-x-auto lg:left-6 lg:top-auto lg:bottom-6 lg:w-80"
            style={{zIndex: Z_INDEX.SEARCH}}
        >
            <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-slate-900">🧳 {trip.name}</p>
                    <p className="text-xs text-slate-500">{tripDates(trip)}</p>
                </div>
                <button type="button" onClick={() => showTrip(null)} className={`${QUIET} -mr-1 -mt-1`}>
                    {intl.formatMessage({id: 'travel_pins.list.hide_route'})}
                </button>
            </div>
            <TripPanel trip={trip} where="map" className="mt-2"/>
        </section>
    );
};

export default SelectedTripCard;
