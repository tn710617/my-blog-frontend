import {useIntl} from "react-intl";
import PhoneFrame from "../FlowDemo/parts/PhoneFrame";
import UsageGauge from "../FlowDemo/parts/UsageGauge";
import {PartLabel} from "../FlowDemo/parts/Part";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";

export function Label({x, y, name, text, size = 19, color, maxChars}) {
    const intl = useIntl()
    return <PartLabel x={x} y={y} size={size} color={color} maxChars={maxChars} text={text ?? intl.formatMessage({id: `demo.fortvax.prop.${name}`})}/>
}

export function RouteLine({from, to, color = "#94a3b8", dashed = false, ...rest}) {
    const dx = to[0] - from[0], dy = to[1] - from[1]
    const angle = Math.atan2(dy, dx) * 180 / Math.PI
    return <g {...rest}>
        <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={color} strokeWidth={3} strokeDasharray={dashed ? "6 5" : undefined}/>
        <path d="M -8 -5 L 0 0 L -8 5" fill="none" stroke={color} strokeWidth={3} transform={`translate(${to[0]},${to[1]}) rotate(${angle})`}/>
    </g>
}

export function WalletCard({x, y, w = 130, h = 85}) {
    return <g data-testid="fortvax-card">
        <rect x={x} y={y} width={w} height={h} rx={10} fill="#e0e7ff" stroke="#4f46e5" strokeWidth={3}/>
        <g data-testid="fortvax-private-key">
            <circle cx={x + w * .3} cy={y + h * .35} r={9} fill="none" stroke="#a16207" strokeWidth={5}/>
            <path d={`M ${x + w * .3 + 9} ${y + h * .35} h 29 v 9 m -10 -9 v 6`} fill="none" stroke="#a16207" strokeWidth={5}/>
            <Label x={x + w / 2} y={y + h * .8} name="private_key" size={17}/>
        </g>
        <Label x={x + w / 2} y={y + h + 24} name="wallet"/>
    </g>
}

export function WalletPhone({x, y, w = 100, h = 150, version, versionLabel, broken = false, compact = false}) {
    const bg = broken ? "#fef2f2" : "#ecfdf5"
    const accent = broken ? "#dc2626" : "#15803d"
    return <g data-testid="fortvax-phone" data-broken={broken ? "true" : "false"}>
        <PhoneFrame x={x} y={y} w={w} h={h}>{s => <>
            <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={8} fill={bg}/>
            <Label x={x + w / 2} y={s.y + 24} name="balance" size={compact ? 15 : 17} color={broken ? "#991b1b" : undefined}/>
            {broken ? (
                <g>
                    <circle cx={x + w / 2} cy={y + h * .33} r={11} fill="none" stroke="#dc2626" strokeWidth={3} strokeDasharray="18 10"/>
                    <text x={x + w / 2} y={y + h * .33 + 5} textAnchor="middle" fill="#dc2626" fontSize={14} fontWeight="bold">✕</text>
                </g>
            ) : (
                <path d={`M ${x + w * .22} ${y + h * .32} l 8 8 l 19 -20`} stroke="#16a34a" strokeWidth={4} fill="none"/>
            )}
            {!compact && <>
                <Label x={x + w / 2} y={y + h * .53} name="history" size={15}/>
                <rect x={x + w * .18} y={y + h * .58} width={w * .25} height={h * .14} rx={3} fill={broken ? "#fecaca" : "#bfdbfe"}/>
                <rect x={x + w * .53} y={y + h * .58} width={w * .25} height={h * .14} rx={3} fill={broken ? "#fecaca" : "#ddd6fe"}/>
                <Label x={x + w / 2} y={y + h * .69} name="nft" size={13}/>
            </>}
            <rect x={x + w * .15} y={y + h * .78} width={w * .7} height={h * .14} rx={5} fill={accent}/>
            <Label x={x + w / 2} y={y + h * .89} name="send" size={14} color="#ffffff"/>
        </>}</PhoneFrame>
        {(version || versionLabel) && <Label x={x + w / 2} y={y + h + 25} name={version} text={versionLabel}/>}
    </g>
}

export function Provider({x, y, letter, failed = false, active = true, failAt = 0, w = 120}) {
    const {reduced} = useDemoMotion()
    const color = failed ? '#dc2626' : active ? '#15803d' : '#64748b'
    return <g data-provider={letter} data-failed={failed}>
        <rect x={x - w / 2} y={y - 35} width={w} height={70} rx={10} fill={failed ? '#f1f5f9' : active ? '#dcfce7' : '#f8fafc'} stroke={color} strokeWidth={2.5}/>
        <path d={`M ${x - w * .25} ${y - 10} h ${w * .35} m ${-w * .35} 13 h ${w * .24}`} stroke={color} strokeWidth={5} strokeLinecap="round"/>
        {failed && <text x={x + w * .31} y={y + 8} fontSize={28} fill={color} style={animationStyle(reduced, 'demo-appear', {duration: .3, delay: failAt})}>✕</text>}
        <Label x={x} y={y + 60} name={`provider_${letter}`} size={18}/>
    </g>
}

