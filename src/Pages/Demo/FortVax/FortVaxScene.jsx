import Part from "../FlowDemo/parts/Part";
import PersonWithPhone from "../FlowDemo/parts/PersonWithPhone";
import Server from "../FlowDemo/parts/Server";
import Database from "../FlowDemo/parts/Database";
import Wall from "../FlowDemo/parts/Wall";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import {Blockchain, Cache, Firewall, HealthCheck, KeyBadge, Label, LoadBalancer, Machine, Provider, RouteLine, Stranger, WalletCard, WalletPhone} from "./fortvaxProps";
import "./fortvaxMotion.css";

export default function FortVaxScene({step, orientation}) {
    const tall = orientation === "tall"
    const {reduced} = useDemoMotion()
    const appear = at => animationStyle(reduced, "demo-appear", {duration: .4, delay: at})
    const dots = (from, to, delay, color = "#f59e0b", shape = "dot") => <FlowDots paths={[{from,to}]} delay={delay} duration={.8} loop={false} color={color} shape={shape} r={6}/>
    const backend = (x,y,w=94,h=102) => <g><Server cx={x} cy={y} w={w} h={h}/><Label x={x} y={y+h/2+27} name="backend"/></g>

    if (step.id === "K1") {
        const phone = tall ? [94,22] : [168,110]
        const card = tall ? [282,47] : [135,340]
        const server = tall ? [220,249] : [452,250]
        const providers = tall ? [[80,380],[220,380],[360,380]] : [[704,140],[704,285],[704,430]]
        const chain = tall ? [220,480] : [885,285]
        const cardCenter = [card[0]+65,card[1]+42]
        const fromPhone = [phone[0]+50, phone[1]+135]
        const signedFrom = tall ? [282,115] : [270,377]
        const toBackend = tall ? [220,194] : [400,250]
        return <g>
            <RouteLine from={fromPhone} to={cardCenter}/>
            <RouteLine from={signedFrom} to={toBackend}/>
            <RouteLine from={tall ? [220,300] : [500,250]} to={tall ? [80,340] : [640,140]}/>
            <RouteLine from={tall ? [80,415] : [770,140]} to={tall ? [200,463] : [858,270]}/>
            <Part id="user"><PersonWithPhone cx={tall ? 45 : 75} cy={tall ? 85 : 180} s={tall ? 65 : 125}/><Label x={tall ? 45 : 75} y={tall ? 145 : 280} name="user" size={18}/></Part>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]} w={100} h={150}/></Part>
            <Part id="card"><WalletCard x={card[0]} y={card[1]}/></Part>
            <g data-testid="fortvax-pairing">
                {[0,1,2].map(i => <path key={i} d={tall ? `M ${219+i*12} ${64-i*5} q 14 22 0 44` : `M ${205+i*12} ${302-i*7} q 14 16 0 30`} fill="none" stroke="#0f766e" strokeWidth={3} style={animationStyle(reduced,'fv-pair',{duration:1,delay:i*.15})}/>)}
                <Label x={tall ? 239 : 257} y={tall ? 147 : 325} name="pair" size={17}/>
            </g>
            <g data-testid="fortvax-signature" style={appear(1.3)}>
                <circle cx={card[0]+117} cy={card[1]+8} r={18} fill="#15803d"/>
                <text x={card[0]+117} y={card[1]+15} textAnchor="middle" fill="white" fontSize={22}>✓</text>
                <Label x={card[0]+65} y={card[1]-14} name="sign" size={18}/>
            </g>
            <g style={appear(2)}><Label x={tall ? 320 : 340} y={tall ? 182 : 340} name="signed" size={18}/></g>
            <Part id="backend">{backend(...server)}</Part>
            {providers.map(([x,y],i) => <Part key={i} id={`provider-${i}`} state={i ? 'dim' : 'on'}><Provider x={x} y={y} letter={'ABC'[i]}/></Part>)}
            <Part id="chain" state="dim"><Blockchain x={chain[0]} y={chain[1]} small={tall}/></Part>
            {dots(fromPhone,cardCenter,.5,'#f59e0b','card')}
            {dots(signedFrom,toBackend,2,'#16a34a','card')}
            {dots(server,providers[0],3,'#16a34a','card')}
            {dots(providers[0],chain,4,'#16a34a','card')}
        </g>
    }

    if (step.id === "K4") {
        const phone = tall ? [35,16] : [44,100]
        const server = tall ? [287,88] : [345,178]
        const xs = tall ? [50,155,260,365] : [192,348,504,660]
        const ky = tall ? 260 : 414
        const cache = tall ? [220,403] : [825,414]
        const arc = tall ? `M 50 218 Q 155 150 260 218` : `M 192 368 Q 348 262 504 368`
        return <g>
            <RouteLine from={tall ? [135,88] : [150,178]} to={tall ? [235,88] : [293,178]}/>
            <RouteLine from={tall ? [287,145] : [345,240]} to={[xs[0],ky-45]}/>
            <RouteLine from={[xs[2]+50,ky]} to={tall ? [220,365] : [770,414]}/>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server)}</Part>
            <Part id="keys">{xs.map((x,i) => <KeyBadge key={i} x={x} y={ky} number={i+1} usage={i===1 ? .77 : .3} skipped={i===1}/>)}</Part>
            <path d={arc} fill="none" stroke="#15803d" strokeWidth={5}/>
            <path d={`M ${xs[2]-8} ${ky-55} l 8 10 l 4 -13`} fill="none" stroke="#15803d" strokeWidth={4}/>
            <Label x={xs[1]} y={tall ? 190 : 320} name="skip" color="#15803d" size={22}/>
            <text x={xs[1]+1} y={ky-53} fill="#a16207" textAnchor="middle" fontSize={26}>↷</text>
            <Part id="cache"><Cache x={cache[0]} y={cache[1]}/></Part>
            <g data-testid="fortvax-skip-request">
                {!reduced && <circle r={7} fill="#16a34a" style={{offsetPath:`path('${arc}')`,animation:'fv-follow 1.4s ease-in-out 1s 1 both'}}/>}
                <circle cx={xs[2]} cy={ky-45} r={7} fill="#16a34a" style={appear(2.4)}/>
            </g>
            <g style={animationStyle(reduced,'fv-cache',{duration:1,delay:2.5})}><rect x={cache[0]-53} y={cache[1]-36} width={106} height={72} rx={10} stroke="#16a34a" strokeWidth={4} fill="none"/></g>
            {dots(tall ? [135,88] : [150,178],server,0)}
            {dots(server,[xs[0],ky-45],.8)}
            {dots([xs[2]+45,ky],cache,2.5,'#16a34a')}
        </g>
    }

    if (step.id === "F4") {
        const phone = tall ? [28,10] : [35,205]
        const server = tall ? [315,85] : [283,280]
        const wx = tall ? 95 : 470, px = tall ? 330 : 700
        const ys = tall ? [205,315,425] : [130,300,470]
        const phoneReturn = tall ? [105,170] : [140,310]
        return <g>
            <RouteLine from={tall ? [130,80] : [140,280]} to={server}/>
            <RouteLine from={server} to={[wx,ys[0]]}/>
            <RouteLine from={[wx+48,ys[0]]} to={[px-60,ys[0]]} color="#dc2626" dashed/>
            <RouteLine from={[wx,ys[0]+40]} to={[wx,ys[1]-38]} color="#15803d"/>
            <RouteLine from={[wx+48,ys[1]]} to={[px-60,ys[1]]} color="#15803d"/>
            <path d={tall ? `M 330 350 V 486 H 18 V 165 H 75` : `M 700 337 V 565 H 85 V 365`} fill="none" stroke="#15803d" strokeWidth={3}/>
            <Part id="phone"><WalletPhone x={phone[0]} y={phone[1]}/></Part>
            <Part id="backend">{backend(...server,85,95)}</Part>
            <Label x={tall ? 200 : 495} y={tall ? 170 : 48} name="lookup" size={tall ? 16 : 20}/>
            {ys.map((y,i) => <Part key={i} id={`way-${'ABC'[i]}`} state={i===2 ? 'dim' : 'on'}>
                <rect x={wx-48} y={y-33} width={96} height={66} rx={8} fill={i===0 ? '#f1f5f9' : '#dcfce7'} stroke={i===0 ? '#94a3b8' : '#15803d'} strokeWidth={2}/>
                <Label x={wx} y={y+6} name={`way_${'ABC'[i]}`} size={17}/>
                <Provider x={px} y={y} letter={'ABC'[i]} failed={i===0} failAt={1.2} active={i===1}/>
            </Part>)}
            <Label x={tall ? 158 : 558} y={tall ? 264 : 219} name="switch" color="#15803d" size={20}/>
            <Label x={tall ? 211 : 595} y={ys[1]-21} name="retry" color="#15803d" size={18}/>
            {dots(server,[wx,ys[0]],0)}
            {dots([wx,ys[0]],[px-60,ys[0]],.8)}
            {dots([wx,ys[0]+35],[wx,ys[1]-35],1.8,'#16a34a')}
            {dots([wx+48,ys[1]],[px-60,ys[1]],2.6,'#16a34a')}
            {dots([px,ys[1]+35],tall ? [330,486] : [700,565],3.4,'#16a34a')}
            {dots(tall ? [330,486] : [700,565],tall ? [18,486] : [85,565],4.2,'#16a34a')}
            {dots(tall ? [18,486] : [85,565],phoneReturn,5,'#16a34a')}
        </g>
    }

    if (step.id === "V3") {
        const phones = tall ? [[40,15],[300,15]] : [[35,70],[35,355]]
        const server = tall ? [220,350] : [590,285]
        const lanes = tall ? [[90,244],[350,244]] : [[330,145],[330,430]]
        return <g>
            <Label x={tall ? 220 : 340} y={tall ? 30 : 45} name="coexist" color="#15803d" size={22}/>
            {phones.map(([x,y],i) => <Part key={i} id={`version-${i+1}`}>
                <WalletPhone x={x} y={y} version={i ? 'new' : 'old'} w={100} h={150}/>
                <RouteLine from={tall ? [x+50,y+187] : [x+113,y+75]} to={lanes[i]} color={i ? '#4f46e5' : '#0f766e'}/>
                <rect x={lanes[i][0]-43} y={lanes[i][1]-23} width={86} height={46} rx={23} fill={i ? '#e0e7ff' : '#ccfbf1'} stroke={i ? '#4f46e5' : '#0f766e'} strokeWidth={2}/>
                <Label x={lanes[i][0]} y={lanes[i][1]+7} text={`v${i+1}`} size={22}/>
                <RouteLine from={tall ? [lanes[i][0],lanes[i][1]+27] : [lanes[i][0]+48,lanes[i][1]]} to={tall ? [server[0]+(i ? 35 : -35),300] : [540,server[1]+(i ? 30 : -30)]} color={i ? '#4f46e5' : '#0f766e'}/>
                <FlowDots paths={[{from:tall ? [x+50,y+187] : [x+113,y+75],to:lanes[i]},{from:lanes[i],to:server}]} color={i ? '#4f46e5' : '#0f766e'} count={2} stagger={1} duration={1.8}/>
            </Part>)}
            <Part id="backend">{backend(...server)}</Part>
            <Part id="provider" state="dim"><Provider x={tall ? 90 : 790} y={tall ? 453 : 200} letter="A"/></Part>
            <Part id="chain" state="dim"><Blockchain x={tall ? 335 : 790} y={tall ? 462 : 420} small={tall}/></Part>
        </g>
    }

    const mx = tall ? [80,220,360] : [340,500,660]
    const my = tall ? 211 : 245
    const lb = tall ? [220,67] : [110,245]
    const db = tall ? [105,350] : [375,455]
    const cache = tall ? [285,350] : [600,455]
    const engineer = tall ? [45,477] : [90,510]
    const destination = tall ? [195,326] : [700,355]
    return <g>
        <Part id="network">
            <rect x={tall ? 18 : 230} y={tall ? 130 : 130} width={tall ? 404 : 530} height={tall ? 298 : 398} rx={12} fill="#f8fafc" stroke="#94a3b8" strokeWidth={2}/>
            <Wall x={tall ? 18 : 230} y={tall ? 130 : 130} w={tall ? 404 : 530} h={12}/>
            <Wall x={tall ? 18 : 230} y={tall ? 416 : 516} w={tall ? 404 : 530} h={12}/>
            <Label x={tall ? 80 : 307} y={tall ? 122 : 115} name="network" size={20}/>
        </Part>
        <Part id="load-balancer"><LoadBalancer x={lb[0]} y={lb[1]}/></Part>
        <Part id="containers">
            {mx.map((x,i) => <g key={i}>
                <RouteLine from={tall ? [220,115] : [155,245]} to={tall ? [x,my-62] : [x,my-67]} color="#2563eb"/>
                <Machine x={x} y={my} w={tall ? 94 : 108} h={tall ? 109 : 130} failedContainer={i===1}/>
                <RouteLine from={[x,my+(tall ? 82 : 94)]} to={[db[0],db[1]-35]} color="#a5b4fc"/>
                <RouteLine from={[x,my+(tall ? 82 : 94)]} to={[cache[0],cache[1]-35]} color="#d6b977"/>
                {dots(lb,[x,my-58],i*.3,'#2563eb')}
            </g>)}
            <Label x={tall ? 220 : 500} y={tall ? 156 : 166} name="container" size={16}/>
        </Part>
        <Part id="database"><Database cx={db[0]} cy={db[1]} w={85} h={60}/><Label x={db[0]} y={db[1]+56} name="db" size={18}/></Part>
        <Part id="cache"><Cache x={cache[0]} y={cache[1]} usedB/></Part>
        <Part id="health-check">
            <g style={animationStyle(reduced,'fv-patrol',{duration:3,delay:.5})}><HealthCheck x={tall ? 373 : 710} y={tall ? 350 : 452}/></g>
            <path d={tall ? 'M 395 388 L 416 470 H 90' : 'M 710 487 L 735 570 H 150'} fill="none" stroke="#0f766e" strokeDasharray="5 4" strokeWidth={2}/>
        </Part>
        <Part id="stranger"><Stranger x={tall ? 375 : 848} y={tall ? 50 : 160}/><text x={tall ? 407 : 788} y={tall ? 115 : 190} fontSize={26} fill="#dc2626">✕</text></Part>
        <Part id="engineer">
            <g data-testid="fortvax-engineer-enters" data-destination="private-network"
               transform={`translate(${destination[0]},${destination[1]})`}
               style={reduced ? undefined : {
                   "--fv-start": `translate(${engineer[0]}px,${engineer[1]}px)`,
                   "--fv-tunnel": tall ? "translate(155px,482px)" : "translate(205px,510px)",
                   "--fv-door": tall ? "translate(255px,455px)" : "translate(245px,445px)",
                   "--fv-end": `translate(${destination[0]}px,${destination[1]}px)`,
                   animation: "fv-enter 2.2s ease-in-out 4s 1 both",
               }}>
                <PersonWithPhone cx={0} cy={0} s={tall ? 51 : 70}/><Label x={0} y={40} name="engineer" size={17}/>
            </g>
            <g style={appear(3.5)}><rect x={tall ? 82 : 34} y={tall ? 442 : 401} width={65} height={28} rx={6} fill="#dcfce7" stroke="#15803d"/>
                <Label x={tall ? 114 : 66} y={tall ? 462 : 421} name="alert" size={17}/></g>
        </Part>
        <Part id="tunnel">
            <path d={tall ? 'M 155 482 H 255 V 433' : 'M 135 510 H 205 V 445 H 255'} fill="none" stroke="#bfdbfe" strokeWidth={23} strokeLinecap="round"/>
            <path d={tall ? 'M 155 482 H 255 V 433' : 'M 135 510 H 205 V 445 H 255'} fill="none" stroke="#2563eb" strokeWidth={2} strokeDasharray="5 5"/>
            <Label x={tall ? 159 : 175} y={tall ? 514 : 569} text="WireGuard" size={18}/>
            <Firewall x={tall ? 255 : 245} y={tall ? 455 : 445}/>
            {dots(tall ? [155,482] : [135,510],tall ? [255,482] : [205,510],4.1,'#2563eb')}
            {dots(tall ? [255,482] : [205,510],tall ? [255,434] : [245,445],4.9,'#2563eb')}
        </Part>
        <Part id="providers-chain" state="dim">{tall ? <g transform="translate(9,0) scale(.65)"><Provider x={90} y={44} letter="A"/><Blockchain x={90} y={149} small/></g> : <><Provider x={858} y={340} letter="A"/><Blockchain x={858} y={470} small/></>}</Part>
    </g>
}
