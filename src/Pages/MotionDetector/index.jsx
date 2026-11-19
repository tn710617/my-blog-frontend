import { useState, useCallback, useRef } from 'react';
import useDeviceMotion from './hooks/useDeviceMotion';
import useLongPress from './hooks/useLongPress';
import useAudioGenerator from './hooks/useAudioGenerator';
import {
  vibrateShort,
  vibrateDouble,
  vibrateProgress
} from './utils/deviceVibration';

import ToggleButton from './components/ToggleButton';
import MotionDisplay from './components/MotionDisplay';

/**
 * Motion Detector 主頁面
 * 檢測手機震動強度並播放對應音頻
 */
const MotionDetector = () => {
  const [isEnabled, setIsEnabled] = useState(false);
  const [lastLevel, setLastLevel] = useState(0);
  const [sensitivity, setSensitivity] = useState(1);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const isDev = import.meta.env.DEV;

  // 音頻播放 Hook（提前定義，以便在回調中使用）
  const audioGenerator = useAudioGenerator();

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

  const clampSensitivity = (value) => Math.min(5, Math.max(0.5, Number(value.toFixed(2))));

  const adjustSensitivity = (delta) => {
    setSensitivity((prev) => clampSensitivity(prev + delta));
  };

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

  const canEnable = deviceMotion.isSupported && deviceMotion.permissionStatus === 'granted';

  return (
    <div className="w-full h-screen flex flex-col items-center bg-white overflow-hidden mobile-container">
      {/* 標題 */}
      <div className="pt-8 pb-4">
        <h1 className="text-3xl font-bold text-gray-800">
          運動檢測器
        </h1>
      </div>

      {/* 描述 */}
      <div className="px-6 pb-4">
        <p className="text-gray-600 text-center text-sm max-w-xs">
          將手機平放在床上，系統將檢測震動強度（1-3級）並播放相應的音效
        </p>
      </div>

      {/* 內容區域 */}
      <div className="w-full px-6 flex-1 flex flex-col gap-4 overflow-y-auto">
        {/* 錯誤信息 */}
        {deviceMotion.error && (
          <div className="p-4 bg-red-100 border border-red-400 rounded-lg">
            <p className="text-red-800 text-sm">{deviceMotion.error}</p>
          </div>
        )}

        {/* 設備支援性檢查 */}
        {!deviceMotion.isSupported && (
          <div className="p-4 bg-red-100 border border-red-400 rounded-lg">
            <p className="text-red-800 text-center font-semibold mb-1">
              ✗ 您的設備不支援此功能
            </p>
            <p className="text-red-700 text-sm">
              需要支援 DeviceMotionEvent 的現代瀏覽器和加速度感測器
            </p>
          </div>
        )}

        {/* 權限已授予提示 */}
        {deviceMotion.permissionStatus === 'granted' && !isEnabled && (
          <div className="p-4 bg-green-100 border border-green-400 rounded-lg">
            <p className="text-green-800 text-center font-semibold">
             ✓ 已授予權限，按住下方按鈕 3 秒後放開開始使用
           </p>
         </div>
       )}

        {/* 靈敏度調整 */}
        <div className="p-4 bg-gray-100 border border-gray-300 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-semibold text-gray-800">震動靈敏度</p>
              <p className="text-xs text-gray-600">
                倍率 {deviceMotion.debugInfo.sensitivity ? `${deviceMotion.debugInfo.sensitivity}%` : `${Math.round(sensitivity * 100)}%`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustSensitivity(-0.05)}
                className="px-2 py-1 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded"
              >
                −5%
              </button>
              <button
                type="button"
                onClick={() => adjustSensitivity(0.05)}
                className="px-2 py-1 text-xs font-semibold text-gray-700 bg-white border border-gray-300 rounded"
              >
                +5%
              </button>
              <button
                type="button"
                onClick={() => setSensitivity(1)}
                className="text-xs text-blue-600 underline"
              >
                重置
              </button>
            </div>
          </div>
          <input
            type="range"
            min="0.5"
            max="5"
            step="0.05"
            value={sensitivity}
            onChange={(event) => setSensitivity(Number(event.target.value))}
            className="w-full accent-blue-500"
          />
          <div className="mt-3 text-xs text-gray-600 space-y-1">
            <p>正規化升級閾值：1→2 {deviceMotion.debugInfo.normalizedUp2 ?? '-'} / 2→3 {deviceMotion.debugInfo.normalizedUp3 ?? '-'}</p>
            <p>降級閾值：3→2 {deviceMotion.debugInfo.normalizedDown3 ?? '-'} / 2→1 {deviceMotion.debugInfo.normalizedDown2 ?? '-'}</p>
            <p>向右拖曳 → 更敏感；向左拖曳 → 更耐震（倍率 0.5x-5x）</p>
          </div>
        </div>

        {/* 強度顯示區域（啟用時） */}
        {(isEnabled || !canEnable) && (
          <div className="flex flex-col items-center gap-4">
            <MotionDisplay level={deviceMotion.level ?? lastLevel} isVisible={true} />
            <div className="w-full">
              <button
                type="button"
                onClick={() => setIsInfoOpen((prev) => !prev)}
                className="w-full mb-2 px-4 py-2 text-sm font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded"
              >
                {isInfoOpen ? '隱藏震動資訊' : '顯示震動資訊'}
              </button>
              {isInfoOpen && (
                <div className="w-full p-4 bg-blue-100 border border-blue-400 rounded-lg">
                  <p className="text-blue-800 text-center font-semibold mb-3">
                    ✓ 正在監聽震動...
                  </p>
                  <div className="bg-white rounded p-3 text-xs font-mono text-gray-700 space-y-1">
                    <p className={deviceMotion.isListening ? 'text-green-600' : 'text-red-600'}>
                      監聽狀態: {deviceMotion.isListening ? '✓ ON' : '✗ OFF'}
                    </p>
                    <p>權限: {deviceMotion.permissionStatus}</p>
                    <p>支援: {deviceMotion.isSupported ? '✓' : '✗'}</p>
                    <p>事件計數: {deviceMotion.debugInfo.eventCount}</p>
                    <p>最後合加速度: {deviceMotion.debugInfo.lastMagnitude || '-'}</p>
                    <p>最後差值: {deviceMotion.debugInfo.lastDiff || '-'}</p>
                    <p>旋轉能量: {deviceMotion.debugInfo.lastRotation || '-'}</p>
                    <p>平均值: {deviceMotion.debugInfo.mean || '-'}</p>
                    <p>標準差: {deviceMotion.debugInfo.std || '-'}</p>
                    <p>強度: {deviceMotion.debugInfo.intensity || '-'}</p>
                    <p>調整後強度: {deviceMotion.debugInfo.boostedIntensity || '-'}</p>
                    <p>正規化: {deviceMotion.debugInfo.normalized || '-'}</p>
                    <p>平滑後: {deviceMotion.debugInfo.smooth || '-'}</p>
                    <p>基準/σ: {deviceMotion.debugInfo.baseline || '-'} / {deviceMotion.debugInfo.sigma || '-'}</p>
                    <p>靈敏度: {deviceMotion.debugInfo.sensitivity || `${Math.round(sensitivity * 100)}%`}</p>
                    {(deviceMotion.debugInfo.normalizedUp1 || deviceMotion.debugInfo.normalizedUp2) && (
                      <p>升級閾值：1→2 {deviceMotion.debugInfo.normalizedUp2} / 2→3 {deviceMotion.debugInfo.normalizedUp3}</p>
                    )}
                    {(deviceMotion.debugInfo.normalizedDown1 || deviceMotion.debugInfo.normalizedDown2) && (
                      <p>降級閾值：3→2 {deviceMotion.debugInfo.normalizedDown3} / 2→1 {deviceMotion.debugInfo.normalizedDown2}</p>
                    )}
                    <p>音效狀態: {
                      audioGenerator.isReady ? '已就緒' : (audioGenerator.isLoading ? '載入中' : '尚未就緒')
                    }</p>
                  </div>
                  {!audioGenerator.isReady && (
                    <p className="mt-3 text-xs text-blue-700">
                      音效載入中...
                    </p>
                  )}
                  {audioGenerator.error && (
                    <p className="mt-3 text-xs text-red-600">
                      音效載入失敗：{audioGenerator.error}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {isDev && audioGenerator.isReady && (
          <div className="p-4 bg-purple-100 border border-purple-400 rounded-lg">
            <p className="text-purple-800 text-sm font-semibold mb-3">
              開發測試：手動播放音效
            </p>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {[1, 2, 3].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => audioGenerator.play(lvl)}
                  className="px-3 py-2 text-sm font-semibold text-white bg-purple-500 rounded hover:bg-purple-600 active:bg-purple-700"
                >
                  播放等級 {lvl}
                </button>
              ))}
            </div>
            <button
              onClick={() => audioGenerator.stop()}
              className="w-full px-3 py-2 text-sm font-semibold text-purple-700 bg-white border border-purple-400 rounded hover:bg-purple-50"
            >
              停止播放
            </button>
          </div>
        )}

        {/* 按鈕區域與提示 */}
        <div className="flex flex-col items-center gap-4 pb-8">
          {deviceMotion.needsUserGesture && !isEnabled && (
            <button
              type="button"
              onClick={allowOnTap}
              className="px-6 py-3 text-base font-semibold text-white bg-blue-500 rounded-lg shadow hover:bg-blue-600 active:bg-blue-700"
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

          <p className="text-gray-600 text-sm font-semibold">
            {isReadyToStart
              ? '可以放開了'
              : isEnabled
                ? longPress.isPressed
                  ? `按住停用 (${Math.round(longPress.progress)}%)`
                  : '長按按鈕 3 秒停用'
                : longPress.isComplete
                  ? '已停用，可以放開了'
                  : longPress.isPressed
                    ? `按住中… (${Math.round(longPress.progress)}%)`
                    : '按滿 3 秒後放開以啟動'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default MotionDetector;
