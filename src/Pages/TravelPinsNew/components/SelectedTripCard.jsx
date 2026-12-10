import React from 'react';
import {useIntl} from 'react-intl';
import {useTravelPins} from '../hooks/useTravelPinsApi';
import {useTravelTrips} from '../../../APIs/travel-trips';
import {useListStore} from '../stores/listStore';
import {useTripDates} from './Modals/TripField';
import {buildPinSections} from '../utils/pinSections';
import TripPanel from './TripPanel';
import {VideosHiddenContext} from './Links/TravelVideos';
import {QUIET} from './List/listClass';
import {Z_INDEX} from '../utils';
import useIsDesktop from '../../../hooks/useIsDesktop';

const ICON_BUTTON = `${QUIET} w-11 shrink-0 px-0`;

// 選了某一趟時浮在地圖旁的卡片(決策 24vsz-1 第 21、22 點)。
const SelectedTripCard = () => {
    const intl = useIntl();
    const isDesktop = useIsDesktop();
    const shownTripId = useListStore((s) => s.shownTripId);
    const showTrip = useListStore((s) => s.showTrip);
    const tripCardOpen = useListStore((s) => s.tripCardOpen);
    const setTripCardOpen = useListStore((s) => s.setTripCardOpen);
    const {data: pins = []} = useTravelPins();
    const {data: trips = []} = useTravelTrips();
    const tripDates = useTripDates();

    if (shownTripId == null) return null;
    const section = buildPinSections(pins.filter((pin) => pin.travel_trip?.id === shownTripId), trips)[0];
    if (!section) return null;
    const {trip} = section;
    // null 是使用者還沒動過:手機寬收著、電腦寬開著;動過之後換看另一趟照上次的(決策 26vsz-1 第 6 點)。
    const open = tripCardOpen ?? isDesktop;
    const panelId = `selected-trip-card-panel-${trip.id}`;

    return (
        <section
            data-testid="selected-trip-card"
            aria-label={trip.name}
            className="absolute inset-x-3 top-[4.25rem] flex max-h-[45%] flex-col rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur lg:inset-x-auto lg:left-6 lg:top-auto lg:bottom-6 lg:w-80"
            style={{zIndex: Z_INDEX.SEARCH}}
        >
            <div className="-my-1 flex shrink-0 items-center gap-1">
                <div className="min-w-0 flex-1" title={trip.name}>
                    <p className={`font-semibold text-slate-900 ${open ? 'break-words' : 'truncate'}`}>
                        <span aria-hidden="true">🧳 </span><span>{trip.name}</span>
                    </p>
                    <p className="text-xs text-slate-500">{tripDates(trip)}</p>
                </div>
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    aria-label={intl.formatMessage({id: open ? 'travel_pins.list.trip_card_collapse' : 'travel_pins.list.trip_card_expand'})}
                    onClick={() => setTripCardOpen(!open)}
                    className={ICON_BUTTON}
                >
                    <svg aria-hidden="true" className={`h-5 w-5 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6"/>
                    </svg>
                </button>
                <button
                    type="button"
                    aria-label={intl.formatMessage({id: 'travel_pins.list.close_route'})}
                    onClick={() => showTrip(null)}
                    className={`${ICON_BUTTON} -mr-1`}
                >
                    <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6L6 18"/>
                    </svg>
                </button>
            </div>
            <div id={panelId} hidden={!open} className="min-h-0 overflow-y-auto overscroll-contain">
                <VideosHiddenContext.Provider value={!open}>
                    <TripPanel trip={trip} where="map" className="mt-2"/>
                </VideosHiddenContext.Provider>
            </div>
        </section>
    );
};

export default SelectedTripCard;
