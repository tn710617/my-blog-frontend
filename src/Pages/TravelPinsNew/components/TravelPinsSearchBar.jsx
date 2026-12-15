import React, { useState, useCallback, useRef, useMemo } from 'react';
import { useIntl } from 'react-intl';
import mapboxgl from 'mapbox-gl';
import removeMarkdown from 'remove-markdown';
import { useTravelPins } from '../hooks/useTravelPinsApi';
import { useTravelTrips } from '../../../APIs/travel-trips';
import { useFocusPin } from '../hooks/useFocusPin';
import { showTrip } from '../stores/listStore';
import { searchFootprints } from '../utils/searchFootprints';
import { useTripDates } from './Modals/TripField';
import useOnlineStatus, {isOnlineNow} from '../../../hooks/useOnlineStatus';
import { isQueuedSending, useOfflineQueueStore } from '../offline/offlineQueueStore';
import { useModalStore } from '../stores/modalStore';
import OfflinePhotoThumb from './Offline/OfflinePhotoThumb';

// Debounce utility
const debounce = (func, delay) => {
  let timeout;
  return (...args) => {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, delay);
  };
};

// Coordinate parsing utility
const parseCoordinates = (query) => {
  const cleanQuery = query.trim();
  
  // Pattern 1: "lng,lat" or "lat,lng" (comma or space separated)
  const coordPattern = /^(-?\d+\.?\d*)[,\s]+(-?\d+\.?\d*)$/;
  const match = cleanQuery.match(coordPattern);
  
  if (match) {
    const num1 = parseFloat(match[1]);
    const num2 = parseFloat(match[2]);
    
    // Validate ranges
    const isValidLat = (n) => n >= -90 && n <= 90;
    const isValidLng = (n) => n >= -180 && n <= 180;
    
    if (!isValidLat(num1) && !isValidLat(num2)) return null;
    if (!isValidLng(num1) && !isValidLng(num2)) return null;
    
    // Smart detection: if first number > 90, assume it's longitude
    // Default priority: lng,lat (Mapbox standard)
    const isFirstLng = Math.abs(num1) > 90;
    const [lng, lat] = isFirstLng ? [num1, num2] : [num2, num1];
    
    return {
      center: [lng, lat],
      place_name: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      text: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      place_type: ['coordinate'],
      id: `coordinate-${lat}-${lng}`
    };
  }
  
  return null;
};

