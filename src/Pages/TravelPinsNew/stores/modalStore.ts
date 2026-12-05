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

  // 面板的每一種關法都走這裡,返回鍵只動面板、不離開地圖頁(決策 23vsz-1 第 3 點)。
  stepBack: () => {
    const { activeModal, modalData } = get();
    const pinId = modalData?.pinId ?? modalData?.pin?.id;
    const backToDisplay = () => set({
      activeModal: MODAL_TYPES.DISPLAY,
      modalData: { pin: modalData?.pin, pinId },
    });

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
