import { useState, useCallback, useRef } from 'react';
import useDeviceMotion from './hooks/useDeviceMotion';
import useLongPress from './hooks/useLongPress';
import useAudioGenerator from './hooks/useAudioGenerator';
import useScreenWakeLock from './hooks/useScreenWakeLock';
import useInertOutside from './hooks/useInertOutside';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';
import useSensitivity, {
  SENSITIVITY_MIN,
  SENSITIVITY_MAX,
  SENSITIVITY_STEP
} from './hooks/useSensitivity';
import {
  vibrateShort,
  vibrateDouble,
  vibrateProgress
} from './utils/deviceVibration';

import ToggleButton from './components/ToggleButton';
import MotionDisplay from './components/MotionDisplay';

/**
 * 動作偵測頁:手機平放床上,偵測晃動強度(1-3 級)並播放對應的音檔。
 * 票 28vsz 重做畫面:深色、手機一屏放下,只留強度、靈敏度、啟用鈕與出事才出現的提示。
 * 畫面蓋住導覽列與頁尾(fixed 全螢幕,高度 100dvh:網址列伸縮時底部的啟用鈕不被吃掉,票 35vsz),頁面本身不捲動。
 * 票 35vsz:電腦寬同一個畫面,內容一欄最寬 max-w-md 置中(只有一顆啟用鈕與一支拉桿,拉寬沒有東西可放);
 * 可點的東西點擊區至少 44px、滑鼠移上與按下有變化、Tab 焦點看得見(FOCUS_RING)。
 */
