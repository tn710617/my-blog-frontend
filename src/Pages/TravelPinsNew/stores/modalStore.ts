import { create } from 'zustand';

/**
 * Modal type constants - single source of truth
 */
export const MODAL_TYPES = {
  DELETE: 'delete',
  PHOTO: 'photo',
  FORM: 'form',
  DISPLAY: 'display',
  PENDING: 'pending',
  ESC_CONFIRM: 'esc-confirm'
} as const;

/**
 * Modal types supported by the overlay system
 */
export type ModalType = typeof MODAL_TYPES[keyof typeof MODAL_TYPES] | null;

/**
 * Minimal Pin shape used by modals
 */
export interface Pin {
  id: string | number;
  title?: string;
  description?: string;
}

/**
 * Data carried by the active modal
 */
export interface ModalData {
  pin?: Pin;
  pinId?: string | number;
  draft?: Record<string, unknown>;
  dirty?: boolean;
  confirmOpen?: boolean;
  /** 表單裡按了某一趟旅程的刪除:面板換成刪除旅程的確認(決策 24vsz-1 第 16 點) */
  tripDelete?: { id: number; name: string } | null;
  url?: string;
  title?: string;
  /** 正在修改的那一筆排隊中、還沒送出的地圖點(決策 24vsz-1 第 25 點) */
  queued?: { id: string } & Record<string, unknown>;
  /** 待送出清單裡按了刪除的那一筆:面板換成刪除前的確認(決策 24vsz-1 第 25 點) */
  pendingDelete?: { id: string } & Record<string, unknown>;
}

/**
 * Modal store interface combining state and actions
 */
export interface ModalStore {
  // State
  activeModal: ModalType;
  modalData: ModalData | null;

  // Actions
  openModal: (modalType: ModalType, data?: ModalData | null) => void;
  closeModal: () => void;
  stepBack: () => void;
  updateModalData: (updates: Partial<ModalData>) => void;
  isModalOpen: (modalType: ModalType) => boolean;
  hasAnyModalOpen: () => boolean;
  getCurrentModalData: () => ModalData | null;
}

/**
 * Modal state management for Travel Pins New
 * Handles which modal is currently open and prevents multiple modals from being open simultaneously
 */
export const useModalStore = create<ModalStore>((set, get) => ({
  // State
  activeModal: null,
  modalData: null,

  // Actions
  openModal: (modalType: ModalType, data: ModalData | null = null) => {
    set({
      activeModal: modalType,
      modalData: data,
    });
  },

  closeModal: () => {
    set({
      activeModal: null,
      modalData: null,
    });
  },

  // 面板的每一種關法都走這裡,返回鍵只動面板、不離開地圖頁(決策 23vsz-1 第 3 點)。
  stepBack: () => {
    const { activeModal, modalData } = get();
    const pinId = modalData?.pinId ?? modalData?.pin?.id;
    const backToDisplay = () => set({
      activeModal: MODAL_TYPES.DISPLAY,
      modalData: { pin: modalData?.pin, pinId },
    });

    if (activeModal === MODAL_TYPES.PHOTO && pinId != null) {
      backToDisplay();
      return;
    }
    if (activeModal === MODAL_TYPES.PENDING && modalData?.pendingDelete) {
      set({ modalData: { ...modalData, pendingDelete: null } });
      return;
    }
    if (activeModal === MODAL_TYPES.FORM) {
      if (modalData?.tripDelete) {
        set({ modalData: { ...modalData, tripDelete: null } });
        return;
      }
      if (modalData?.confirmOpen) {
        set({ modalData: { ...modalData, confirmOpen: false } });
        return;
      }
      if (modalData?.dirty) {
        set({ modalData: { ...modalData, confirmOpen: true } });
        return;
      }
      if (modalData?.pin) {
        backToDisplay();
        return;
      }
      if (modalData?.queued) {
        set({ activeModal: MODAL_TYPES.PENDING, modalData: null });
        return;
      }
    }
    set({ activeModal: null, modalData: null });
  },

  updateModalData: (updates: Partial<ModalData>) => {
    const current = get().modalData;
    if (current) {
      set({ modalData: { ...current, ...updates } });
    } else {
      set({ modalData: updates as ModalData });
    }
  },

  isModalOpen: (modalType: ModalType) => {
    return get().activeModal === modalType;
  },

  hasAnyModalOpen: () => {
    return get().activeModal !== null;
  },

  getCurrentModalData: () => {
    return get().modalData;
  },
}));
