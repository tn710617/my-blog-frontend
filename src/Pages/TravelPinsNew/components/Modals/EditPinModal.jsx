import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useIntl } from 'react-intl';
import { useModalStore } from '../../stores/modalStore';
import { useCreateTravelPin, useUpdateTravelPin, useTravelPins } from '../../hooks/useTravelPinsApi';
import { useCreateTravelTrip } from '../../../../APIs/travel-trips';
import { carryOverTripId } from '../../utils/tripCarryOver';
import { createModalClasses } from '../../utils/modalStyles';
import PhotoField, { NO_PHOTO } from './PhotoField';
import VisibilityField, { VISIBILITY_PRIVATE } from './VisibilityField';
import TripField from './TripField';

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
  const stepBack = useModalStore((s) => s.stepBack);
  const updateModalData = useModalStore((s) => s.updateModalData);

  const isOpen = activeModal === 'form';
  const editingPin = modalData?.pin || null;

  const [title, setTitle] = useState(editingPin?.title || '');
  const [note, setNote] = useState(editingPin?.note || '');
  const [visitedAt, setVisitedAt] = useState(toDateInput(editingPin?.visited_at));
  const [photo, setPhoto] = useState({ ...NO_PHOTO, url: editingPin?.photo_url || '' });
  const [photoBusy, setPhotoBusy] = useState(false);
  const [visibility, setVisibility] = useState(editingPin?.visibility || VISIBILITY_PRIVATE);
  // 旅程欄:{id}(null = 不屬於任何一趟)或 {newName}(按儲存時才建立);新點沒動過時是 undefined,
  // 這時顯示與送出的是自動帶上的那一趟(決策 24vsz-1 第 5 點),算法在 utils/tripCarryOver.js
  const [trip, setTrip] = useState(editingPin ? { id: editingPin.travel_trip?.id ?? null } : undefined);
  const { data: allPins = [] } = useTravelPins();
  const carriedTripId = useMemo(() => carryOverTripId(allPins), [allPins]);
  const effectiveTrip = trip ?? { id: editingPin ? (editingPin.travel_trip?.id ?? null) : carriedTripId };
  const noteRef = useRef(null);
  const initialRef = useMemo(() => ({
    title: editingPin?.title || '',
    note: editingPin?.note || '',
    visited_at: toDateInput(editingPin?.visited_at),
    visibility: editingPin?.visibility || VISIBILITY_PRIVATE,
    tripId: editingPin ? (editingPin.travel_trip?.id ?? null) : undefined,
  }), [editingPin?.id]);

  const createMutation = useCreateTravelPin();
  const updateMutation = useUpdateTravelPin();
  const createTripMutation = useCreateTravelTrip();

  // Reset fields when target pin changes
  React.useEffect(() => {
    if (!isOpen) return;
    const draft = modalData?.draft;
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    setTitle((draft?.title ?? editingPin?.title) || '');
    setNote((draft?.note ?? editingPin?.note) || '');
    const initialVisited = draft?.visited_at ?? toDateInput(editingPin?.visited_at) ?? todayStr;
    setVisitedAt(initialVisited);
    setPhoto(draft?.photo ?? { ...NO_PHOTO, url: editingPin?.photo_url || '' });
    setVisibility(draft?.visibility ?? (editingPin?.visibility || VISIBILITY_PRIVATE));
    setTrip(draft && 'trip' in draft ? draft.trip : (editingPin ? { id: editingPin.travel_trip?.id ?? null } : undefined));
    // 初始化時，把現有座標也補在 draft 以便建立流程保存
    const coords = draft?.coordinates || editingPin?.coordinates || null;
    updateModalData({ dirty: false, pin: editingPin || null, draft: { ...(draft || {}), coordinates: coords } });
  }, [isOpen, editingPin?.id]);

  // Track dirty state and expose到 modalData，供集中 ESC 判斷
  React.useEffect(() => {
    if (!isOpen) return;
    const dirty = (
      title !== initialRef.title ||
      note !== initialRef.note ||
      visitedAt !== initialRef.visited_at ||
      visibility !== initialRef.visibility ||
      (trip !== undefined && (trip.newName != null || trip.id !== initialRef.tripId)) ||
      photo.changed
    );
    // 保留現有座標（草稿或 pin）
    const coords = (modalData?.draft && modalData.draft.coordinates) || editingPin?.coordinates || null;
    updateModalData({ dirty, draft: { title, note, visited_at: visitedAt, photo, visibility, trip, coordinates: coords } });
  }, [isOpen, title, note, visitedAt, photo, visibility, trip, initialRef, updateModalData]);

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

  if (!isOpen) return null;

  const onCancel = () => stepBack();

  // 照片跟其他欄位在按儲存時一起送(決策 23vsz-1 第 12 點)。沒動過照片就不帶照片欄位:
  // 原本是上傳的照片時,把它的網址當外部連結送回去會讓後端刪掉那個檔。
  const photoFields = () => {
    if (!photo.changed) return {};
    if (photo.file) return { photo: photo.file };
    return { photo_url: photo.url || null };
  };

  // 打了新名字的旅程先建立,再拿它的編號送地圖點;建好就記住編號,地圖點那一步失敗重按儲存不會再建一趟
  const resolveTripId = async () => {
    if (!effectiveTrip.newName) return effectiveTrip.id ?? null;
    const created = await createTripMutation.mutateAsync(effectiveTrip.newName);
    setTrip({ id: created.id });
    return created.id;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || photoBusy) return; // minimal validation
    try {
      const travel_trip_id = await resolveTripId();
      if (editingPin) {
        await updateMutation.mutateAsync({ id: editingPin.id, pinData: {
          title: title.trim(),
          note,
          visited_at: fromDateInput(visitedAt) || new Date().toISOString().slice(0,10),
          ...photoFields(),
          visibility,
          travel_trip_id,
          coordinates: editingPin.coordinates,
        }});
        openModal('display', { pinId: editingPin.id, pin: editingPin });
      } else if (modalData?.draft) {
        const draft = modalData.draft;
        const coords = draft.coordinates;
        if (!coords || coords.length !== 2) {
          // 沒有座標，不送出；可改為顯示 inline 錯誤
          return;
        }
        const created = await createMutation.mutateAsync({
          title: title.trim(),
          note,
          visited_at: fromDateInput(visitedAt) || new Date().toISOString().slice(0,10),
          ...photoFields(),
          visibility,
          travel_trip_id,
          coordinates: coords,
        });
        const createdId = (created && created.id) || draft.id;
        openModal('display', { pinId: createdId, pin: created || undefined });
      }
    } catch (err) {
      // TODO: show inline error
      // console.error('Save pin failed', err);
    }
  };

  const t = (id) => intl.formatMessage({ id });

  return (
        <form onSubmit={onSubmit} className="pt-2 space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gradient-to-br from-blue-400 to-blue-500 rounded-lg flex items-center justify-center text-white text-sm">📝</div>
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.form.title_label')}</h4>
            </div>
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full min-h-[44px] border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" style={{ fontSize: '16px' }} placeholder={t('travel_pins.form.title_placeholder')} />
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gradient-to-br from-amber-400 to-orange-500 rounded-lg flex items-center justify-center text-white text-sm">📖</div>
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.form.travel_notes_label')}</h4>
            </div>
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/50 rounded-xl p-4">
              <textarea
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

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gradient-to-br from-green-400 to-emerald-500 rounded-lg flex items-center justify-center text-white text-sm">📅</div>
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.form.visit_date_label')}</h4>
            </div>
            <input type="date" value={visitedAt} onChange={(e) => setVisitedAt(e.target.value)} className="w-full min-h-[44px] border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500" style={{ fontSize: '16px' }} />
          </div>

          <PhotoField value={photo} onChange={setPhoto} onBusyChange={setPhotoBusy} />

          <VisibilityField value={visibility} onChange={setVisibility} />

          <TripField
            value={effectiveTrip}
            carried={!editingPin && trip === undefined && carriedTripId != null}
            onChange={setTrip}
            onRequestDelete={(target) => updateModalData({ tripDelete: target })}
          />

          {editingPin?.coordinates && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-gradient-to-br from-emerald-400 to-green-500 rounded-lg flex items-center justify-center text-white text-sm">🌍</div>
                <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Location</h4>
              </div>
              <div className="bg-gradient-to-br from-emerald-50 to-green-50 border border-emerald-200/50 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-500 font-medium mb-1">COORDINATES</div>
                    <div className="font-mono text-sm text-slate-800 font-semibold">
                      {editingPin.coordinates[1].toFixed(6)}, {editingPin.coordinates[0].toFixed(6)}
                    </div>
                  </div>
                  <div className="text-2xl">📍</div>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={onCancel} className={createModalClasses.button('secondary')}>
              {t('travel_pins.form.cancel_button')}
            </button>
            <button type="submit" disabled={photoBusy} className={`${createModalClasses.button('primary')} disabled:opacity-60`}>
              {editingPin ? t('travel_pins.form.update_button') : t('travel_pins.form.save_button')}
            </button>
          </div>
        </form>
  );
};

export default EditPinModal;