// 深色底上的 Tab 焦點框
const FOCUS_RING = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-200';
const MotionDetector = () => {
  const [isEnabled, setIsEnabled] = useState(false);
  const [lastLevel, setLastLevel] = useState(0);
  const { sensitivity, setSensitivity, resetSensitivity } = useSensitivity();
  const isDev = import.meta.env.DEV;

  // 偵測中:碰一下畫面就叫醒沒在播放的音效引擎(票 28vsz)
  const audioGenerator = useAudioGenerator({ wakeOnTouch: isEnabled });
  // 偵測中螢幕保持亮著,停用就放掉(票 28vsz)
  useScreenWakeLock(isEnabled);
  useBodyScrollLock(true);
  // 被全螢幕蓋住的頁首、底部導覽、頁尾不讓 Tab 走進去(票 35vsz)
  const shellRef = useRef(null);
  useInertOutside(shellRef);

  // 當強度等級變化時的回調（使用 useCallback 以穩定引用）
  const handleLevelChange = useCallback((level) => {
    if (typeof level !== 'number') {
      return;
    }

    if (level > 0) {
      audioGenerator.play(level);
    }
    setLastLevel(level);
  }, [audioGenerator]);

  // 加速度感測 Hook
  const deviceMotion = useDeviceMotion({
    enabled: isEnabled,
    windowSize: 1000,
    samplingRate: 60,
    onLevelChange: handleLevelChange,
    sensitivityScale: sensitivity
  });

  // 長按完成、放手時要讀最新的值,不能讀按下那一刻那次 render 的舊值
  const isEnabledRef = useRef(isEnabled);
  isEnabledRef.current = isEnabled;
  const permissionStatusRef = useRef(deviceMotion.permissionStatus);
  permissionStatusRef.current = deviceMotion.permissionStatus;

  // 按滿 3 秒、還沒放手:放手就啟動(票 26vsz)
  const [isReadyToStart, setIsReadyToStart] = useState(false);
  const isReadyToStartRef = useRef(false);
  const markReadyToStart = (ready) => {
    isReadyToStartRef.current = ready;
    setIsReadyToStart(ready);
  };

  const enable = () => {
    setIsEnabled(true);
    vibrateShort();
  };

  // 禁用震動檢測
  const handleDisable = () => {
    try {
      setIsEnabled(false);
      audioGenerator.stop();
      setLastLevel(0);
      vibrateDouble();
    } catch (error) {
      console.error('Error disabling motion detector:', error);
    }
  };

  // 啟動:只在放開手指的事件處理裡呼叫。iPhone 只在使用者手指動作的當下准網頁
  // 要動作感測器的權限、開聲音,所以這兩件都要在這裡同步發出,不能等計時器或 await 之後。
  const startOnRelease = () => {
    audioGenerator.unlock?.();

    if (permissionStatusRef.current === 'granted') {
      enable();
      return;
    }

    deviceMotion.requestPermission().then((granted) => {
      if (granted) {
        enable();
      } else {
        vibrateDouble();
      }
    });
  };

  // iPhone 上的 Chrome 不把「按住 3 秒後放開」算成使用者動作,放手時要權限丟 NotAllowedError(票 27vsz)。
  // 那時改請使用者點一下:要權限與開聲音同樣在點擊處理裡同步發出。只拿權限、不啟動,啟動仍是按住 3 秒放開。
  const allowOnTap = () => {
    audioGenerator.unlock?.();
    deviceMotion.requestPermission({ startListening: false });
  };

  // 按滿 3 秒:已啟用就停用(照舊);未啟用就震一下提示可以放開
  const handleLongPressComplete = () => {
    if (isEnabledRef.current) {
      handleDisable();
      return;
    }
    markReadyToStart(true);
    vibrateShort();
  };

  const handleLongPressRelease = ({ completed, cancelled }) => {
    const shouldStart = isReadyToStartRef.current && completed && !cancelled;
    markReadyToStart(false);
    if (shouldStart) {
      startOnRelease();
    }
  };

  // 長按邏輯 Hook
  const longPress = useLongPress({
    duration: 3000,
    onComplete: handleLongPressComplete,
    onRelease: handleLongPressRelease,
    onProgress: (value) => {
      if (value < 100) {
        vibrateProgress();
      }
    }
  });

  // 出事才出現的紅字,放在啟用鈕正上方(票 28vsz)。不支援時只講一次「不支援」,不再重複感測器的錯誤字
  const alerts = [
    !deviceMotion.isSupported ? '您的裝置不支援動作偵測(需要動作感測器)' : deviceMotion.error,
    audioGenerator.error
  ].filter(Boolean);

  const hint = isReadyToStart
    ? '可以放開了'
    : isEnabled
      ? longPress.isPressed
        ? `按住停用 (${Math.round(longPress.progress)}%)`
        : '長按按鈕 3 秒停用'
      : longPress.isComplete
        ? '已停用，可以放開了'
        : longPress.isPressed
          ? `按住中… (${Math.round(longPress.progress)}%)`
          : '按滿 3 秒後放開以啟動';

  return (
    <div
      ref={shellRef}
      className="fixed inset-x-0 top-0 h-[100dvh] z-[60] flex flex-col bg-gray-950 text-gray-200 select-none overflow-hidden"
      style={{
        paddingTop: 'max(env(safe-area-inset-top), 16px)',
        paddingBottom: 'max(env(safe-area-inset-bottom), 16px)',
        paddingLeft: 'max(env(safe-area-inset-left), 0px)',
        paddingRight: 'max(env(safe-area-inset-right), 0px)',
        WebkitTouchCallout: 'none'
      }}
    >
      <div className="mx-auto w-full max-w-md h-full flex flex-col px-6">
        {/* 全螢幕蓋住導覽列,這顆「←」是頁內唯一的出口(書籤、主畫面捷徑進來的人沒有上一頁);
            用整頁跳轉的 <a>,不靠路由 context。顏色跟標題同一階(需求方 2026-11-20 拷問定,票 28vsz) */}
        <div className="relative flex items-center justify-center">
          <a
            href="/"
            aria-label="回首頁"
            className={`absolute left-0 -ml-3 flex h-11 w-11 items-center justify-center rounded-full text-lg leading-none text-gray-200 hover:bg-gray-800 active:bg-gray-700 active:text-gray-100 ${FOCUS_RING}`}
          >
            ←
          </a>
          <h1 className="text-center text-lg font-semibold tracking-wide text-gray-200">
            動作偵測
          </h1>
        </div>

        {isDev && audioGenerator.isReady && (
          <div className="mt-2 flex gap-2 text-xs" aria-label="開發測試：手動播放音效">
            {[1, 2, 3].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => audioGenerator.play(lvl)}
                className={`flex-1 min-h-11 px-2 py-1 rounded border border-purple-500/50 text-purple-300 hover:bg-purple-900/30 active:bg-purple-900/50 ${FOCUS_RING}`}
              >
                播放等級 {lvl}
              </button>
            ))}
            <button
              type="button"
              onClick={() => audioGenerator.stop()}
              className={`min-h-11 px-2 py-1 rounded border border-gray-600 text-gray-400 hover:bg-gray-900 active:bg-gray-800 ${FOCUS_RING}`}
            >
              停止播放
            </button>
          </div>
        )}

        {/* 強度:佔掉剩下的高度(flex-1 min-h-0);出事的提示變多時先縮這一塊,啟用鈕留在下方那一區 */}
        <div className="flex-1 min-h-0 flex items-center justify-center">
          <MotionDisplay level={isEnabled ? (deviceMotion.level ?? lastLevel) : null} />
        </div>

        {/* 靈敏度 */}
        <div className="py-4">
          <div className="flex items-baseline justify-between mb-2">
            <label htmlFor="motion-sensitivity" className="text-sm text-gray-300">靈敏度</label>
            <div className="flex items-baseline gap-4">
              <span className="text-base font-semibold tabular-nums text-gray-100">
                {Math.round(sensitivity * 100)}%
              </span>
              <button
                type="button"
                onClick={resetSensitivity}
                className={`-my-3 min-h-11 px-1 rounded text-sm text-gray-300 underline underline-offset-4 hover:text-gray-100 active:text-white ${FOCUS_RING}`}
              >
                重置
              </button>
            </div>
          </div>
          <input
            id="motion-sensitivity"
            type="range"
            min={SENSITIVITY_MIN}
            max={SENSITIVITY_MAX}
            step={SENSITIVITY_STEP}
            value={sensitivity}
            onChange={(event) => setSensitivity(event.target.value)}
            // 拉桿的顏色(accent)滑鼠移上亮一階、按住再亮一階,看得出手正在拉它
            className={`w-full h-11 rounded accent-emerald-500 cursor-pointer hover:accent-emerald-400 active:accent-emerald-300 ${FOCUS_RING}`}
          />
        </div>

        {/* 出事才出現的提示 + 啟用鈕 + 鈕下一行提示 */}
        <div className="flex flex-col items-center gap-3 pt-2">
          {alerts.map((message) => (
            <p key={message} role="alert" className="text-center text-sm text-red-400">
              {message}
            </p>
          ))}

          {deviceMotion.needsUserGesture && !isEnabled && (
            <button
              type="button"
              onClick={allowOnTap}
              className={`min-h-11 px-5 py-2 text-base font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 active:bg-blue-700 ${FOCUS_RING}`}
            >
              點一下允許感測器
            </button>
          )}

          <ToggleButton
            isEnabled={isEnabled}
            isPressed={longPress.isPressed}
            progress={longPress.progress}
            onLongPressStart={longPress.start}
            onLongPressEnd={longPress.end}
            disabled={!deviceMotion.isSupported}
            onClick={null}
            pressedText={isReadyToStart ? '可以放開了' : null}
          />

          <p className="text-sm font-semibold text-gray-300">{hint}</p>
        </div>
      </div>
    </div>
  );
};

export default MotionDetector;
