/**
 * MotionDisplay 元件
 * 大號強度數字與一字描述;level 為 null 表示沒在偵測
 */

const LEVELS = {
  0: { color: 'text-gray-400', label: '靜止' },
  1: { color: 'text-emerald-400', label: '輕度' },
  2: { color: 'text-amber-400', label: '中度' },
  3: { color: 'text-red-400', label: '強度' }
};

const IDLE = { color: 'text-gray-600', label: '未檢測' };

const MotionDisplay = ({ level = null }) => {
  const { color, label } = LEVELS[level] ?? IDLE;

  return (
    <div role="status" aria-label="強度" className="flex flex-col items-center select-none">
      {/* 字級跟著螢幕高度縮,矮的手機也放得下(票 28vsz:一屏放下) */}
      <div
        className={`font-bold leading-none tabular-nums transition-colors duration-300 ${color}`}
        style={{ fontSize: 'min(9rem, 22vh)' }}
      >
        {LEVELS[level] ? level : '-'}
      </div>
      <div className={`mt-2 text-lg font-semibold transition-colors duration-300 ${color}`}>
        {label}
      </div>
    </div>
  );
};

export default MotionDisplay;
