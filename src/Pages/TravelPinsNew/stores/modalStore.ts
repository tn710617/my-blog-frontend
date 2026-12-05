import { create } from 'zustand';
import { openDisplayPopup } from '../utils/displayPopupController';

/**
 * Modal type constants - single source of truth
 */
export const MODAL_TYPES = {
  DELETE: 'delete',
  PHOTO: 'photo',
  FORM: 'form',
  DISPLAY: 'display',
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
  url?: string;
  title?: string;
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
  closePhotoAndBackToDisplay: () => void;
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

  closePhotoAndBackToDisplay: () => {
    const { activeModal, modalData} = get();
    if (activeModal !== MODAL_TYPES.PHOTO) return;

    const pinId = modalData?.pinId ?? modalData?.pin?.id;
    set({ activeModal: null, modalData: null });

    if (pinId != null) {
      // Defer to next tick to avoid interfering with current event stack
      setTimeout(() => {
        try {
          openDisplayPopup(pinId);
        } catch {
          // Silently handle errors
        }
      }, 0);
    }
  },

  // 地圖點面板(PinSheet)的關閉鈕、Esc、點外面、往下滑、返回鍵都走這一支:在面板內退一步,退到底才關。
  // 刪除確認 → 地圖點資訊;改過內容的表單 → 先問要不要放棄;離開前確認 → 回到表單;
  // 沒改過的編輯表單 → 地圖點資訊;其餘直接關。
  stepBack: () => {
    const { activeModal, modalData } = get();
    const pinId = modalData?.pinId ?? modalData?.pin?.id;
    const backToDisplay = () => set({
      activeModal: MODAL_TYPES.DISPLAY,
      modalData: { pin: modalData?.pin, pinId },
    });

    if (activeModal === MODAL_TYPES.DELETE && pinId != null) {
      backToDisplay();
      return;
    }
    if (activeModal === MODAL_TYPES.FORM) {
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
