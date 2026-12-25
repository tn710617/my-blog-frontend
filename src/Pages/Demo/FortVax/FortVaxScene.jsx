import Part from "../FlowDemo/parts/Part";
import PersonWithPhone from "../FlowDemo/parts/PersonWithPhone";
import Server from "../FlowDemo/parts/Server";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import {Blockchain, Cache, FeatureAlternatives, KeyBadge, Label, Provider, RouteLine, WalletCard, WalletPhone} from "./fortvaxProps";
import ArchitectureScene from "./ArchitectureScene";
import "./fortvaxMotion.css";

export default function FortVaxScene({step, orientation}) {
    const tall = orientation === "tall"
    const {reduced} = useDemoMotion()
    const appear = at => animationStyle(reduced, "demo-appear", {duration: .4, delay: at})
    const dots = (from, to, delay, color = "#f59e0b", shape = "dot") => <FlowDots paths={[{from, to}]} delay={delay} duration={.8} loop={false} color={color} shape={shape} r={6}/>
    const backend = (x, y, w = 94, h = 102) => <g><Server cx={x} cy={y} w={w} h={h}/><Label x={x} y={y + h / 2 + 27} name="backend"/></g>

    if (step.id === "K1" || step.id === "A1") {
        const focusBackend = step.id === "A1"
        const phone = tall ? [94, 22] : [168, 110]
        const card = tall ? [282, 47] : [135, 340]
        const server = tall ? [220, 249] : [452, 250]
        const providers = tall ? [[80, 380], [220, 380], [360, 380]] : [[704, 140], [704, 285], [704, 430]]
        const chain = tall ? [220, 480] : [885, 285]
        const cardTarget = tall ? [card[0], card[1] + 42] : [card[0] + 65, card[1] + 42]
        const fromPhone = tall ? [phone[0] + 100, phone[1] + 95] : [phone[0] + 50, phone[1] + 135]
        const signedFrom = tall ? [card[0] + 45, card[1] + 85] : [270, 377]
        const toBackend = tall ? [220, 194] : [400, 250]
        const spot = (anim, endOn, id, children) => (
            <Part id={id} state={reduced ? (endOn ? 'on' : 'dim') : 'on'}>
                <g data-spotlight={anim} data-final-state={endOn ? 'on' : 'dim'} style={animationStyle(reduced, anim, {duration: 6.4, delay: 0})}>
                    {children}
                </g>
            </Part>
        )
        return <g>
            <RouteLine from={fromPhone} to={cardTarget}/>
            <RouteLine from={signedFrom} to={toBackend}/>
            <RouteLine from={tall ? [220, 300] : [500, 250]} to={tall ? [80, 340] : [640, 140]}/>
            <RouteLine from={tall ? [80, 415] : [770, 140]} to={tall ? [200, 463] : [858, 270]}/>
            {spot('fv-spot-user', false, 'user', <>
                <PersonWithPhone cx={tall ? 45 : 75} cy={tall ? 85 : 180} s={tall ? 65 : 125}/>
                <Label x={tall ? 45 : 75} y={tall ? 145 : 280} name="user" size={18}/>
            </>)}
            {spot(focusBackend ? 'fv-spot-phone-end-dim' : 'fv-spot-phone-end-on', !focusBackend, 'phone', <WalletPhone x={phone[0]} y={phone[1]} w={100} h={150}/>)}
            {spot('fv-spot-card', false, 'card', <WalletCard x={card[0]} y={card[1]}/>)}
            <g data-testid="fortvax-pairing" style={reduced ? {opacity: .28} : animationStyle(reduced, 'fv-spot-user', {duration: 6.4, delay: 0})}>
                {[0, 1, 2].map(i => <path key={i} d={tall ? `M ${216 + i * 12} ${60 - i * 4} q 12 18 0 36` : `M ${205 + i * 12} ${302 - i * 7} q 14 16 0 30`} fill="none" stroke="#0f766e" strokeWidth={3} style={animationStyle(reduced, 'fv-pair', {duration: 1, delay: i * .15})}/>)}
                <Label x={tall ? 236 : 176} y={tall ? 42 : 300} name="pair" size={17}/>
            </g>
            <g data-testid="fortvax-signature" style={reduced ? {opacity: .28} : animationStyle(reduced, 'fv-spot-card', {duration: 6.4, delay: 0})}>
                <g style={appear(1.3)}>
                    <circle cx={card[0] + 117} cy={card[1] + 8} r={18} fill="#15803d"/>
                    <text x={card[0] + 117} y={card[1] + 15} textAnchor="middle" fill="white" fontSize={22}>✓</text>
                    <Label x={tall ? 365 : 315} y={tall ? 24 : 365} name="sign" size={18}/>
                </g>
            </g>
            <g style={reduced ? {opacity: .28} : animationStyle(reduced, 'fv-spot-card', {duration: 6.4, delay: 0})}>
                <g style={appear(2)}><Label x={tall ? 344 : 340} y={tall ? 186 : 315} name="signed" size={18}/></g>
            </g>
            {spot('fv-spot-backend', true, 'backend', backend(...server))}
            {providers.map(([x, y], i) => i === 0
                ? <g key={i}>{spot(focusBackend ? 'fv-spot-provider-end-dim' : 'fv-spot-provider-end-on', !focusBackend, 'provider-0', <Provider x={x} y={y} letter="A"/>)}</g>
                : <Part key={i} id={`provider-${i}`} state="dim"><Provider x={x} y={y} letter={'ABC'[i]}/></Part>
            )}
            {spot('fv-spot-chain', false, 'chain', <Blockchain x={chain[0]} y={chain[1]} small={tall}/>)}
            {dots(fromPhone, cardTarget, .4, '#f59e0b', 'card')}
            {dots(signedFrom, toBackend, 2.0, '#16a34a', 'card')}
            {dots(server, providers[0], 3.4, '#16a34a', 'card')}
            {dots(providers[0], chain, 4.5, '#16a34a', 'card')}
        </g>
    }

    if (step.id === "K4") {
        const phone = tall ? [35, 16] : [44, 100]
        const server = tall ? [287, 88] : [345, 178]
        const xs = tall ? [50, 155, 260, 365] : [192, 348, 504, 660]
        const ky = tall ? 260 : 414
        const cache = tall ? [220, 403] : [825, 414]
        const arc = tall ? `M 50 218 Q 155 150 260 218` : `M 192 368 Q 348 262 504 368`
        return <g>
            <RouteLine from={tall ? [135, 88] : [150, 178]} to={tall ? [235, 88] : [293, 178]}/>
            <RouteLine from={tall ? [287, 145] : [345, 240]} to={[xs[0], ky - 45]}/>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server)}</Part>
            <Part id="keys">{xs.map((x, i) => <KeyBadge key={i} x={x} y={ky} number={i + 1} usage={i === 1 ? .77 : .3} skipped={i === 1} selected={i === 2}/>)}</Part>
            <path d={arc} fill="none" stroke="#15803d" strokeWidth={5}/>
            <path d={`M ${xs[2] - 8} ${ky - 55} l 8 10 l 4 -13`} fill="none" stroke="#15803d" strokeWidth={4}/>
            <Label x={xs[1]} y={tall ? 190 : 320} name="skip" color="#15803d" size={22}/>
            <Label x={xs[1]} y={ky + 90} name="nearly_full" color="#a16207" size={18}/>
            <Part id="cache"><Cache x={cache[0]} y={cache[1]} ledger/></Part>
            <g data-testid="fortvax-skip-request">
                {!reduced && <circle r={7} fill="#16a34a" style={{offsetPath: `path('${arc}')`, animation: 'fv-follow 1.4s ease-in-out 1s 1 both'}}/>}
                <circle cx={xs[2]} cy={ky - 45} r={7} fill="#16a34a" style={appear(2.4)}/>
            </g>
            <g style={animationStyle(reduced, 'fv-cache', {duration: 1, delay: 2.5})}><rect x={cache[0] - 55} y={cache[1] - 37} width={110} height={74} rx={10} stroke="#16a34a" strokeWidth={4} fill="none"/></g>
            {dots(tall ? [135, 88] : [150, 178], server, 0)}
            {dots(server, [xs[0], ky - 45], .8)}
        </g>
    }

    if (step.id === "F4") {
        const phone = tall ? [24, 10] : [30, 205]
        const server = tall ? [310, 82] : [245, 280]
        const box = tall ? {x: 18, y: 184, w: 204, h: 322} : {x: 365, y: 62, w: 215, h: 460}
        const wx = tall ? 84 : 436
        const cardW = tall ? 96 : 104
        const px = tall ? 350 : 725
        const providerW = tall ? 104 : 120
        const ys = tall ? [248, 352, 456] : [130, 300, 470]
        const requestIn = tall ? [126, 76] : [134, 280]
        const serverIn = tall ? [266, 76] : [200, 280]
        const inboundPoints = tall
            ? [[266, 118], [236, 168], [8, 168], [8, ys[0]], [wx - cardW / 2, ys[0]]]
            : [[290, 255], [332, 255], [332, ys[0]], [wx - cardW / 2, ys[0]]]
        const returnPoints = tall
            ? [[px + providerW / 2, ys[1]], [424, ys[1]], [424, 82], [356, 82]]
            : [[px + providerW / 2, ys[1]], [845, ys[1]], [845, 38], [245, 38], [245, 230]]
        const phoneReturn = tall ? [126, 104] : [134, 310]
        const serverReturn = tall ? [266, 104] : [200, 310]
        const switchPos = tall ? [174, 306] : [530, 222]
        return <g>
            <FeatureAlternatives x={box.x} y={box.y} w={box.w} h={box.h}>
                {ys.map((y, i) => <Part key={i} id={`way-${'ABC'[i]}`} state={i === 2 ? 'dim' : 'on'}>
                    <rect x={wx - cardW / 2} y={y - 31} width={cardW} height={62} rx={8} fill={i === 0 ? '#f1f5f9' : '#dcfce7'} stroke={i === 0 ? '#94a3b8' : '#15803d'} strokeWidth={2}/>
                    <Label x={wx} y={y + 6} name={`way_${'ABC'[i]}`} size={17}/>
                </Part>)}
                <RouteLine from={[wx, ys[0] + 34]} to={[wx, ys[1] - 35]} color="#15803d"/>
                <Label x={switchPos[0]} y={switchPos[1]} name="switch" color="#15803d" size={tall ? 18 : 20}/>
            </FeatureAlternatives>
            <RouteLine from={requestIn} to={serverIn}/>
            <g data-testid="fortvax-impl-inbound" data-entry-side="left">
                <polyline points={inboundPoints.map(p => p.join(',')).join(' ')} fill="none" stroke="#94a3b8" strokeWidth={3}/>
                <RouteLine from={inboundPoints.at(-2)} to={inboundPoints.at(-1)} color="#94a3b8"/>
            </g>
            <RouteLine from={[wx + cardW / 2, ys[0]]} to={[px - providerW / 2, ys[0]]} color="#dc2626" dashed/>
            <RouteLine from={[wx + cardW / 2, ys[1]]} to={[px - providerW / 2, ys[1]]} color="#15803d"/>
            <g data-return-to="backend">
                <polyline points={returnPoints.map(point => point.join(',')).join(' ')} fill="none" stroke="#15803d" strokeWidth={3}/>
                <RouteLine from={returnPoints.at(-2)} to={returnPoints.at(-1)} color="#15803d"/>
            </g>
            <g data-return-to="phone"><RouteLine from={serverReturn} to={phoneReturn} color="#15803d"/></g>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server, 85, 95)}</Part>
            {ys.map((y, i) => <Part key={i} id={`provider-${'ABC'[i]}`} state={i === 2 ? 'dim' : 'on'}><Provider x={px} y={y} w={providerW} letter={'ABC'[i]} failed={i === 0} failAt={1.2} active={i === 1}/></Part>)}
            <Label x={tall ? 260 : 622} y={ys[1] - 18} name="retry" color="#15803d" size={18}/>
            {dots(requestIn, serverIn, 0)}
            {inboundPoints.slice(1).map((point, i) => <FlowDots key={`in-${i}`} paths={[{from: inboundPoints[i], to: point}]} duration={.25} delay={.45 + i * .2} loop={false} color="#f59e0b"/>)}
            {dots([wx + cardW / 2, ys[0]], [px - providerW / 2, ys[0]], 1.2)}
            {dots([wx, ys[0] + 34], [wx, ys[1] - 35], 1.9, '#16a34a')}
            {dots([wx + cardW / 2, ys[1]], [px - providerW / 2, ys[1]], 2.6, '#16a34a')}
            {returnPoints.slice(1).map((point, i) => <FlowDots key={i} paths={[{from: returnPoints[i], to: point}]} duration={.5} delay={3.4 + i * .5} loop={false} color="#16a34a"/>)}
            {dots(serverReturn, phoneReturn, 5.8, '#16a34a')}
        </g>
    }

    if (step.id === "V3") {
        const phones = tall ? [[40, 15], [300, 15]] : [[35, 70], [35, 355]]
        const server = tall ? [220, 350] : [590, 285]
        const lanes = tall ? [[90, 244], [350, 244]] : [[330, 145], [330, 430]]
        return <g>
            <Label x={tall ? 220 : 340} y={tall ? 30 : 45} name="coexist" color="#15803d" size={22}/>
            {phones.map(([x, y], i) => <Part key={i} id={`version-${i + 1}`}>
                <WalletPhone x={x} y={y} version={i ? 'new' : 'old'} w={100} h={150}/>
                <RouteLine from={tall ? [x + 50, y + 187] : [x + 113, y + 75]} to={tall ? [lanes[i][0], lanes[i][1] - 29] : [lanes[i][0] - 49, lanes[i][1]]} color={i ? '#4f46e5' : '#0f766e'}/>
                <rect x={lanes[i][0] - 43} y={lanes[i][1] - 23} width={86} height={46} rx={23} fill={i ? '#e0e7ff' : '#ccfbf1'} stroke={i ? '#4f46e5' : '#0f766e'} strokeWidth={2}/>
                <Label x={lanes[i][0]} y={lanes[i][1] + 7} text={`v${i + 1}`} size={22}/>
                <RouteLine from={tall ? [lanes[i][0], lanes[i][1] + 29] : [lanes[i][0] + 49, lanes[i][1]]} to={tall ? [server[0] + (i ? 35 : -35), 300] : [540, server[1] + (i ? 30 : -30)]} color={i ? '#4f46e5' : '#0f766e'}/>
                <FlowDots paths={[{from: tall ? [x + 50, y + 187] : [x + 113, y + 75], to: tall ? [lanes[i][0], lanes[i][1] - 29] : [lanes[i][0] - 49, lanes[i][1]]}, {from: tall ? [lanes[i][0], lanes[i][1] + 29] : [lanes[i][0] + 49, lanes[i][1]], to: tall ? [server[0] + (i ? 35 : -35), 300] : [540, server[1] + (i ? 30 : -30)]}]} color={i ? '#4f46e5' : '#0f766e'} count={2} stagger={1} duration={1.8}/>
            </Part>)}
            <Part id="backend">{backend(...server)}</Part>
            <Part id="provider" state="dim"><Provider x={tall ? 90 : 790} y={tall ? 453 : 200} letter="A"/></Part>
            <Part id="chain" state="dim"><Blockchain x={tall ? 335 : 790} y={tall ? 462 : 420} small={tall}/></Part>
        </g>
    }

    return <ArchitectureScene stepId={step.id} tall={tall}/>
}
