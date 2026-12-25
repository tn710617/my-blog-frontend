import {useIntl} from "react-intl";
import PhoneFrame from "../FlowDemo/parts/PhoneFrame";
import UsageGauge from "../FlowDemo/parts/UsageGauge";
import {PartLabel} from "../FlowDemo/parts/Part";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";

export function Label({x, y, name, text, size = 19, color, maxChars}) {
    const intl = useIntl()
    return <PartLabel x={x} y={y} size={size} color={color} maxChars={maxChars} text={text ?? intl.formatMessage({id: `demo.fortvax.prop.${name}`})}/>
}

export function RouteLine({from, to, color = "#94a3b8", dashed = false}) {
    const dx = to[0] - from[0], dy = to[1] - from[1]
    const angle = Math.atan2(dy, dx) * 180 / Math.PI
    return <g>
        <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={color} strokeWidth={3} strokeDasharray={dashed ? "6 5" : undefined}/>
        <path d="M -8 -5 L 0 0 L -8 5" fill="none" stroke={color} strokeWidth={3} transform={`translate(${to[0]},${to[1]}) rotate(${angle})`}/>
    </g>
}

export function WalletCard({x, y, w = 130, h = 85}) {
    return <g data-testid="fortvax-card">
        <rect x={x} y={y} width={w} height={h} rx={10} fill="#e0e7ff" stroke="#4f46e5" strokeWidth={3}/>
        <g data-testid="fortvax-private-key">
            <circle cx={x + w * .3} cy={y + h * .35} r={9} fill="none" stroke="#a16207" strokeWidth={5}/>
            <path d={`M ${x+w*.3+9} ${y+h*.35} h 29 v 9 m -10 -9 v 6`} fill="none" stroke="#a16207" strokeWidth={5}/>
            <Label x={x+w/2} y={y+h*.8} name="private_key" size={17}/>
        </g>
        <Label x={x+w/2} y={y+h+24} name="wallet"/>
    </g>
}

export function WalletPhone({x, y, w = 100, h = 150, version, compact = false}) {
    return <g data-testid="fortvax-phone">
        <PhoneFrame x={x} y={y} w={w} h={h}>{s => <>
            <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={8} fill="#ecfdf5"/>
            <Label x={x+w/2} y={s.y+24} name="balance" size={compact ? 15 : 17}/>
            <path d={`M ${x+w*.22} ${y+h*.32} l 8 8 l 19 -20`} stroke="#16a34a" strokeWidth={4} fill="none"/>
            {!compact && <>
                <Label x={x+w/2} y={y+h*.53} name="history" size={15}/>
                <rect x={x+w*.18} y={y+h*.58} width={w*.25} height={h*.14} rx={3} fill="#bfdbfe"/>
                <rect x={x+w*.53} y={y+h*.58} width={w*.25} height={h*.14} rx={3} fill="#ddd6fe"/>
                <Label x={x+w/2} y={y+h*.69} name="nft" size={13}/>
            </>}
            <rect x={x+w*.15} y={y+h*.78} width={w*.7} height={h*.14} rx={5} fill="#15803d"/>
            <Label x={x+w/2} y={y+h*.89} name="send" size={14} color="#ffffff"/>
        </>}</PhoneFrame>
        {version && <Label x={x+w/2} y={y+h+25} name={version}/>}
    </g>
}

export function Provider({x, y, letter, failed = false, active = true, failAt = 0}) {
    const {reduced} = useDemoMotion()
    const color = failed ? '#dc2626' : active ? '#15803d' : '#64748b'
    return <g data-provider={letter} data-failed={failed}>
        <rect x={x-60} y={y-35} width={120} height={70} rx={10} fill={failed ? '#f1f5f9' : active ? '#dcfce7' : '#f8fafc'} stroke={color} strokeWidth={2.5}/>
        <path d={`M ${x-30} ${y-10} h 42 m -42 13 h 28`} stroke={color} strokeWidth={5} strokeLinecap="round"/>
        {failed && <text x={x+38} y={y+8} fontSize={28} fill={color} style={animationStyle(reduced,'demo-appear',{duration:.3,delay:failAt})}>✕</text>}
        <Label x={x} y={y+60} name={`provider_${letter}`} size={18}/>
    </g>
}

export function Blockchain({x, y, small = false}) {
    const w = small ? 20 : 29
    return <g data-testid="fortvax-chain">
        <line x1={x-w*2} y1={y} x2={x+w*2} y2={y} stroke="#4f46e5" strokeWidth={4}/>
        {[-1,0,1].map(i => <rect key={i} x={x+i*w*1.45-w/2} y={y-w/2} width={w} height={w} rx={4} fill="#e0e7ff" stroke="#4f46e5" strokeWidth={2}/>)}
        <Label x={x} y={y+w/2+27} name="chain" size={small ? 17 : 19}/>
    </g>
}