// 同一個搜尋框、結果分兩區(決策 24vsz-1 第 23 點):上「我的足跡」(標題或筆記有這些字的地圖點、名字有這些字的旅程,
// 在前端已拿到的資料裡找,見 utils/searchFootprints.js),下「地名」(Mapbox 地名查詢,與原本相同)。
// 點足跡裡的點:地圖飛過去並打開它(與點清單的一則同一個 useFocusPin);點旅程:顯示那一趟(listStore 的 showTrip)。
// 某一區沒有結果就不畫那一區(連標題)。
export default function TravelPinsSearchBar({ onLocationSelect }) {
  const intl = useIntl();
  const [searchQuery, setSearchQuery] = useState('');
  const [placeResults, setPlaces] = useState([]);
  // 沒有網路時不查地名、不畫「地名」那一區,只搜已經在手邊的足跡(決策 24vsz-1 第 23、25 點)
  const online = useOnlineStatus();
  const places = online ? placeResults : [];
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [isFocused, setIsFocused] = useState(false);
  const searchInputRef = useRef(null);
  // 每打一個字、選了一則、清掉都換一代;排隊中與查詢中的地名查詢只在還是同一代時才送出、寫回結果。
  // 不拿框裡的字比,因為選了一則之後框裡的字可能正好跟打的一樣。
  const generationRef = useRef(0);

  const { data: pins = [] } = useTravelPins();
  const { data: trips = [] } = useTravelTrips();
  const focusPin = useFocusPin();
  const tripDates = useTripDates();

  const t = (key, values) => intl.formatMessage({id: key}, values);

  // 還沒送出、只在這台裝置裡的幾筆也搜得到,點了打開那一筆(決策 24vsz-1 第 23、25 點)
  const queuedEntries = useOfflineQueueStore((s) => s.entries);
  const sendingId = useOfflineQueueStore((s) => s.sendingId);
  const openModal = useModalStore((s) => s.openModal);
  const searchablePins = useMemo(() => [
    ...pins,
    ...queuedEntries.map((entry) => ({
      id: `queued-${entry.id}`,
      title: entry.fields.title,
      note: entry.fields.note,
      visited_at: entry.fields.visited_at,
      visibility: entry.fields.visibility,
      queued: entry,
    })),
  ], [pins, queuedEntries]);
  const footprints = useMemo(() => searchFootprints(searchQuery, searchablePins, trips), [searchQuery, searchablePins, trips]);

  // 鍵盤上下鍵走的是一條:先足跡裡的點、再旅程、最後地名
  const items = useMemo(() => [
    ...footprints.pins.map((pin) => ({ kind: 'pin', key: `pin-${pin.id}`, value: pin })),
    ...footprints.trips.map((trip) => ({ kind: 'trip', key: `trip-${trip.id}`, value: trip })),
    ...places.map((place, i) => ({ kind: 'place', key: `place-${place.id}-${i}`, value: place })),
  ], [footprints, places]);

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce(async (query, generation) => {
      const isCurrent = () => generationRef.current === generation;
      if (!isCurrent()) return;
      if (query.length < 2 || !isOnlineNow()) {
        setPlaces([]);
        return;
      }

      setIsSearching(true);
      try {
        // First, try to parse as coordinates
        const coordinateResult = parseCoordinates(query);
        if (coordinateResult) {
          setPlaces([coordinateResult]);
          return;
        }

        // If not coordinates, search via Mapbox Geocoding API
        const response = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?` +
          `access_token=${mapboxgl.accessToken}&` +
          `types=place,region,district,locality&` +
          `limit=6&` +
          `autocomplete=true`
        );

        const data = await response.json();
        // 晚回來的舊查詢不蓋掉新的
        if (isCurrent()) setPlaces(data.features || []);
      } catch (error) {
        console.error('Geocoding error:', error);
        if (isCurrent()) setPlaces([]);
      } finally {
        // 查詢途中選了一則或清掉時,finishSelection / clearSearch 已經把轉圈停掉
        if (isCurrent()) setIsSearching(false);
      }
    }, 300),
    []
  );

  // Handle input changes
  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    generationRef.current += 1;
    setSelectedIndex(-1);
    setIsOpen(true);
    if (value.length < 2) {
      setPlaces([]);
      setIsSearching(false);
    }
    debouncedSearch(value, generationRef.current);
  };

  // 選了一則:框裡換成它的名字、收起結果、收起手機鍵盤
  const finishSelection = (label) => {
    setSearchQuery(label);
    generationRef.current += 1;
    setIsSearching(false);
    setIsOpen(false);
    setSelectedIndex(-1);
    searchInputRef.current?.blur();
  };

  const handleSelect = (item) => {
    if (item.kind === 'pin' && item.value.queued) {
      if (isQueuedSending(item.value.queued.id)) return;
      finishSelection(item.value.title || '');
      openModal('form', {queued: item.value.queued});
    } else if (item.kind === 'pin') {
      finishSelection(item.value.title || '');
      focusPin(item.value);
    } else if (item.kind === 'trip') {
      finishSelection(item.value.name || '');
      showTrip(item.value.id);
    } else {
      finishSelection(item.value.place_name);
      if (onLocationSelect) onLocationSelect(item.value);
    }
  };

  const showResults = isOpen && searchQuery.trim() !== '' && items.length > 0;

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setSelectedIndex(-1);
      searchInputRef.current?.blur();
      return;
    }
    if (!showResults) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => (prev < items.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => (prev > 0 ? prev - 1 : items.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < items.length) {
          handleSelect(items[selectedIndex]);
        }
        break;
      default:
        break;
    }
  };

  // Handle focus and blur
  const handleFocus = () => {
    setIsFocused(true);
    if (searchQuery.trim()) setIsOpen(true);
  };

  const handleBlur = () => {
    setIsFocused(false);
    // Delay hiding suggestions to allow for clicks
    setTimeout(() => setIsOpen(false), 200);
  };

  // Keyboard shortcut (Ctrl/Cmd + F)
  React.useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Clear search
  const clearSearch = () => {
    setSearchQuery('');
    generationRef.current += 1;
    setIsSearching(false);
    setPlaces([]);
    setIsOpen(false);
    setSelectedIndex(-1);
    searchInputRef.current?.focus();
  };

  const rowClass = (index) => `w-full min-h-11 px-4 py-3 text-left transition-all duration-200 flex items-center gap-3 select-none active:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 ${
    index === selectedIndex
      ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-400'
      : 'hover:bg-gradient-to-r hover:from-gray-50 hover:to-blue-50 border-l-4 border-transparent'
  }`;
  const iconClass = (index) => `w-10 h-10 shrink-0 rounded-xl flex items-center justify-center overflow-hidden transition-colors duration-200 ${
    index === selectedIndex ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'
  }`;
  const titleClass = (index) => `font-medium text-sm truncate transition-colors duration-200 ${
    index === selectedIndex ? 'text-blue-900' : 'text-gray-800'
  }`;
  const subClass = (index) => `text-xs truncate transition-colors duration-200 ${
    index === selectedIndex ? 'text-blue-600' : 'text-gray-500'
  }`;
  const arrow = (index) => (
    <div className={`shrink-0 transition-all duration-200 ${
      index === selectedIndex ? 'text-blue-500 transform translate-x-1' : 'text-gray-300'
    }`}>
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m9 5 7 7-7 7" />
      </svg>
    </div>
  );
  const sectionTitleClass = 'px-4 pt-3 pb-1 text-xs font-semibold text-gray-500 uppercase tracking-wide bg-gradient-to-r from-gray-50 to-white';

  const renderItem = (item, index) => {
    if (item.kind === 'pin') {
      const pin = item.value;
      const note = pin.note ? removeMarkdown(pin.note).trim() : '';
      const date = pin.visited_at ? intl.formatDate(new Date(pin.visited_at), {timeZone: 'UTC'}) : '';
      return (
        <button type="button" key={item.key} data-testid={pin.queued ? 'search-footprint-queued' : 'search-footprint-pin'}
                data-pin-id={pin.queued ? undefined : pin.id} disabled={!!pin.queued && pin.queued.id === sendingId}
                onClick={() => handleSelect(item)} className={rowClass(index)}>
          <div className={iconClass(index)}>
            {pin.photo_url && online ? <img src={pin.photo_url} alt="" loading="lazy" className="w-10 h-10 object-cover"/>
              : pin.photo_url ? <OfflinePhotoThumb className="w-10 h-10"/>
              : <span aria-hidden="true">{pin.queued ? '📤' : '👣'}</span>}
          </div>
          <div className="flex-1 min-w-0">
            <p className={titleClass(index)}>
              {pin.visibility === 'private' && (
                <span className="mr-1" title={t('travel_pins.visibility.private')}>
                  <span aria-hidden="true">🔒</span>
                  <span className="sr-only">{t('travel_pins.visibility.private')}</span>
                </span>
              )}
              {pin.title}
            </p>
            <p className={subClass(index)}>{[pin.queued && t('travel_pins.offline.search_queued'), date, note].filter(Boolean).join(' · ')}</p>
          </div>
          {arrow(index)}
        </button>
      );
    }
    if (item.kind === 'trip') {
      const trip = item.value;
      return (
        <button type="button" key={item.key} data-testid="search-footprint-trip" data-trip-id={trip.id}
                onClick={() => handleSelect(item)} className={rowClass(index)}>
          <div className={iconClass(index)}><span aria-hidden="true">🧳</span></div>
          <div className="flex-1 min-w-0">
            <p className={titleClass(index)}>{trip.name}</p>
            <p className={subClass(index)}>{tripDates(trip) || t('travel_pins.search.trip')}</p>
          </div>
          {arrow(index)}
        </button>
      );
    }
    const suggestion = item.value;
    return (
      <button type="button" key={item.key} onClick={() => handleSelect(item)} className={rowClass(index)}>
        <div className={iconClass(index)}>
          {suggestion.place_type?.includes('coordinate') ? '🎯' :
           suggestion.place_type?.includes('country') ? '🌍' : '📍'}
        </div>
        <div className="flex-1 min-w-0">
          <p className={titleClass(index)}>{suggestion.text}</p>
          <p className={subClass(index)}>{suggestion.place_name}</p>
        </div>
        {arrow(index)}
      </button>
    );
  };

  const footprintCount = footprints.pins.length + footprints.trips.length;

  return (
    <div className="relative">
      {/* Modern Search Input */}
      <div className={`relative flex items-center transition-all duration-300 rounded-2xl ${
        isFocused 
          ? 'shadow-lg shadow-blue-500/25 scale-105' 
          : 'shadow-md hover:shadow-lg'
      }`}>
        <div className={`flex items-center w-full transition-all duration-300 ${
          isFocused 
            ? 'bg-white border-2 border-blue-400 ring-4 ring-blue-100 rounded-2xl' 
            : 'bg-white/95 backdrop-blur-sm border border-gray-200 hover:border-gray-300 rounded-2xl'
        }`}>
          {/* Search Icon */}
          <div className={`flex items-center justify-center w-12 h-12 transition-colors duration-300 ${
            isFocused ? 'text-blue-500' : 'text-gray-400'
          }`}>
            {isSearching ? (
              <div data-testid="search-spinner" className="animate-spin w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full"></div>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="m21 21-6-6m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0z" />
              </svg>
            )}
          </div>

          {/* Input Field */}
          <input
            ref={searchInputRef}
            id="location-search-input"
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label={t('travel_pins.search.placeholder')}
            value={searchQuery}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={t('travel_pins.search.placeholder')}
            className="flex-1 min-w-0 px-2 py-3 bg-transparent border-none outline-none text-gray-800 placeholder-gray-300 text-sm font-medium"
            style={{ fontSize: '16px' }}
          />

          {/* Clear Button */}
          {searchQuery && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label={t('travel_pins.search.clear')}
              className={`flex items-center justify-center w-11 h-11 mr-0.5 rounded-full transition-all duration-200 select-none active:bg-gray-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                isFocused 
                  ? 'text-gray-400 hover:text-gray-600 hover:bg-gray-100' 
                  : 'text-gray-300 hover:text-gray-500 hover:bg-gray-50'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* 結果:上「我的足跡」、下「地名」 */}
      {showResults && (
        <div
          data-testid="travel-pins-search-results"
          className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 backdrop-blur-sm"
        >
          <div className="max-h-[min(24rem,55dvh)] overflow-y-auto overscroll-contain">
            {footprintCount > 0 && (
              <div role="group" aria-labelledby="travel-pins-search-footprints" data-testid="search-section-footprints">
                <p id="travel-pins-search-footprints" className={sectionTitleClass}>{t('travel_pins.search.footprints')}</p>
                {items.slice(0, footprintCount).map((item, index) => renderItem(item, index))}
              </div>
            )}
            {places.length > 0 && (
              <div role="group" aria-labelledby="travel-pins-search-places" data-testid="search-section-places"
                   className={footprintCount > 0 ? 'border-t border-gray-100' : ''}>
                <p id="travel-pins-search-places" className={sectionTitleClass}>{t('travel_pins.search.places')}</p>
                {items.slice(footprintCount).map((item, i) => renderItem(item, footprintCount + i))}
              </div>
            )}
          </div>

          {/* 鍵盤操作提示只在電腦寬顯示 */}
          <div className="hidden lg:block px-4 py-2 border-t border-gray-100 bg-gray-50/50">
            <p className="text-xs text-gray-500 text-center">{t('travel_pins.search.keyboard_hint')}</p>
          </div>
        </div>
      )}
    </div>
  );
}