export function Blockchain({x, y, small = false}) {
    const w = small ? 20 : 29
    return <g data-testid="fortvax-chain">
        <line x1={x - w * 2} y1={y} x2={x + w * 2} y2={y} stroke="#4f46e5" strokeWidth={4}/>
        {[-1, 0, 1].map(i => <rect key={i} x={x + i * w * 1.45 - w / 2} y={y - w / 2} width={w} height={w} rx={4} fill="#e0e7ff" stroke="#4f46e5" strokeWidth={2}/>)}
        <Label x={x} y={y + w / 2 + 27} name="chain" size={small ? 17 : 19}/>
    </g>
}

export function KeyBadge({x, y, number, usage, skipped, selected = false, added = false, full = false, gaugeFrom, gaugeAt = 0}) {
    const {reduced} = useDemoMotion()
    const fill = full ? '#fef2f2' : skipped ? '#fef3c7' : added ? '#dcfce7' : '#ecfdf5'
    const stroke = full ? '#dc2626' : skipped ? '#a16207' : '#15803d'
    return <g data-key={number} data-skipped={!!skipped} data-selected={selected} data-added={!!added} data-full={!!full}
              style={added ? animationStyle(reduced, 'demo-appear', {duration: .6, delay: .8}) : undefined}>
        <rect x={x - 32} y={y - 38} width={65} height={73} rx={8} fill={fill} stroke={stroke} strokeWidth={selected || added || full ? 4 : 2} strokeDasharray={added ? '6 3' : undefined}/>
        {selected && <text x={x + 22} y={y - 23} textAnchor="middle" fontSize={20} fill="#15803d">✓</text>}
        {full && <text x={x + 22} y={y - 23} textAnchor="middle" fontSize={18} fill="#dc2626" fontWeight="bold">✕</text>}
        <circle cx={x - 9} cy={y - 12} r={7} fill="none" stroke="#a16207" strokeWidth={3}/>
        <path d={`M ${x - 2} ${y - 12} h 18 v 6`} stroke="#a16207" strokeWidth={3} fill="none"/>
        <Label x={x} y={y + 21} text={`key ${number}`} size={17}/>
        <UsageGauge x={x + 36} y={y - 34} w={12} h={64} fill={usage} measure="used" from={gaugeFrom} at={gaugeAt} duration={.4}/>
        <Label x={x + 9} y={y + 60} name="usage" size={16}/>
    </g>
}

export function Cache({x, y, usedB = false, ledger = false, flash = false, labelSize = 18, w = 100, h = 64}) {
    const {reduced} = useDemoMotion()
    return <g data-testid="fortvax-cache">
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8} fill="#fef3c7" stroke="#a16207" strokeWidth={2.5}/>
        <path d={`M ${x - w * .42} ${y + 6} h ${w * .84} M ${x - 10} ${y + 18} h 20`} stroke="#a16207" strokeWidth={2.5}/>
        {usedB && <Label x={x} y={y - 6} name="using_b" size={16} color="#78350f"/>}
        {flash && <rect x={x - w / 2 - 5} y={y - h / 2 - 5} width={w + 10} height={h + 10} rx={11} fill="none" stroke="#16a34a" strokeWidth={4} style={animationStyle(reduced, 'fv-cache', {duration: 1.2, delay: 1.5})}/>}
        <Label x={x} y={y + h / 2 + 24} name={ledger ? "usage_ledger" : "cache"} size={labelSize}/>
    </g>
}