export function KeyBadge({x, y, number, usage, skipped, selected = false}) {
    return <g data-key={number} data-skipped={!!skipped} data-selected={selected}>
        <rect x={x-32} y={y-38} width={65} height={73} rx={8} fill={skipped ? '#fef3c7' : '#ecfdf5'} stroke={skipped ? '#a16207' : '#15803d'} strokeWidth={selected ? 5 : 2}/>
        {selected && <text x={x+22} y={y-23} textAnchor="middle" fontSize={20} fill="#15803d">✓</text>}
        <circle cx={x-9} cy={y-12} r={7} fill="none" stroke="#a16207" strokeWidth={3}/>
        <path d={`M ${x-2} ${y-12} h 18 v 6`} stroke="#a16207" strokeWidth={3} fill="none"/>
        <Label x={x} y={y+21} text={`key ${number}`} size={17}/>
        <UsageGauge x={x+36} y={y-34} w={12} h={64} fill={usage} measure="used"/>
        <Label x={x+9} y={y+60} name="usage" size={16}/>
    </g>
}

export function Cache({x, y, usedB = false, ledger = false, labelSize = 18}) {
    return <g data-testid="fortvax-cache">
        <rect x={x-47} y={y-30} width={94} height={60} rx={7} fill="#fef3c7" stroke="#a16207" strokeWidth={2.5}/>
        <path d={`M ${x-40} ${y-6} h 80 M ${x-10} ${y+7} h 20`} stroke="#a16207" strokeWidth={3}/>
        {usedB && <Label x={x} y={y-12} name="using_b" size={20} color="#78350f"/>}
        <Label x={x} y={y+56} name={ledger ? "usage_ledger" : "cache"} size={labelSize}/>
    </g>
}

export function Machine({x, y, w = 96, h = 120, failedContainer = false, labelSize = 17}) {
    return <g data-testid="fortvax-machine">
        <rect x={x-w/2} y={y-h/2} width={w} height={h} rx={8} fill="#eef2ff" stroke="#4f46e5" strokeWidth={2.5}/>
        {[0,1,2].map(i => <g key={i}>
            <rect x={x-w*.38} y={y-h*.37+i*h*.25} width={w*.76} height={h*.19} rx={3} fill={failedContainer && i===1 ? '#cbd5e1' : '#c7d2fe'} stroke={failedContainer && i===1 ? '#64748b' : '#6366f1'}/>
            <text x={x} y={y-h*.23+i*h*.25} textAnchor="middle" fill={failedContainer && i===1 ? '#dc2626' : '#15803d'} fontSize={17}>{failedContainer && i===1 ? '✕' : '✓'}</text>
        </g>)}
        <Label x={x} y={y+h/2+24} name="machine" size={labelSize}/>
    </g>
}

export function LoadBalancer({x, y, labelSize = 18}) {
    return <g data-testid="fortvax-load-balancer">
        <path d={`M ${x-40} ${y-20} H ${x+40} L ${x+15} ${y+2} v 20 h -30 v -20 Z`} fill="#dbeafe" stroke="#2563eb" strokeWidth={3}/>
        <Label x={x} y={y+48} name="lb" size={labelSize}/>
    </g>
}

export function HealthCheck({x, y, hideLabel = false}) {
    return <g data-testid="fortvax-health-check">
        <circle cx={x} cy={y} r={16} fill="#ffffff" stroke="#0f766e" strokeWidth={5}/>
        <path d={`M ${x+13} ${y+13} l 15 15 M ${x-8} ${y} l 6 6 l 12 -14`} stroke="#0f766e" strokeWidth={4} fill="none"/>
        {!hideLabel && <Label x={x+7} y={y+52} name="patrol" size={17}/>}
    </g>
}

export function Firewall({x, y, labelX = x, labelY = y+50, labelSize = 17}) {
    return <g data-testid="fortvax-firewall">
        <path d={`M ${x-17} ${y+25} V ${y-22} Q ${x} ${y-42} ${x+17} ${y-22} V ${y+25} Z`} fill="#fef3c7" stroke="#a16207" strokeWidth={3}/>
        <path d={`M ${x-9} ${y} l 7 7 l 12 -17`} stroke="#15803d" strokeWidth={3} fill="none"/>
        <Label x={labelX} y={labelY} name="firewall" size={labelSize}/>
    </g>
}

export function Stranger({x, y}) {
    return <g data-testid="fortvax-stranger">
        <circle cx={x} cy={y-17} r={13} fill="#cbd5e1"/>
        <path d={`M ${x-24} ${y-25} h 48 m -39 0 v -15 h 28 v 15 M ${x-18} ${y+28} v -23 q 18 -15 36 0 v 23`} fill="#475569" stroke="#475569" strokeWidth={5}/>
        <Label x={x} y={y+52} name="stranger" size={17}/>
    </g>
}

export function FeatureAlternatives({x,y,w,h,children}) {
    const intl = useIntl()
    const title = intl.formatMessage({id: "demo.fortvax.prop.lookup"})
    return <g role="group" aria-label={title}>
        <rect x={x} y={y} width={w} height={h} rx={12} fill="#f8fafc" stroke="#64748b" strokeWidth={2}/>
        <Label x={x+w/2} y={y+26} text={title} size={18}/>
        {children}
    </g>
}
