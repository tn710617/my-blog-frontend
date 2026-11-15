import { useState, useCallback, useRef, useEffect } from 'react';

// 手機點一下之後,瀏覽器會補發一組滑鼠事件(mousedown / mouseup);在這段時間內來的滑鼠事件當成補發的、不理
const EMULATED_MOUSE_WINDOW_MS = 1000;
const PROGRESS_TICK_MS = 50;
const CANCEL_EVENT_TYPES = new Set(['touchcancel', 'mouseleave']);

/**
 * useLongPress Hook
 * 長按邏輯:按住滿 duration 時呼叫 onComplete(一次長按只一次),放開時呼叫 onRelease。
 * 按住期間的狀態都放在 ref 裡,事件處理與計時器讀 ref,不讀按下那一刻那次 render 的值。
 * 行為由 src/Pages/MotionDetector/__tests__/useLongPress.test.js 守。
 *
 * @param {object} options
 * @param {number} options.duration - 長按持續時間(ms)
 * @param {Function} options.onComplete - 按滿 duration 的那一刻(手指仍按著)
 * @param {Function} options.onRelease - 放開時,參數 { completed, cancelled }:
 *   completed = 放開前是否已按滿;cancelled = 是 touchcancel / mouseleave 而不是真的放開手指
 * @param {Function} options.onCancel - 未按滿就放開
 * @param {Function} options.onProgress - 進度更新(0-100)
 * @returns {object} { progress, isPressed, isComplete, start, end }
 */
export const useLongPress = (options = {}) => {
  const {
    duration = 3000,
    onComplete = null,
    onRelease = null,
    onCancel = null,
    onProgress = null
  } = options;

  const [progress, setProgress] = useState(0);
  const [isPressed, setIsPressed] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const timerRef = useRef(null);
  const intervalRef = useRef(null);
  const startTimeRef = useRef(0);
  const pressedRef = useRef(false);
  const completedRef = useRef(false);
  const lastTouchRef = useRef(-Infinity);

  // 回呼放進 ref,計時器觸發時叫到的是最新一次 render 的版本
  const callbacksRef = useRef({});
  callbacksRef.current = { onComplete, onRelease, onCancel, onProgress };

  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // 觸控事件記下時間;觸控之後不久來的滑鼠事件回傳 true(要略過)
  const isEmulatedMouse = useCallback((e) => {
    const type = e?.type ?? '';
    if (type.startsWith('touch')) {
      lastTouchRef.current = Date.now();
      return false;
    }
    return Date.now() - lastTouchRef.current < EMULATED_MOUSE_WINDOW_MS;
  }, []);

  const start = useCallback(
    (e) => {
      if (isEmulatedMouse(e) || pressedRef.current) {
        return;
      }
      // 防止預設行為(如長按選單)
      e?.preventDefault?.();

      clearTimers();
      pressedRef.current = true;
      completedRef.current = false;
      startTimeRef.current = Date.now();
      setIsPressed(true);
      setIsComplete(false);
      setProgress(0);
      callbacksRef.current.onProgress?.(0);

      intervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTimeRef.current;
        const percent = Math.min((elapsed / duration) * 100, 100);
        setProgress(percent);
        callbacksRef.current.onProgress?.(percent);
      }, PROGRESS_TICK_MS);

      // 完成只由這一個計時器觸發
      timerRef.current = setTimeout(() => {
        clearTimers();
        completedRef.current = true;
        setProgress(100);
        setIsComplete(true);
        callbacksRef.current.onProgress?.(100);
        callbacksRef.current.onComplete?.();
      }, duration);
    },
    [clearTimers, duration, isEmulatedMouse]
  );

  const end = useCallback(
    (e) => {
      if (isEmulatedMouse(e) || !pressedRef.current) {
        return;
      }

      clearTimers();
      const completed = completedRef.current;
      const cancelled = CANCEL_EVENT_TYPES.has(e?.type ?? '');
      pressedRef.current = false;
      completedRef.current = false;
      setIsPressed(false);
      setIsComplete(false);
      setProgress(0);

      if (!completed) {
        callbacksRef.current.onProgress?.(0);
        callbacksRef.current.onCancel?.();
      }
      callbacksRef.current.onRelease?.({ completed, cancelled });
    },
    [clearTimers, isEmulatedMouse]
  );

  useEffect(() => clearTimers, [clearTimers]);

  return {
    progress, // 0-100 的進度百分比
    isPressed, // 是否正在按下
    isComplete, // 是否已按滿(手指仍按著)
    start,
    end
  };
};

export default useLongPress;
