import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useIntl } from 'react-intl';
import { useModalStore } from '../../stores/modalStore';
import { useCreateTravelPin, useUpdateTravelPin, useTravelPins } from '../../hooks/useTravelPinsApi';
import { useCreateTravelTrip } from '../../../../APIs/travel-trips';
import { carryOverTripId } from '../../utils/tripCarryOver';
import { createModalClasses } from '../../utils/modalStyles';
import PhotoField, { photoItemsFromPin } from './PhotoField';
import VoiceNoteField, { voiceNoteItemsFromPin } from './VoiceNoteField';
import PhotoInfoPrompt, { photoDiffers } from './PhotoInfoPrompt';
import VisibilityField, { VISIBILITY_PRIVATE } from './VisibilityField';
import TripField from './TripField';
import VideoLinksField from '../Links/VideoLinksField';
import PostLinksField from '../Links/PostLinksField';
import { dateTimeTitle, placeTitle } from '../../utils/placeTitle';
import { isOnlineNow } from '../../../../hooks/useOnlineStatus';
import { putQueued } from '../../../../offline/travelPinsDb';
import { buildQueueEntry, entryPhotoItems, entryVoiceNoteItems, newClientRef } from '../../offline/queueEntry';
import { isQueuedSending, useOfflineQueueStore } from '../../offline/offlineQueueStore';

const toDateInput = (iso) => {
  try {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  } catch { return ''; }
};

  // API 格式比照 TravelPins：直接送 YYYY-MM-DD 字串或 null，不轉 ISO
  const fromDateInput = (val) => (val && String(val)) || null;

