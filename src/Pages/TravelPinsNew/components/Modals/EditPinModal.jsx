import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useIntl } from 'react-intl';
import { useModalStore } from '../../stores/modalStore';
import { useCreateTravelPin, useUpdateTravelPin } from '../../hooks/useTravelPinsApi';
import { createModalClasses } from '../../utils/modalStyles';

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

// 新增 / 編輯地圖點的表單,放在地圖點面板(PinSheet)裡;標題與關閉鈕由面板提供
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
  const [photoUrl, setPhotoUrl] = useState(editingPin?.photo_url || '');
  const noteRef = useRef(null);
  const initialRef = useMemo(() => ({
    title: editingPin?.title || '',
    note: editingPin?.note || '',
    visited_at: toDateInput(editingPin?.visited_at),
    photo_url: editingPin?.photo_url || '',
  }), [editingPin?.id]);

  const createMutation = useCreateTravelPin();
  const updateMutation = useUpdateTravelPin();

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
    setPhotoUrl((draft?.photo_url ?? editingPin?.photo_url) || '');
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
      photoUrl !== initialRef.photo_url
    );
    // 保留現有座標（草稿或 pin）
    const coords = (modalData?.draft && modalData.draft.coordinates) || editingPin?.coordinates || null;
    updateModalData({ dirty, draft: { title, note, visited_at: visitedAt, photo_url: photoUrl, coordinates: coords } });
  }, [isOpen, title, note, visitedAt, photoUrl, initialRef, updateModalData]);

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

  // 取消與面板的關閉鈕同一條路:改過內容先問要不要放棄,沒改過的編輯回到地圖點資訊
  const onCancel = () => stepBack();

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return; // minimal validation
    try {
      if (editingPin) {
        await updateMutation.mutateAsync({ id: editingPin.id, pinData: {
          title: title.trim(),
          note,
          visited_at: fromDateInput(visitedAt) || new Date().toISOString().slice(0,10),
          photo_url: photoUrl || null,
          coordinates: editingPin.coordinates,
        }});
        // 在同一個面板裡回到地圖點資訊,面板不關不開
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
          photo_url: photoUrl || null,
          coordinates: coords,
        });
        // 在同一個面板裡打開新地圖點的資訊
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

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gradient-to-br from-pink-400 to-rose-500 rounded-lg flex items-center justify-center text-white text-sm">📷</div>
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide">{t('travel_pins.form.photo_url_label')}</h4>
            </div>
            <div className="bg-gradient-to-br from-pink-50 to-rose-50 border border-pink-200/50 rounded-xl px-4 py-2">
              <input type="url" value={photoUrl || ''} onChange={(e) => setPhotoUrl(e.target.value)} className="w-full min-h-[44px] bg-transparent border-none focus:outline-none text-slate-700 placeholder:text-slate-500" style={{ fontSize: '16px' }} placeholder={t('travel_pins.form.photo_url_placeholder')} />
              {photoUrl && (
                <div className="mt-3 border-t border-pink-200 pt-3">
                  <div className="text-xs text-slate-500 mb-2">{t('travel_pins.form.photo_preview')}</div>
                  <div className="relative w-full" style={{ aspectRatio: '16/10' }}>
                    <img src={photoUrl} alt="Preview" className="absolute inset-0 w-full h-full object-cover rounded-lg" onError={(e) => { e.target.style.display = 'none'; e.target.nextElementSibling.style.display = 'flex'; }} />
                    <div style={{ display: 'none' }} className="absolute inset-0 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400">
                      <div className="text-center">
                        <div className="text-lg mb-1">📷</div>
                        <div className="text-xs">{t('travel_pins.form.invalid_url')}</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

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
            <button type="submit" className={createModalClasses.button('primary')}>
              {editingPin ? t('travel_pins.form.update_button') : t('travel_pins.form.save_button')}
            </button>
          </div>
        </form>
  );
};

export default EditPinModal;