export function Machine({
    x, y, w = 96, h = 112, count = 3, failedContainer = -1, addedContainer = -1,
    down = false, added = false, hideLabel = false, labelSize = 17,
}) {
    const {reduced} = useDemoMotion()
    const slotH = (h * .72) / Math.max(count, 2)
    const startY = y - h * .38
    return <g data-testid="fortvax-machine" style={added ? animationStyle(reduced, 'demo-appear', {duration: .5, delay: 2.2}) : undefined}>
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={8}
              fill={down ? '#fef2f2' : added ? '#ecfdf5' : '#eef2ff'}
              stroke={down ? '#dc2626' : added ? '#15803d' : '#4f46e5'}
              strokeWidth={down || added ? 3.5 : 2.5}
              strokeDasharray={added ? '6 4' : undefined}/>
        {down ? (
            <g>
                <rect x={x - w * .34} y={y - h * .24} width={w * .68} height={h * .48} rx={6} fill="#fee2e2" stroke="#dc2626" strokeWidth={2}/>
                <text x={x} y={y + 11} textAnchor="middle" fill="#dc2626" fontSize={32} fontWeight="bold">✕</text>
            </g>
        ) : Array.from({length: count}, (_, i) => {
            const isFailed = failedContainer === i
            const isAdded = addedContainer === i
            const boxY = startY + i * slotH
            const boxH = slotH * .76
            return <g key={i} data-failed-container={isFailed ? 'true' : undefined}
                      style={isAdded ? animationStyle(reduced, 'demo-appear', {duration: .5, delay: 1.1}) : undefined}>
                <rect x={x - w * .38} y={boxY} width={w * .76} height={boxH} rx={4}
                      fill={isFailed ? '#cbd5e1' : isAdded ? '#dcfce7' : '#c7d2fe'}
                      stroke={isFailed ? '#64748b' : isAdded ? '#15803d' : '#6366f1'}
                      strokeWidth={isAdded ? 2.5 : 1.5}/>
                <text x={x} y={boxY + boxH * .72} textAnchor="middle"
                      fill={isFailed ? '#dc2626' : '#15803d'} fontSize={15} fontWeight="bold">
                    {isFailed ? '✕' : '✓'}
                </text>
            </g>
        })}
        {!hideLabel && <Label x={x} y={y + h / 2 + 22} name="machine" size={labelSize}/>}
    </g>
}

export function LoadBalancer({x, y, labelSize = 18}) {
    return <g data-testid="fortvax-load-balancer">
        <path d={`M ${x - 38} ${y - 18} H ${x + 38} L ${x + 14} ${y + 2} v 18 h -28 v -18 Z`} fill="#dbeafe" stroke="#2563eb" strokeWidth={3}/>
        <Label x={x} y={y + 44} name="lb" size={labelSize}/>
    </g>
}

export function HealthLight({x, y, layer, status = 'ok', delay = 0, staticMode = false, r = 13}) {
    const {reduced} = useDemoMotion()
    const ok = status === 'ok'
    return <g data-health-layer={layer} data-status={status}
              style={staticMode ? undefined : animationStyle(reduced, 'demo-appear', {duration: .35, delay})}>
        <circle cx={x} cy={y} r={r} fill={ok ? '#15803d' : '#dc2626'} stroke="#ffffff" strokeWidth={2.5}/>
        <text x={x} y={y + 5} textAnchor="middle" fill="#ffffff" fontSize={14} fontWeight="bold">{ok ? '✓' : '✕'}</text>
    </g>
}

export function Firewall({x, y, labelX = x, labelY = y + 48, labelSize = 17}) {
    return <g data-testid="fortvax-firewall">
        <path d={`M ${x - 16} ${y + 22} V ${y - 20} Q ${x} ${y - 38} ${x + 16} ${y - 20} V ${y + 22} Z`} fill="#fef3c7" stroke="#a16207" strokeWidth={3}/>
        <path d={`M ${x - 8} ${y} l 6 6 l 11 -15`} stroke="#15803d" strokeWidth={3} fill="none"/>
        <Label x={labelX} y={labelY} name="firewall" size={labelSize}/>
    </g>
}

export function Stranger({x, y, labelSize = 17}) {
    return <g data-testid="fortvax-stranger">
        <circle cx={x} cy={y - 17} r={13} fill="#cbd5e1"/>
        <path d={`M ${x - 24} ${y - 25} h 48 m -39 0 v -15 h 28 v 15 M ${x - 18} ${y + 28} v -23 q 18 -15 36 0 v 23`} fill="#475569" stroke="#475569" strokeWidth={5}/>
        <Label x={x} y={y + 52} name="stranger" size={labelSize}/>
    </g>
}

export function FeatureAlternatives({x, y, w, h, children}) {
    const intl = useIntl()
    const title = intl.formatMessage({id: "demo.fortvax.prop.lookup"})
    return <g role="group" aria-label={title}>
        <rect x={x} y={y} width={w} height={h} rx={12} fill="#f8fafc" stroke="#64748b" strokeWidth={2}/>
        <Label x={x + w / 2} y={y + 26} text={title} size={18}/>
        {children}
    </g>
}