const EditPinModal = () => {
  const intl = useIntl();
  const activeModal = useModalStore((s) => s.activeModal);
  const modalData = useModalStore((s) => s.modalData);
  const openModal = useModalStore((s) => s.openModal);
  const closeModal = useModalStore((s) => s.closeModal);
  const stepBack = useModalStore((s) => s.stepBack);
  const updateModalData = useModalStore((s) => s.updateModalData);

  const isOpen = activeModal === 'form';
  const editingPin = modalData?.pin || null;
  const queuedEntry = modalData?.queued || null;
  const queuedInit = useMemo(() => (queuedEntry ? {
    title: queuedEntry.titleIsAuto ? '' : queuedEntry.fields.title,
    note: queuedEntry.fields.note || '',
    visited_at: queuedEntry.fields.visited_at || '',
    visibility: queuedEntry.fields.visibility || VISIBILITY_PRIVATE,
    trip: queuedEntry.fields.trip_new_name ? { newName: queuedEntry.fields.trip_new_name } : { id: queuedEntry.fields.travel_trip_id ?? null },
    photos: entryPhotoItems(queuedEntry),
    voiceNotes: entryVoiceNoteItems(queuedEntry),
    videos: (queuedEntry.fields.video_urls || []).map((url) => ({ url })),
    posts: queuedEntry.fields.post_links || [],
    coordinates: queuedEntry.fields.coordinates,
    recordedAt: queuedEntry.fields.recorded_at || null,
  } : null), [queuedEntry?.id]);
  const clientRefRef = useRef(null);

  const [title, setTitle] = useState(editingPin?.title || '');
  const [note, setNote] = useState(editingPin?.note || '');
  const [visitedAt, setVisitedAt] = useState(toDateInput(editingPin?.visited_at));
  const [photos, setPhotos] = useState(() => photoItemsFromPin(editingPin));
  // 這次編輯動過照片(加、移除、換順序)才送照片清單;沒動就不送,後端照片不動(決策 24vsz-1 第 8 點)
  const [photosChanged, setPhotosChanged] = useState(false);
  const changePhotos = React.useCallback((next) => {
    setPhotos(next);
    setPhotosChanged(true);
  }, []);
  // 錄音同照片:這次編輯動過(錄、上傳、移除)才送整份清單(決策 24vsz-1 第 11 點)
  const [voiceNotes, setVoiceNotes] = useState(() => voiceNoteItemsFromPin(editingPin));
  const [voiceNotesChanged, setVoiceNotesChanged] = useState(false);
  const changeVoiceNotes = React.useCallback((next) => {
    setVoiceNotes(next);
    setVoiceNotesChanged(true);
  }, []);
  const [voiceBusy, setVoiceBusy] = useState(false);
  // 影片連結與文章連結(決策 24vsz-1 第 13、14 點):動過才送整份,沒動就不帶、後端不動
  const [videos, setVideos] = useState(() => editingPin?.videos || []);
  const [videosChanged, setVideosChanged] = useState(false);
  const changeVideos = React.useCallback((next) => {
    setVideos(next);
    setVideosChanged(true);
  }, []);
  const [posts, setPosts] = useState(() => editingPin?.posts || []);
  const [postsChanged, setPostsChanged] = useState(false);
  const changePosts = React.useCallback((next) => {
    setPosts(next);
    setPostsChanged(true);
  }, []);
  // 表單上的位置;按了照片提示的「用」會換成照片的拍攝位置(決策 24vsz-1 第 10 點)
  const [coordinates, setCoordinates] = useState(() => modalData?.draft?.coordinates || editingPin?.coordinates || null);
  const [photoSuggestion, setPhotoSuggestion] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [visibility, setVisibility] = useState(editingPin?.visibility || VISIBILITY_PRIVATE);
  // 旅程欄:{id}(null = 不屬於任何一趟)或 {newName}(按儲存時才建立);新點沒動過時是 undefined,
  // 這時顯示與送出的是自動帶上的那一趟(決策 24vsz-1 第 5 點),算法在 utils/tripCarryOver.js
  const [trip, setTrip] = useState(editingPin ? { id: editingPin.travel_trip?.id ?? null } : undefined);
  const { data: allPins = [] } = useTravelPins();
  const carriedTripId = useMemo(() => carryOverTripId(allPins), [allPins]);
  const effectiveTrip = trip ?? { id: editingPin ? (editingPin.travel_trip?.id ?? null) : carriedTripId };
  // 「更多」展開與否記在草稿裡:離開前確認會暫時卸下這張表單,回來時照原樣
  const [moreOpen, setMoreOpen] = useState(() => !!modalData?.draft?.moreOpen);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [needsNetwork, setNeedsNetwork] = useState(false);
  // 貓掌記的用按下那一刻(決策 24vsz-1 第 7 點)、拿不到定位而退回地圖中心(第 2 點);只有手機寬貓掌開的新點帶,是票 39vsz 驗收定的範圍
  const captureFrom = (draft) => ({ recordedAt: draft?.recorded_at ?? null, locationFallback: !!draft?.locationFallback });
  const [capture, setCapture] = useState(() => captureFrom(modalData?.draft));
  const noteRef = useRef(null);
  const initialRef = useMemo(() => (queuedInit ? {
    title: queuedInit.title,
    note: queuedInit.note,
    visited_at: queuedInit.visited_at,
    visibility: queuedInit.visibility,
    tripId: queuedInit.trip.id,
  } : {
    title: editingPin?.title || '',
    note: editingPin?.note || '',
    visited_at: toDateInput(editingPin?.visited_at),
    visibility: editingPin?.visibility || VISIBILITY_PRIVATE,
    tripId: editingPin ? (editingPin.travel_trip?.id ?? null) : undefined,
  }), [editingPin?.id, queuedInit]);

  const createMutation = useCreateTravelPin();
  const updateMutation = useUpdateTravelPin();
  const createTripMutation = useCreateTravelTrip();

  // Reset fields when target pin changes
  React.useEffect(() => {
    if (!isOpen) return;
    const draft = modalData?.draft;
    const base = queuedInit;
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    clientRefRef.current = draft?.clientRef || queuedEntry?.id || newClientRef();
    setTitle((draft?.title ?? base?.title ?? editingPin?.title) || '');
    setNote((draft?.note ?? base?.note ?? editingPin?.note) || '');
    const initialVisited = draft?.visited_at ?? base?.visited_at ?? toDateInput(editingPin?.visited_at) ?? todayStr;
    setVisitedAt(initialVisited);
    setPhotos(draft?.photos ?? base?.photos ?? photoItemsFromPin(editingPin));
    setPhotosChanged(!!draft?.photosChanged);
    setVoiceNotes(draft?.voiceNotes ?? base?.voiceNotes ?? voiceNoteItemsFromPin(editingPin));
    setVoiceNotesChanged(!!draft?.voiceNotesChanged);
    setVideos(draft?.videos ?? base?.videos ?? (editingPin?.videos || []));
    setVideosChanged(!!draft?.videosChanged);
    setPosts(draft?.posts ?? base?.posts ?? (editingPin?.posts || []));
    setPostsChanged(!!draft?.postsChanged);
    setPhotoSuggestion(draft?.photoSuggestion ?? null);
    setVisibility(draft?.visibility ?? base?.visibility ?? (editingPin?.visibility || VISIBILITY_PRIVATE));
    setTrip(draft && 'trip' in draft ? draft.trip : base ? base.trip : (editingPin ? { id: editingPin.travel_trip?.id ?? null } : undefined));
    setCapture(draft ? captureFrom(draft) : base ? { recordedAt: base.recordedAt, locationFallback: false } : captureFrom(draft));
    setMoreOpen(!!draft?.moreOpen);
    setSaveFailed(false);
    setNeedsNetwork(false);
    // 初始化時，把現有座標也補在 draft 以便建立流程保存
    const coords = draft?.coordinates || base?.coordinates || editingPin?.coordinates || null;
    setCoordinates(coords);
    updateModalData({ dirty: false, pin: editingPin || null, draft: { ...(draft || {}), clientRef: clientRefRef.current, coordinates: coords } });
  }, [isOpen, editingPin?.id, queuedEntry?.id]);

  // Track dirty state and expose到 modalData，供集中 ESC 判斷
  React.useEffect(() => {
    if (!isOpen) return;
    const dirty = (
      title !== initialRef.title ||
      note !== initialRef.note ||
      visitedAt !== initialRef.visited_at ||
      visibility !== initialRef.visibility ||
      (trip !== undefined && (trip.newName != null || trip.id !== initialRef.tripId)) ||
      photosChanged ||
      voiceNotesChanged ||
      videosChanged ||
      postsChanged ||
      Boolean(editingPin?.coordinates && coordinates !== editingPin.coordinates)
    );
    const coords = coordinates;
    const captured = {
      ...(capture.recordedAt ? { recorded_at: capture.recordedAt } : {}),
      ...(capture.locationFallback ? { locationFallback: true } : {}),
      ...(moreOpen ? { moreOpen: true } : {}),
    };
    updateModalData({ dirty, draft: { clientRef: clientRefRef.current, title, note, visited_at: visitedAt, photos, photosChanged, voiceNotes, voiceNotesChanged, photoSuggestion, visibility, trip, coordinates: coords, videos, videosChanged, posts, postsChanged, ...captured } });
  }, [isOpen, title, note, visitedAt, photos, photosChanged, voiceNotes, voiceNotesChanged, videos, videosChanged, posts, postsChanged, photoSuggestion, visibility, trip, coordinates, capture, moreOpen, initialRef, updateModalData]);

  const resizeNote = () => {
    const el = noteRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const clamped = Math.min(500, Math.max(120, el.scrollHeight));
    el.style.height = `${clamped}px`;
  };

  useEffect(() => {
    if (!isOpen) return;
    resizeNote();
  }, [note, isOpen]);

  // 失敗訊息在儲存鈕上方;手機上表單比面板高時它可能在畫面外,出現時捲進畫面,「再試一次」一眼看得到
  const saveFailedRef = useRef(null);
  useEffect(() => {
    if (saveFailed) saveFailedRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [saveFailed]);

  if (!isOpen) return null;

  const onCancel = () => stepBack();

  // 照片跟其他欄位在按儲存時一起送(決策 23vsz-1 第 12 點),送的是排好的整份清單(決策 24vsz-1 第 8 點)。
  // 沒動過照片就不帶:清單一送就是整份取代。
  const photoFields = () => (photosChanged ? { photos } : {});
  // 錄音一樣按儲存才進主機;按取消什麼都不送,主機上不留這次錄的檔(決策 24vsz-1 第 11 點、決策 23vsz-1 第 12 點)
  const voiceNoteFields = () => (voiceNotesChanged ? { voice_notes: voiceNotes } : {});
  const linkFields = () => ({
    ...(videosChanged ? { video_urls: videos.map((video) => video.url) } : {}),
    ...(postsChanged ? { post_ids: posts.map((post) => post.id) } : {}),
  });
  const busy = photoBusy || voiceBusy;

  // 加照片時讀到拍攝地點或時間,而且與表單上現在的不同,才問要不要套用;不自動蓋(決策 24vsz-1 第 10 點)。
  const onPhotoInfo = React.useCallback((info) => {
    if (!photoDiffers(info, { coordinates, visitedAt })) return;
    // 照片的位置不拿去反查地名:那會在使用者按「用」之前就把它送出這台裝置(決策 24vsz-1 第 10 點)
    setPhotoSuggestion(info);
  }, [coordinates, visitedAt]);

  const applyPhotoSuggestion = () => {
    const s = photoSuggestion;
    if (!s) return;
    if (s.latitude != null) setCoordinates([s.longitude, s.latitude]);
    if (s.takenDate) setVisitedAt(s.takenDate);
    // 照片的拍攝時間當成「記下來的時間」,同一天的先後才排得出來(決策 24vsz-1 第 7、10 點)
    if (s.takenAt) setCapture((current) => ({ ...current, recordedAt: s.takenAt }));
    setPhotoSuggestion(null);
  };

  // 標題可以不填(決策 24vsz-1 第 4 點):沒填就以地名當標題,查不到地名用日期時間。
  const titleToSend = async (coordinates) => {
    const typed = title.trim();
    if (typed) return typed;
    return placeTitle({ coordinates, intl, at: capture.recordedAt ? new Date(capture.recordedAt) : new Date() });
  };

  // 打了新名字的旅程先建立,再拿它的編號送地圖點;建好就記住編號,地圖點那一步失敗再試一次不會再建一趟
  const resolveTripId = async () => {
    if (!effectiveTrip.newName) return effectiveTrip.id ?? null;
    const created = await createTripMutation.mutateAsync(effectiveTrip.newName);
    setTrip({ id: created.id });
    return created.id;
  };

  const capturedAt = () => (capture.recordedAt ? new Date(capture.recordedAt) : new Date());

  // 沒有網路時新點整筆存進這台裝置(決策 24vsz-1 第 25 點);識別碼沿用這張表單的,補送時後端認得同一筆(決策 28vsz-2)。
  const queueNewPin = async ({ tripId } = {}) => {
    const typed = title.trim();
    const tripFields = tripId != null ? { travel_trip_id: tripId, trip_new_name: null }
      : effectiveTrip.newName ? { travel_trip_id: null, trip_new_name: effectiveTrip.newName }
        : { travel_trip_id: effectiveTrip.id ?? null, trip_new_name: null };
    const entry = await buildQueueEntry({
      id: clientRefRef.current,
      queuedAt: queuedEntry?.queuedAt || new Date().toISOString(),
      titleIsAuto: !typed,
      fields: {
        title: typed || (queuedEntry?.titleIsAuto ? queuedEntry.fields.title : dateTimeTitle(capturedAt())),
        note,
        visited_at: fromDateInput(visitedAt) || new Date().toISOString().slice(0, 10),
        ...(capture.recordedAt ? { recorded_at: capture.recordedAt } : {}),
        visibility,
        ...tripFields,
        video_urls: videos.map((video) => video.url),
        post_ids: posts.map((post) => post.id),
        post_links: posts,
        coordinates,
      },
      photos,
      voiceNotes,
    });
    await putQueued(entry);
    await useOfflineQueueStore.getState().refresh();
    // 開著表單的那一筆補送時被跳過,存好就接著送(決策 24vsz-1 第 25 點)
    if (queuedEntry) useOfflineQueueStore.getState().sendNow();
  };

  const isNetworkError = (error) => !error?.response;

  // 儲存失敗要明講(決策 24vsz-1 第 6 點):表單不關、填的與選的都留著,顯示沒有送出與「再試一次」。
  // 修改既有的點不排隊:沒有網路時講明需要網路,表單內容留著(決策 24vsz-1 第 25 點)。
  const save = async () => {
    if (busy || saving) return;
    if (!coordinates || coordinates.length !== 2) return;
    if (queuedEntry && isQueuedSending(queuedEntry.id)) return;

    setSaving(true);
    setSaveFailed(false);
    setNeedsNetwork(false);
    let createdTripId = null;
    try {
      if (queuedEntry || (!editingPin && !isOnlineNow())) {
        await queueNewPin();
        if (queuedEntry) openModal('pending');
        else closeModal();
        return;
      }
      if (editingPin && !isOnlineNow()) {
        setNeedsNetwork(true);
        return;
      }
      createdTripId = await resolveTripId();
      const fields = {
        title: await titleToSend(coordinates),
        note,
        visited_at: fromDateInput(visitedAt) || new Date().toISOString().slice(0,10),
        ...photoFields(),
        ...voiceNoteFields(),
        ...linkFields(),
        visibility,
        travel_trip_id: createdTripId,
        coordinates,
      };
      if (editingPin) {
        await updateMutation.mutateAsync({
          id: editingPin.id,
          pinData: { ...fields, ...(capture.recordedAt ? { recorded_at: capture.recordedAt } : {}) },
        });
        openModal('display', { pinId: editingPin.id, pin: editingPin });
      } else {
        const created = await createMutation.mutateAsync({
          ...fields,
          client_ref: clientRefRef.current,
          ...(capture.recordedAt ? { recorded_at: capture.recordedAt } : {}),
        });
        const createdId = (created && created.id) || modalData?.draft?.id;
        openModal('display', { pinId: createdId, pin: created || undefined });
      }
    } catch (error) {
      if (isNetworkError(error) && editingPin) {
        setNeedsNetwork(true);
      } else if (isNetworkError(error) && !queuedEntry) {
        try {
          await queueNewPin({ tripId: createdTripId });
          closeModal();
        } catch {
          setSaveFailed(true);
        }
      } else {
        setSaveFailed(true);
      }
    } finally {
      setSaving(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    save();
  };

  const t = (id) => intl.formatMessage({ id });

  // 第一屏只有加照片、錄音、寫一句、儲存與取消;標題、日期、可見性、旅程、影片、文章與座標收在預設收合的「更多」(決策 24vsz-1 第 3、13、14 點)。
  return (
        <form onSubmit={onSubmit} className="pt-2 space-y-5" noValidate>
          {capture.locationFallback && (
            <p role="status" className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <span aria-hidden="true">📍</span>
              <span>{t('travel_pins.form.location_fallback_hint')}</span>
            </p>
          )}

          <PhotoField value={photos} onChange={changePhotos} onBusyChange={setPhotoBusy} onPhotoInfo={onPhotoInfo} />

          {photoSuggestion && (
            <PhotoInfoPrompt suggestion={photoSuggestion} onApply={applyPhotoSuggestion} onDismiss={() => setPhotoSuggestion(null)} />
          )}

          <VoiceNoteField value={voiceNotes} onChange={changeVoiceNotes} onBusyChange={setVoiceBusy} />

          <div className="space-y-3">
            <label htmlFor="pin-note" className="flex items-center gap-2">
              <span className="w-6 h-6 bg-gradient-to-br from-amber-400 to-orange-500 rounded-lg flex items-center justify-center text-white text-sm" aria-hidden="true">📖</span>
              <span className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.form.travel_notes_label')}</span>
            </label>
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/50 rounded-xl p-4 focus-within:ring-2 focus-within:ring-amber-400">
              <textarea
                id="pin-note"
                ref={noteRef}
                rows={4}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  resizeNote();
                }}
                className="w-full bg-transparent border-none resize-none focus:outline-none text-slate-700 placeholder:text-slate-500"
                style={{ fontSize: '16px', minHeight: 120 }}
                placeholder={t('travel_pins.form.travel_notes_placeholder')}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setMoreOpen((open) => !open)}
              aria-expanded={moreOpen}
              aria-controls="pin-form-more"
              className="flex w-full min-h-[44px] items-center justify-between rounded-xl px-4 text-sm font-semibold text-slate-700 select-none transition-colors hover:bg-slate-50 active:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
            >
              <span>{t('travel_pins.form.more')}</span>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`transition-transform ${moreOpen ? 'rotate-180' : ''}`}>
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {moreOpen && (
              <div id="pin-form-more" className="space-y-5 border-t border-slate-200 px-4 pb-4 pt-4">
                <div className="space-y-2">
                  <label htmlFor="pin-title" className="flex items-center gap-2">
                    <span className="w-6 h-6 bg-gradient-to-br from-blue-400 to-blue-500 rounded-lg flex items-center justify-center text-white text-sm" aria-hidden="true">📝</span>
                    <span className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.form.title_label')}</span>
                  </label>
                  <input id="pin-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} aria-describedby="pin-title-hint" className="w-full min-h-[44px] border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" style={{ fontSize: '16px' }} placeholder={t('travel_pins.form.title_placeholder')} />
                  <p id="pin-title-hint" className="text-xs text-slate-500">{t('travel_pins.form.title_optional_hint')}</p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="pin-visited-at" className="flex items-center gap-2">
                    <span className="w-6 h-6 bg-gradient-to-br from-green-400 to-emerald-500 rounded-lg flex items-center justify-center text-white text-sm" aria-hidden="true">📅</span>
                    <span className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.form.visit_date_label')}</span>
                  </label>
                  <input id="pin-visited-at" type="date" value={visitedAt} onChange={(e) => setVisitedAt(e.target.value)} className="w-full min-h-[44px] border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500" style={{ fontSize: '16px' }} />
                </div>

                <VisibilityField value={visibility} onChange={setVisibility} />

                <TripField
                  value={effectiveTrip}
                  carried={!editingPin && trip === undefined && carriedTripId != null}
                  onChange={setTrip}
                  onRequestDelete={(target) => updateModalData({ tripDelete: target })}
                />

                <VideoLinksField value={videos} onChange={changeVideos} />

                <PostLinksField value={posts} onChange={changePosts} />

                {editingPin && coordinates && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-gradient-to-br from-emerald-400 to-green-500 rounded-lg flex items-center justify-center text-white text-sm" aria-hidden="true">🌍</div>
                      <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.form.location_label')}</h4>
                    </div>
                    <div className="bg-gradient-to-br from-emerald-50 to-green-50 border border-emerald-200/50 rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs text-slate-500 font-medium mb-1">{t('travel_pins.form.coordinates_label')}</div>
                          <div className="font-mono text-sm text-slate-800 font-semibold">
                            {coordinates[1].toFixed(6)}, {coordinates[0].toFixed(6)}
                          </div>
                        </div>
                        <div className="text-2xl" aria-hidden="true">📍</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {needsNetwork && (
            <p role="alert" className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">
              <span aria-hidden="true">📶</span>
              <span>{t('travel_pins.offline.needs_network_edit')}</span>
            </p>
          )}

          {saveFailed && (
            <div ref={saveFailedRef} role="alert" className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-start gap-2">
                <span aria-hidden="true">⚠️</span>
                <span>{t('travel_pins.form.save_failed')}</span>
              </span>
              <button
                type="button"
                onClick={save}
                disabled={saving || busy}
                className="min-h-[44px] shrink-0 rounded-lg bg-red-600 px-4 font-semibold text-white select-none transition-colors hover:bg-red-700 active:bg-red-800 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                {t('travel_pins.form.retry_button')}
              </button>
            </div>
          )}

          <div className="flex gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={onCancel} className={createModalClasses.button('secondary')}>
              {t('travel_pins.form.cancel_button')}
            </button>
            <button type="submit" disabled={busy || saving} className={`${createModalClasses.button('primary')} disabled:opacity-60`}>
              {saving ? t('travel_pins.form.saving') : editingPin ? t('travel_pins.form.update_button') : t('travel_pins.form.save_button')}
            </button>
          </div>
        </form>
  );
};

export default EditPinModal;
