import {useIntl} from "react-intl";
import Part from "../FlowDemo/parts/Part";
import PersonWithPhone from "../FlowDemo/parts/PersonWithPhone";
import PhoneFrame from "../FlowDemo/parts/PhoneFrame";
import Database from "../FlowDemo/parts/Database";
import Wall from "../FlowDemo/parts/Wall";
import FlowDots from "../FlowDemo/FlowDots";
import {animationStyle, useDemoMotion} from "../FlowDemo/motion";
import {Cache, Firewall, HealthLight, Label, LoadBalancer, Machine, RouteLine, Stranger} from "./fortvaxProps";

export default function ArchitectureScene({stepId, tall}) {
    const {reduced} = useDemoMotion()
    const intl = useIntl()
    const appear = at => animationStyle(reduced, "demo-appear", {duration: .4, delay: at})

    if (stepId === "A2") {
        const user = tall ? [80, 72] : [120, 270]
        const machine = tall ? [220, 250] : [460, 270]
        const stranger = tall ? [350, 72] : [800, 270]
        const alertPos = tall ? [220, 434] : [460, 480]
        return <g>
            <Part id="user">
                <PersonWithPhone cx={user[0]} cy={user[1]} s={tall ? 62 : 100}/>
                <Label x={user[0]} y={user[1] + (tall ? 54 : 84)} name="user" size={20}/>
            </Part>
            <RouteLine from={tall ? [116, 134] : [182, 270]} to={tall ? [174, 188] : [386, 270]} color="#dc2626"/>
            <FlowDots paths={[{from: tall ? [116, 134] : [182, 270], to: tall ? [174, 188] : [386, 270]}]} count={3} stagger={.35} duration={1.1} color="#dc2626"/>
            <Label x={tall ? 74 : 284} y={tall ? 192 : 244} name="overloaded" color="#dc2626" size={19}/>
            <Part id="single-machine">
                <Machine x={machine[0]} y={machine[1]} w={tall ? 124 : 136} h={tall ? 132 : 148} down labelSize={20}/>
            </Part>
            <g style={appear(1.4)}>
                <circle cx={alertPos[0]} cy={alertPos[1]} r={24} fill="#f8fafc" stroke="#94a3b8" strokeWidth={3} strokeDasharray="5 4"/>
                <text x={alertPos[0]} y={alertPos[1] + 8} textAnchor="middle" fill="#64748b" fontSize={24} fontWeight="bold">?</text>
                <Label x={alertPos[0]} y={alertPos[1] + 48} name="unnoticed" color="#dc2626" size={20}/>
            </g>
            <Part id="stranger">
                <Stranger x={stranger[0]} y={stranger[1]} labelSize={20}/>
            </Part>
            <g style={appear(2.4)}>
                <RouteLine from={tall ? [322, 138] : [752, 270]} to={tall ? [286, 188] : [534, 270]} color="#dc2626" dashed/>
                <FlowDots paths={[{from: tall ? [322, 138] : [752, 270], to: tall ? [286, 188] : [534, 270]}]} delay={2.5} duration={1} loop={false} color="#dc2626"/>
                <Label x={tall ? 364 : 645} y={tall ? 192 : 244} name="unprotected" color="#dc2626" size={19}/>
            </g>
        </g>
    }

    if (stepId === "A3" || stepId === "A4" || stepId === "A5") {
        const isScale = stepId === "A4"
        const isTakeover = stepId === "A5"
        const user = tall ? [70, 58] : [80, 275]
        const lb = tall ? [245, 58] : [255, 275]
        const machineXs = isScale
            ? (tall ? [56, 165, 274, 383] : [455, 595, 735, 875])
            : (tall ? [80, 220, 360] : [485, 665, 845])
        const machineY = tall ? 324 : 285
        const machineW = isScale ? (tall ? 88 : 108) : (tall ? 104 : 120)
        const machineH = tall ? 128 : 162
        const machineTop = machineY - machineH / 2
        const branchY = tall ? 202 : 148
        const trafficFrom = tall ? [112, 58] : [126, 275]
        const trafficTo = tall ? [196, 58] : [206, 275]
        const lastX = machineXs.at(-1)
        const prevX = machineXs.at(-2)
        const containerLabelX = (prevX + lastX) / 2
        const containerLabelY = tall ? 468 : 458
        const midX = machineXs[1]
        const bypassLeft = midX - machineW * .44
        const bypassTopY = machineY - machineH * .26
        const bypassMidY = machineY
        const bypassBotY = machineY + machineH * .24
        return <g>
            <Part id="user">
                <PersonWithPhone cx={user[0]} cy={user[1]} s={tall ? 54 : 92}/>
                <Label x={user[0]} y={user[1] + (tall ? 52 : 80)} name="user" size={20}/>
                {isTakeover && <g>
                    <circle cx={user[0] + (tall ? 26 : 38)} cy={user[1] - (tall ? 18 : 28)} r={13} fill="#15803d"/>
                    <text x={user[0] + (tall ? 26 : 38)} y={user[1] - (tall ? 13 : 23)} textAnchor="middle" fill="#ffffff" fontSize={14} fontWeight="bold">✓</text>
                </g>}
            </Part>
            <RouteLine from={trafficFrom} to={trafficTo} color="#2563eb"/>
            <FlowDots paths={[{from: trafficFrom, to: trafficTo}]} count={isScale ? 3 : 2} stagger={.4} color="#2563eb"/>
            <Part id="load-balancer"><LoadBalancer x={lb[0]} y={lb[1]} labelSize={20}/></Part>
            <Label x={tall ? 148 : 665} y={tall ? 174 : 96}
                   name={isScale ? "scale_out" : isTakeover ? "take_over" : "distribute"}
                   color={isScale || isTakeover ? "#15803d" : "#2563eb"} size={22}/>
            <Part id="containers">
                {machineXs.map((x, i) => {
                    const isFailedHost = isTakeover && i === 1
                    const isNewMachine = isScale && i === 3
                    const points = tall
                        ? [[lb[0], lb[1] + 58], [lb[0], branchY], [x, branchY], [x, machineTop]]
                        : [[lb[0] + 40, lb[1]], [370, lb[1]], [370, branchY], [x, branchY], [x, machineTop]]
                    const lineColor = isTakeover || isNewMachine ? "#15803d" : "#2563eb"
                    return <g key={i} data-machine-route={i} data-route-active="true">
                        <polyline points={points.map(p => p.join(',')).join(' ')} fill="none" stroke={lineColor} strokeWidth={2.5}/>
                        <RouteLine from={[x, branchY]} to={[x, machineTop]} color={lineColor}/>
                        <Machine x={x} y={machineY} w={machineW} h={machineH}
                                 count={isScale ? 3 : (isTakeover ? 3 : 2)}
                                 failedContainer={isFailedHost ? 1 : -1}
                                 addedContainer={isScale && !isNewMachine ? 2 : -1}
                                 added={isNewMachine}
                                 labelSize={isScale && tall ? 16 : 19}/>
                        {isFailedHost && <g data-testid="fortvax-container-reroute">
                            <path d={`M ${bypassLeft - 6} ${bypassMidY} Q ${bypassLeft - 22} ${(bypassMidY + bypassTopY) / 2} ${bypassLeft + 6} ${bypassTopY}`} fill="none" stroke="#15803d" strokeWidth={3}/>
                            <path d={`M ${bypassLeft + 2} ${bypassTopY - 4} L ${bypassLeft + 8} ${bypassTopY} L ${bypassLeft + 1} ${bypassTopY + 5}`} fill="none" stroke="#15803d" strokeWidth={2.5}/>
                            <path d={`M ${bypassLeft - 6} ${bypassMidY} Q ${bypassLeft - 22} ${(bypassMidY + bypassBotY) / 2} ${bypassLeft + 6} ${bypassBotY}`} fill="none" stroke="#15803d" strokeWidth={3}/>
                            <path d={`M ${bypassLeft + 2} ${bypassBotY - 5} L ${bypassLeft + 8} ${bypassBotY} L ${bypassLeft + 1} ${bypassBotY + 4}`} fill="none" stroke="#15803d" strokeWidth={2.5}/>
                        </g>}
                        <FlowDots paths={points.slice(1).map((to, idx) => ({from: points[idx], to})).filter(({from, to}) => from[0] !== to[0] || from[1] !== to[1])}
                                  duration={.5} delay={isNewMachine ? 2.4 : i * .3} stagger={.5}
                                  color={isTakeover || isNewMachine ? "#16a34a" : "#2563eb"} loop={false}/>
                    </g>
                })}
                <Label x={containerLabelX} y={containerLabelY} name="container" size={19}/>
                <path d={`M ${containerLabelX} ${containerLabelY - 22} V ${machineY + machineH * .22} H ${lastX - machineW * .38}`} fill="none" stroke="#64748b" strokeWidth={1.5}/>
            </Part>
        </g>
    }

    if (stepId === "A6") {
        const machineXs = tall ? [80, 220, 360] : [220, 480, 740]
        const machineY = tall ? 130 : 165
        const machineW = tall ? 104 : 132
        const machineH = tall ? 120 : 140
        const machineBottom = machineY + machineH / 2
        const busY = tall ? 270 : 320
        const db = tall ? [115, 398] : [310, 452]
        const cache = tall ? [325, 398] : [650, 452]
        return <g>
            <Part id="containers">
                {machineXs.map((x, i) => <g key={i}>
                    <Machine x={x} y={machineY} w={machineW} h={machineH} count={2} labelSize={19}/>
                    <line x1={x} y1={machineBottom + 32} x2={x} y2={busY} stroke="#4f46e5" strokeWidth={3}/>
                    <FlowDots paths={[{from: [x, machineBottom + 32], to: [x, busY]}]} duration={.6} delay={i * .25} loop={false} color="#4f46e5"/>
                </g>)}
                <path d={`M ${machineXs[0]} ${busY} H ${machineXs[2]}`} fill="none" stroke="#4f46e5" strokeWidth={3}/>
                <RouteLine from={[db[0], busY]} to={[db[0], db[1] - 40]} color="#4f46e5"/>
                <RouteLine from={[cache[0], busY]} to={[cache[0], cache[1] - 40]} color="#4f46e5"/>
                <FlowDots paths={[{from: [db[0], busY], to: [db[0], db[1] - 40]}]} duration={.6} delay={.9} loop={false} color="#4f46e5"/>
                <FlowDots paths={[{from: [cache[0], busY], to: [cache[0], cache[1] - 40]}]} duration={.6} delay={.9} loop={false} color="#4f46e5"/>
            </Part>
            <Label x={tall ? 220 : 480} y={busY + 30} name="shared" color="#4f46e5" size={22}/>
            <Part id="database"><Database cx={db[0]} cy={db[1]} w={96} h={68}/><Label x={db[0]} y={db[1] + 62} name="db" size={20}/></Part>
            <Part id="cache"><Cache x={cache[0]} y={cache[1]} usedB flash w={116} h={68} labelSize={20}/></Part>
        </g>
    }

    if (stepId === "A7") {
        const layers = tall ? [
            {id: "machine", x: 100, y: 112, status: "ok", delay: .4},
            {id: "service", x: 300, y: 112, status: "fail", delay: 1.1},
            {id: "db", x: 100, y: 222, status: "ok", delay: 1.8},
            {id: "cache", x: 300, y: 222, status: "ok", delay: 2.3},
        ] : [
            {id: "machine", x: 135, y: 155, status: "ok", delay: .4},
            {id: "service", x: 135, y: 265, status: "fail", delay: 1.1},
            {id: "db", x: 135, y: 375, status: "ok", delay: 1.8},
            {id: "cache", x: 135, y: 485, status: "ok", delay: 2.3},
        ]
        const cardW = tall ? 164 : 204, cardH = tall ? 66 : 74
        const logBox = tall ? {x: 116, y: 292, w: 174, h: 54} : {x: 332, y: 230, w: 184, h: 72}
        const engPos = tall ? [116, 444] : [646, 290]
        const phoneW = tall ? 104 : 122, phoneH = tall ? 116 : 152
        const phoneX = tall ? 46 : 62, phoneY = tall ? -60 : -76
        const failLayer = layers[1]
        const toLogs = tall
            ? [[failLayer.x + cardW / 2, failLayer.y], [416, failLayer.y], [416, logBox.y + logBox.h / 2], [logBox.x + logBox.w, logBox.y + logBox.h / 2]]
            : [[failLayer.x + cardW / 2, failLayer.y], [logBox.x, logBox.y + logBox.h / 2]]
        const toPhone = tall
            ? [[logBox.x + logBox.w / 2, logBox.y + logBox.h], [logBox.x + logBox.w / 2, 368], [engPos[0] + phoneX + phoneW / 2, 368], [engPos[0] + phoneX + phoneW / 2, engPos[1] + phoneY]]
            : [[logBox.x + logBox.w, logBox.y + logBox.h / 2], [engPos[0] - 28, logBox.y + logBox.h / 2]]
        return <g>
            <Label x={tall ? 220 : 135} y={tall ? 44 : 84} name="health_check" color="#0f766e" size={22}/>
            {layers.map(({id, x, y, status, delay}) => {
                const fail = status === "fail"
                return <Part key={id} id={`layer-${id}`}>
                    <rect x={x - cardW / 2} y={y - cardH / 2} width={cardW} height={cardH} rx={10}
                          fill={fail ? "#fef2f2" : "#f8fafc"} stroke={fail ? "#dc2626" : "#64748b"} strokeWidth={fail ? 3 : 2}/>
                    <Label x={x - 20} y={y + 6} name={id} size={19}/>
                    <HealthLight x={x + cardW / 2 - 24} y={y} layer={id} status={status} delay={delay}/>
                </Part>
            })}
            <g style={appear(2.5)}>
                <polyline points={toLogs.map(p => p.join(',')).join(' ')} fill="none" stroke="#dc2626" strokeWidth={2.5} strokeDasharray="5 4"/>
                <RouteLine from={toLogs.at(-2)} to={toLogs.at(-1)} color="#dc2626" dashed/>
                <rect x={logBox.x} y={logBox.y} width={logBox.w} height={logBox.h} rx={10} fill="#fff7ed" stroke="#c2410c" strokeWidth={2.5}/>
                <Label x={logBox.x + logBox.w / 2} y={logBox.y + logBox.h / 2 + 6} name="logs" color="#9a3412" size={19}/>
            </g>
            {toLogs.slice(1).map((to, i) => <FlowDots key={`log-${i}`} paths={[{from: toLogs[i], to}]} duration={.45} delay={2.6 + i * .3} loop={false} color="#dc2626"/>)}
            <g style={appear(3.3)}>
                <polyline points={toPhone.map(p => p.join(',')).join(' ')} data-testid="fortvax-notification-path" fill="none" stroke="#c2410c" strokeWidth={3} strokeDasharray="4 6"/>
                <RouteLine from={toPhone.at(-2)} to={toPhone.at(-1)} color="#c2410c" dashed/>
            </g>
            {toPhone.slice(1).map((to, i) => <FlowDots key={`al-${i}`} paths={[{from: toPhone[i], to}]} duration={.5} delay={3.4 + i * .35} loop={false} color="#ea580c"/>)}
            <Part id="engineer">
                <g transform={`translate(${engPos[0]},${engPos[1]})`}>
                    <PersonWithPhone cx={0} cy={0} s={tall ? 64 : 90}/>
                    <Label x={0} y={tall ? 60 : 82} name="engineer" size={20}/>
                    <g data-testid="fortvax-engineer-phone" role="group" aria-label={intl.formatMessage({id: "demo.fortvax.prop.engineer_phone"})}>
                        <PhoneFrame x={phoneX} y={phoneY} w={phoneW} h={phoneH}>{s => <>
                            <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={8} fill="#f8fafc"/>
                            <g data-testid="fortvax-phone-alert-banner" style={appear(4)}>
                                <rect x={s.x + 5} y={s.y + 10} width={s.w - 10} height={tall ? 44 : 52} rx={6} fill="#fee2e2" stroke="#dc2626" strokeWidth={2}/>
                                <circle cx={s.x + 19} cy={s.y + (tall ? 32 : 36)} r={8} fill="#dc2626"/>
                                <text x={s.x + 19} y={s.y + (tall ? 37 : 41)} textAnchor="middle" fill="#ffffff" fontSize={12} fontWeight="bold">!</text>
                                <Label x={s.x + s.w / 2 + 10} y={s.y + (tall ? 38 : 42)} name="alert" color="#991b1b" size={tall ? 16 : 18}/>
                            </g>
                            <rect x={s.x + 10} y={s.y + (tall ? 66 : 76)} width={s.w - 20} height={8} rx={4} fill="#e2e8f0"/>
                            <rect x={s.x + 10} y={s.y + (tall ? 80 : 92)} width={s.w * .55} height={8} rx={4} fill="#e2e8f0"/>
                        </>}</PhoneFrame>
                    </g>
                </g>
            </Part>
        </g>
    }

    if (stepId === "A8") {
        const wall = tall ? {x: 14, y: 22, w: 412, h: 286} : {x: 344, y: 64, w: 576, h: 460}
        const machineXs = tall ? [94, 220, 346] : [480, 640, 800]
        const machineY = tall ? 114 : 196
        const db = tall ? [102, 232] : [592, 412]
        const cache = tall ? [338, 232] : [768, 412]
        const door = tall ? [220, 308] : [344, 344]
        const stranger = tall ? [366, 424] : [116, 176]
        const strangerBlock = tall ? [264, 344] : [296, 304]
        const engineerStart = tall ? [76, 444] : [100, 466]
        const tunnel = tall ? [220, 444] : [236, 466]
        const engineerEnd = tall ? [220, 224] : [438, 366]
        const tunnelPath = tall ? `M 76 444 H 220 V 256` : `M 100 466 H 236 V 344 H 416`
        const movement = reduced ? undefined : {
            "--fv-start": `translate(${engineerStart[0]}px,${engineerStart[1]}px)`,
            "--fv-tunnel": `translate(${tunnel[0]}px,${tunnel[1]}px)`,
            "--fv-door": `translate(${door[0]}px,${door[1]}px)`,
            "--fv-end": `translate(${engineerEnd[0]}px,${engineerEnd[1]}px)`,
            animation: "fv-enter 2.4s ease-in-out 2.2s 1 both",
        }
        return <g>
            <Part id="network">
                <rect x={wall.x} y={wall.y} width={wall.w} height={wall.h} rx={12} fill="#f8fafc" stroke="#94a3b8" strokeWidth={3}/>
                <Wall x={wall.x} y={wall.y} w={wall.w} h={9}/>
                <Wall x={wall.x} y={wall.y + wall.h - 9} w={wall.w} h={9}/>
                <Label x={wall.x + (tall ? 96 : 114)} y={wall.y + 34} name="network" size={20}/>
            </Part>
            <Part id="inside-assets" state="dim">
                {machineXs.map((x, i) => <Machine key={i} x={x} y={machineY} w={tall ? 82 : 100} h={tall ? 78 : 104} count={2} labelSize={16}/>)}
                <Database cx={db[0]} cy={db[1]} w={76} h={52}/>
                <Label x={db[0]} y={db[1] + 46} name="db" size={17}/>
                <Cache x={cache[0]} y={cache[1]} usedB w={92} h={56} labelSize={17}/>
            </Part>
            <Part id="stranger">
                <Stranger x={stranger[0]} y={stranger[1]} labelSize={19}/>
                <g data-testid="fortvax-stranger-blocked" data-blocked-at="firewall" style={appear(.6)}>
                    <RouteLine from={tall ? [336, 400] : [156, 204]} to={strangerBlock} color="#dc2626" dashed/>
                    <circle cx={strangerBlock[0]} cy={strangerBlock[1]} r={15} fill="#fee2e2" stroke="#dc2626" strokeWidth={2.5}/>
                    <text x={strangerBlock[0]} y={strangerBlock[1] + 6} textAnchor="middle" fontSize={18} fill="#dc2626" fontWeight="bold">✕</text>
                </g>
            </Part>
            <Part id="tunnel">
                <path d={tunnelPath} data-testid="fortvax-tunnel-path" data-through="firewall" stroke="#bfdbfe" strokeWidth={22} strokeLinecap="round" fill="none"/>
                <path d={tunnelPath} stroke="#2563eb" strokeWidth={2.5} fill="none"/>
                <Label x={tall ? 124 : 150} y={tall ? 492 : 526} text="WireGuard" size={20}/>
                <Firewall x={door[0]} y={door[1]} labelX={tall ? 132 : 284} labelY={tall ? 344 : 408} labelSize={20}/>
            </Part>
            <Part id="engineer">
                <g data-testid="fortvax-engineer-enters" data-destination="private-network" transform={`translate(${engineerEnd[0]},${engineerEnd[1]})`} style={movement}>
                    <PersonWithPhone cx={0} cy={0} s={tall ? 54 : 74}/>
                    <Label x={0} y={tall ? 50 : 68} name="engineer" size={20}/>
                </g>
            </Part>
        </g>
    }

    const wall = tall ? {x: 6, y: 88, w: 428, h: 370} : {x: 244, y: 36, w: 700, h: 506}
    const user = tall ? [50, 34] : [60, 146]
    const lb = tall ? [196, 34] : [160, 232]
    const groupBox = tall ? {x: 14, y: 132, w: 412, h: 192} : {x: 266, y: 84, w: 656, h: 256}
    const machineXs = tall ? [168, 272, 376] : [486, 650, 814]
    const machineY = tall ? 218 : 210
    const machineW = tall ? 84 : 122
    const machineH = tall ? 88 : 120
    const bandX = machineXs[0] - machineW * .44
    const bandW = machineXs[2] - machineXs[0] + machineW * .88
    const bandY = machineY - machineH * .33
    const bandH = machineH * .68
    const db = tall ? [154, 392] : [492, 452]
    const cache = tall ? [322, 392] : [734, 452]
    const busY = tall ? 344 : 368
    const door = tall ? [64, 458] : [244, 458]
    const tunnelPath = tall ? `M 206 502 H 64 V 438` : `M 82 458 H 302`
    return <g>
        <Part id="network">
            <rect x={wall.x} y={wall.y} width={wall.w} height={wall.h} rx={12} fill="#f8fafc" stroke="#94a3b8" strokeWidth={3}/>
            <Wall x={wall.x} y={wall.y} w={wall.w} h={8}/>
            <Wall x={wall.x} y={wall.y + wall.h - 8} w={wall.w} h={8}/>
            <Label x={wall.x + (tall ? 98 : 114)} y={wall.y + (tall ? 30 : 28)} name="network" size={tall ? 22 : 20}/>
        </Part>
        <Part id="user">
            <PersonWithPhone cx={user[0]} cy={user[1]} s={tall ? 44 : 74}/>
            <Label x={user[0]} y={user[1] + (tall ? 42 : 68)} name="user" size={tall ? 22 : 19}/>
            <RouteLine from={tall ? [84, 34] : [94, 174]} to={tall ? [154, 34] : [130, 208]} color="#2563eb"/>
        </Part>
        <Part id="load-balancer">
            {tall ? <g data-testid="fortvax-load-balancer">
                <path d={`M ${lb[0] - 34} ${lb[1] - 15} H ${lb[0] + 34} L ${lb[0] + 12} ${lb[1] + 2} v 15 h -24 v -15 Z`} fill="#dbeafe" stroke="#2563eb" strokeWidth={3}/>
                <Label x={328} y={42} name="lb" size={23}/>
            </g> : <LoadBalancer x={lb[0]} y={lb[1]} labelSize={19}/>}
            <RouteLine from={tall ? [lb[0], 54] : [200, 232]} to={tall ? [lb[0], 132] : [266, 232]} color="#2563eb"/>
        </Part>
        <Part id="hierarchy">
            <rect x={groupBox.x} y={groupBox.y} width={groupBox.w} height={groupBox.h} rx={10} fill="#ffffff" stroke="#6366f1" strokeWidth={2} strokeDasharray="6 4"/>
            <Label x={groupBox.x + (tall ? 96 : 96)} y={groupBox.y + (tall ? 26 : 24)} name="machine_group" color="#4338ca" size={tall ? 22 : 18}/>
            {machineXs.map((x, i) => <Machine key={i} x={x} y={machineY} w={machineW} h={machineH} count={2} labelSize={tall ? 20 : 18}/>)}
            <rect x={bandX} y={bandY} width={bandW} height={bandH} rx={8}
                  fill="none" stroke="#4f46e5" strokeWidth={2} strokeDasharray="5 4"/>
            <g data-testid="fortvax-cluster-band-label">
                <Label x={tall ? 64 : 338} y={tall ? 206 : 196} name="cluster" color="#3730a3" size={tall ? 21 : 18}/>
                <Label x={tall ? 64 : 338} y={tall ? 236 : 226} name="service" color="#4338ca" size={tall ? 21 : 18}/>
                <line x1={tall ? 114 : 396} y1={machineY} x2={bandX} y2={machineY} stroke="#4f46e5" strokeWidth={2} strokeDasharray="4 3"/>
            </g>
            <g data-testid="fortvax-container-callout">
                <Label x={tall ? 314 : 732} y={tall ? 314 : 316} name="container" color="#3730a3" size={tall ? 21 : 18}/>
                <path d={tall ? `M 314 294 V ${machineY + 14} H ${machineXs[2] - machineW * .38}` : `M 732 296 V ${machineY + 18} H ${machineXs[2] - machineW * .38}`}
                      fill="none" stroke="#4338ca" strokeWidth={1.8}/>
            </g>
        </Part>
        <path d={`M ${machineXs[0]} ${groupBox.y + groupBox.h} V ${busY} H ${machineXs[2]} M ${machineXs[1]} ${groupBox.y + groupBox.h} V ${busY} M ${machineXs[2]} ${groupBox.y + groupBox.h} V ${busY} M ${db[0]} ${busY} V ${db[1] - 32} M ${cache[0]} ${busY} V ${cache[1] - 32}`}
              fill="none" stroke="#818cf8" strokeWidth={2}/>
        <Part id="database">
            <Database cx={db[0]} cy={db[1]} w={tall ? 82 : 94} h={tall ? 52 : 62}/>
            <Label x={db[0]} y={db[1] + (tall ? 50 : 56)} name="db" size={tall ? 22 : 19}/>
        </Part>
        <Part id="cache">
            <Cache x={cache[0]} y={cache[1]} usedB w={tall ? 98 : 108} h={tall ? 56 : 64} labelSize={tall ? 22 : 19}/>
        </Part>
        <Part id="health-lights">
            <g data-testid="fortvax-health-legend">
                <rect x={tall ? 236 : 746} y={wall.y + 9} width={tall ? 190 : 184} height={tall ? 32 : 28} rx={16} fill="#dcfce7" stroke="#15803d" strokeWidth={1.5}/>
                <circle cx={tall ? 254 : 764} cy={wall.y + 25} r={10} fill="#15803d"/>
                <text x={tall ? 254 : 764} y={wall.y + 30} textAnchor="middle" fill="#ffffff" fontSize={13} fontWeight="bold">✓</text>
                <Label x={tall ? 342 : 848} y={wall.y + (tall ? 32 : 31)} name="health_check" color="#15803d" size={tall ? 21 : 18}/>
            </g>
            <HealthLight x={groupBox.x + groupBox.w - 18} y={groupBox.y + 20} layer="machine" status="ok" staticMode r={11}/>
            <HealthLight x={bandX + bandW + 4} y={bandY + 12} layer="service" status="ok" staticMode r={11}/>
            <HealthLight x={db[0] + (tall ? 50 : 58)} y={db[1] - 18} layer="db" status="ok" staticMode r={11}/>
            <HealthLight x={cache[0] + (tall ? 58 : 66)} y={cache[1] - 18} layer="cache" status="ok" staticMode r={11}/>
        </Part>
        <Part id="tunnel">
            <path d={tunnelPath} data-testid="fortvax-tunnel-path" data-through="firewall" stroke="#bfdbfe" strokeWidth={18} strokeLinecap="round" fill="none"/>
            <path d={tunnelPath} stroke="#2563eb" strokeWidth={2.5} fill="none"/>
            <Label x={tall ? 290 : 122} y={tall ? 508 : 506} text="WireGuard" size={tall ? 22 : 19}/>
            <Firewall x={door[0]} y={door[1]} labelX={tall ? 158 : 244} labelY={tall ? 484 : 572} labelSize={tall ? 22 : 19}/>
        </Part>
    </g>
}