// 輪 key 情境裡挑 key 的是實作「查餘額」,不是後端(決策 42ve4-1 第 2 點)。
export function ImplBox({x, y, w, h, broken = false, tall = false}) {
    const intl = useIntl()
    const text = intl.formatMessage({id: "demo.fortvax.prop.lookup"})
    const twoLines = tall && text.length > 10
    return <g data-testid="fortvax-impl" data-impl-state={broken ? "broken" : "ok"}>
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={10} fill={broken ? "#fef2f2" : "#eef2ff"} stroke={broken ? "#dc2626" : "#4f46e5"} strokeWidth={3}/>
        <PartLabel x={x} y={twoLines ? y - 4 : y + 6} size={tall ? 15 : 18} maxChars={twoLines ? 10 : undefined} color={broken ? "#991b1b" : undefined} text={text}/>
    </g>
}

// 快取裡的用量帳:一把 key 一列、各一根用量條(決策 42ve4-1 第 3、4 點)。
export function LedgerFrame({x, y, w, h, small = false}) {
    const intl = useIntl()
    const cache = intl.formatMessage({id: "demo.fortvax.prop.cache"})
    const pillW = cache.length * (small ? 9 : 10) + 18
    return <g data-testid="fortvax-ledger">
        <rect x={x} y={y} width={w} height={h} rx={10} fill="#fffbeb" stroke="#a16207" strokeWidth={2.5}/>
        <rect x={x + 8} y={y + 6} width={pillW} height={small ? 18 : 22} rx={9} fill="#fef3c7" stroke="#a16207" strokeWidth={1.5}/>
        <PartLabel x={x + 8 + pillW / 2} y={y + (small ? 19 : 22)} size={small ? 12 : 14} color="#78350f" text={cache}/>
        <PartLabel x={x + pillW + 16} y={y + (small ? 20 : 23)} size={small ? 14 : 16} anchor="start" text={intl.formatMessage({id: "demo.fortvax.prop.usage_ledger"})}/>
    </g>
}

const LEDGER_TONE = {
    ok: {bg: "#f0fdf4", bar: "#22c55e", text: "#15803d"},
    warn: {bg: "#fef3c7", bar: "#f59e0b", text: "#a16207"},
    full: {bg: "#fee2e2", bar: "#dc2626", text: "#dc2626"},
    pick: {bg: "#dcfce7", bar: "#22c55e", text: "#15803d"},
}

export function LedgerRow({x, y, w, h, number, usage, tone = "ok", tag, small = false}) {
    const intl = useIntl()
    const t = LEDGER_TONE[tone]
    const barX = x + (small ? 50 : 60)
    const barW = w - (small ? 104 : 120)
    return <g data-testid="fortvax-ledger-row" data-ledger-key={number} data-tone={tone}>
        <rect x={x + 4} y={y + 2} width={w - 8} height={h - 4} rx={5} fill={t.bg} stroke={tone === "pick" ? "#15803d" : "none"} strokeWidth={2}/>
        <PartLabel x={x + 10} y={y + h / 2 + 5} size={small ? 13 : 15} anchor="start" text={`key ${number}`}/>
        <rect x={barX} y={y + h / 2 - 5} width={barW} height={10} rx={5} fill="#ffffff" stroke="#9ca3af" strokeWidth={1}/>
        <rect x={barX} y={y + h / 2 - 5} width={barW * usage} height={10} rx={5} fill={t.bar}/>
        {tag && <PartLabel x={barX + barW + 6} y={y + h / 2 + 5} size={small ? 13 : 15} anchor="start" color={t.text} text={intl.formatMessage({id: `demo.fortvax.prop.${tag}`})}/>}
    </g>
}

// 「滿」:紅色滿格 +「滿」字;「歸零」:繞圈箭頭 +「0」(決策 42ve4-1 第 4 點)。
export function StatusBadge({x, y, kind, size = 15}) {
    const intl = useIntl()
    const full = kind === "full"
    const color = full ? "#dc2626" : "#15803d"
    return <g data-testid={`fortvax-badge-${kind}`}>
        {full ? <g>
            <rect x={x - 22} y={y - 11} width={14} height={22} rx={3} fill="#ffffff" stroke={color} strokeWidth={2}/>
            <rect x={x - 19.5} y={y - 8.5} width={9} height={17} rx={1.5} fill={color}/>
        </g> : <g>
            <path d={`M ${x - 7} ${y - 3} A 9 9 0 1 1 ${x - 13} ${y - 8}`} fill="none" stroke={color} strokeWidth={2.5}/>
            <path d={`M ${x - 18} ${y - 10} l 6 -2 l -1 6`} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round"/>
            <text x={x - 15} y={y + 5} textAnchor="middle" fontSize={11} fontWeight="bold" fill={color}>0</text>
        </g>}
        <PartLabel x={x - 2} y={y + 5} size={size} anchor="start" color={color} text={intl.formatMessage({id: `demo.fortvax.prop.${full ? "full" : "reset"}`})}/>
    </g>
}
