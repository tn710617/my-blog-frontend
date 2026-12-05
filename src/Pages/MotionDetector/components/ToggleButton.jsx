/**
 * ToggleButton 元件
 * 啟用/禁用切換按鈕，支持長按進度
 */

const ToggleButton = ({
  isEnabled = false,
  isPressed = false,
  progress = 0,
  onLongPressStart = null,
  onLongPressEnd = null,
  disabled = false,
  onClick = null,
  // 按住時進度條下方那一行要顯示的字;沒給就顯示百分比(票 26vsz:按滿時給「可以放開了」)
  pressedText = null
}) => {
  const handleMouseDown = (e) => {
    if (!disabled && onLongPressStart) {
      onLongPressStart(e);
    }
  };

  const handleMouseUp = (e) => {
    if (!disabled && onLongPressEnd) {
      onLongPressEnd(e);
    }
  };

  const handleTouchStart = (e) => {
    if (!disabled && onLongPressStart) {
      onLongPressStart(e);
    }
  };

  const handleTouchEnd = (e) => {
    if (!disabled && onLongPressEnd) {
      onLongPressEnd(e);
    }
  };

  // 深色底(票 28vsz):啟用綠、停用紅,不用純白字以免暗房刺眼
  // 滑鼠移上亮一階(只在有滑鼠的裝置生效,tailwind.config.js);停用時(disabled:)不變色
  const bgColor = isEnabled
    ? 'bg-red-600 hover:bg-red-500 active:bg-red-700 disabled:hover:bg-red-600'
    : 'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 disabled:hover:bg-emerald-600';
  const textColor = isEnabled ? 'text-red-400' : 'text-emerald-400';

  return (
    <div className="relative flex flex-col items-center gap-2">
      {/* 主按鈕 */}
      <button
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onClick={onClick}
        disabled={disabled}
        // 長按 3 秒時不跳出 iOS 的長按選單(票 26vsz:啟動在放開手指那一刻)
        style={{ WebkitTouchCallout: 'none' }}
        className={`
          w-24 h-24 rounded-full flex items-center justify-center
          text-gray-50 font-bold text-lg
          transition-all duration-200
          ${bgColor}
          ${isPressed ? 'scale-95 shadow-lg' : 'shadow-md'}
          ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer active:scale-95'}
          select-none
          focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gray-200
        `}
      >
        {isEnabled ? '停用' : '啟用'}
      </button>

      {/* 進度條與進度文字(長按時顯示);高度先留好,按下去時按鈕與下面的提示字不會跳動 */}
      <div className="h-8 flex flex-col items-center justify-center gap-1">
        {isPressed && (
          <>
            <div className="relative w-32 h-1 bg-gray-700 rounded-full overflow-hidden">
              <div
                className={`
                  h-full rounded-full transition-all duration-75
                  ${progress < 33 ? 'bg-emerald-500' : progress < 66 ? 'bg-amber-500' : 'bg-red-500'}
                `}
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className={`text-sm font-semibold ${textColor}`}>
              {pressedText ?? `${Math.round(progress)}%`}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ToggleButton;
