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
                    const lineColor = isFailedHost ? "#94a3b8" : (isTakeover || isNewMachine ? "#15803d" : "#2563eb")
                    return <g key={i}>
                        <polyline points={points.map(p => p.join(',')).join(' ')} fill="none" stroke={lineColor} strokeWidth={2.5} strokeDasharray={isFailedHost ? "6 5" : undefined}/>
                        <RouteLine from={[x, branchY]} to={[x, machineTop]} color={lineColor} dashed={isFailedHost}/>
                        <Machine x={x} y={machineY} w={machineW} h={machineH}
                                 count={isScale ? 3 : (isTakeover ? 3 : 2)}
                                 failedContainer={isFailedHost ? 1 : -1}
                                 addedContainer={isScale && !isNewMachine ? 2 : -1}
                                 added={isNewMachine}
                                 labelSize={isScale && tall ? 16 : 19}/>
                        {!isFailedHost && <FlowDots paths={points.slice(1).map((to, idx) => ({from: points[idx], to})).filter(({from, to}) => from[0] !== to[0] || from[1] !== to[1])}
                                                    duration={.5} delay={isNewMachine ? 2.4 : i * .3} stagger={.5}
                                                    color={isTakeover || isNewMachine ? "#16a34a" : "#2563eb"} loop={false}/>}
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
            {id: "machine", x: 145, y: 155, status: "ok", delay: .4},
            {id: "service", x: 145, y: 265, status: "fail", delay: 1.1},
            {id: "db", x: 145, y: 375, status: "ok", delay: 1.8},
            {id: "cache", x: 145, y: 485, status: "ok", delay: 2.3},
        ]
        const cardW = tall ? 164 : 210, cardH = tall ? 66 : 74
        const logBox = tall ? {x: 130, y: 298, w: 168, h: 56} : {x: 370, y: 230, w: 190, h: 72}
        const engPos = tall ? [115, 444] : [755, 290]
        const failLayer = layers[1]
        const toLogs = tall
            ? [[failLayer.x + cardW / 2, failLayer.y], [416, failLayer.y], [416, logBox.y + logBox.h / 2], [logBox.x + logBox.w, logBox.y + logBox.h / 2]]
            : [[failLayer.x + cardW / 2, failLayer.y], [logBox.x, logBox.y + logBox.h / 2]]
        const toPhone = tall
            ? [[logBox.x + logBox.w / 2, logBox.y + logBox.h], [logBox.x + logBox.w / 2, 382], [engPos[0] + 53, 382], [engPos[0] + 53, engPos[1] - 42]]
            : [[logBox.x + logBox.w, logBox.y + logBox.h / 2], [engPos[0] - 26, logBox.y + logBox.h / 2]]
        return <g>
            <Label x={tall ? 220 : 145} y={tall ? 44 : 84} name="health_check" color="#0f766e" size={22}/>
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
                    <PersonWithPhone cx={0} cy={0} s={tall ? 66 : 92}/>
                    <Label x={0} y={tall ? 62 : 84} name="engineer" size={20}/>
                    <g data-testid="fortvax-engineer-phone" role="group" aria-label={intl.formatMessage({id: "demo.fortvax.prop.engineer_phone"})}>
                        <PhoneFrame x={tall ? 34 : 48} y={tall ? -40 : -52} w={tall ? 38 : 48} h={tall ? 62 : 78}/>
                        <g style={appear(4)}>
                            <rect x={tall ? 78 : 102} y={tall ? -34 : -42} width={tall ? 102 : 104} height={36} rx={8} fill="#fee2e2" stroke="#dc2626" strokeWidth={2.5}/>
                            <Label x={tall ? 129 : 154} y={tall ? -10 : -18} name="alert" color="#991b1b" size={20}/>
                        </g>
                    </g>
                </g>
            </Part>
        </g>
    }

    if (stepId === "A8") {
        const wall = tall ? {x: 16, y: 148, w: 408, h: 256} : {x: 295, y: 76, w: 500, h: 420}
        const machineXs = tall ? [146, 250, 354] : [415, 555, 695]
        const machineY = tall ? 228 : 206
        const db = tall ? [232, 344] : [545, 404]
        const cache = tall ? [350, 344] : [700, 404]
        const stranger = tall ? [354, 42] : [885, 160]
        const blockX = tall ? [354, 130] : [820, 160]
        const engineerStart = tall ? [255, 470] : [100, 460]
        const tunnel = tall ? [86, 470] : [220, 460]
        const door = tall ? [86, 404] : [295, 426]
        const engineerEnd = tall ? [86, 294] : [378, 392]
        const tunnelPath = tall ? `M 255 470 H 86 V 342` : `M 100 460 H 220 V 426 H 360`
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
                <Label x={wall.x + (tall ? 96 : 112)} y={wall.y + 34} name="network" size={20}/>
            </Part>
            <Part id="inside-assets" state="dim">
                {machineXs.map((x, i) => <Machine key={i} x={x} y={machineY} w={tall ? 80 : 96} h={tall ? 80 : 104} count={2} labelSize={16}/>)}
                <Database cx={db[0]} cy={db[1]} w={76} h={52}/>
                <Label x={db[0]} y={db[1] + 46} name="db" size={17}/>
                <Cache x={cache[0]} y={cache[1]} usedB w={92} h={56} labelSize={17}/>
            </Part>
            <Part id="stranger">
                <Stranger x={stranger[0]} y={stranger[1]} labelSize={19}/>
                <g style={appear(.6)}>
                    <RouteLine from={tall ? [354, 102] : [852, 160]} to={blockX} color="#dc2626" dashed/>
                    <circle cx={blockX[0]} cy={blockX[1]} r={14} fill="#fee2e2" stroke="#dc2626" strokeWidth={2.5}/>
                    <text x={blockX[0]} y={blockX[1] + 6} textAnchor="middle" fontSize={18} fill="#dc2626" fontWeight="bold">✕</text>
                </g>
            </Part>
            <Part id="tunnel">
                <path d={tunnelPath} data-testid="fortvax-tunnel-path" data-through="firewall" stroke="#bfdbfe" strokeWidth={22} strokeLinecap="round" fill="none"/>
                <path d={tunnelPath} stroke="#2563eb" strokeWidth={2.5} fill="none"/>
                <Label x={tall ? 255 : 140} y={tall ? 508 : 532} text="WireGuard" size={20}/>
                <Firewall x={door[0]} y={door[1]} labelX={tall ? 172 : 295} labelY={tall ? 434 : 532} labelSize={20}/>
            </Part>
            <Part id="engineer">
                <g data-testid="fortvax-engineer-enters" data-destination="private-network" transform={`translate(${engineerEnd[0]},${engineerEnd[1]})`} style={movement}>
                    <PersonWithPhone cx={0} cy={0} s={tall ? 56 : 74}/>
                    <Label x={0} y={tall ? 52 : 68} name="engineer" size={20}/>
                </g>
            </Part>
        </g>
    }

    const wall = tall ? {x: 12, y: 118, w: 416, h: 332} : {x: 250, y: 42, w: 690, h: 492}
    const user = tall ? [60, 48] : [62, 146]
    const lb = tall ? [214, 48] : [162, 232]
    const groupBox = tall ? {x: 24, y: 156, w: 392, h: 174} : {x: 274, y: 88, w: 642, h: 248}
    const clusterBox = tall ? {x: 34, y: 184, w: 372, h: 138} : {x: 292, y: 120, w: 606, h: 204}
    const serviceBox = tall ? {x: 44, y: 210, w: 352, h: 104} : {x: 312, y: 150, w: 566, h: 162}
    const machineXs = tall ? [108, 220, 332] : [410, 595, 780]
    const machineY = tall ? 268 : 238
    const machineW = tall ? 86 : 112
    const machineH = tall ? 70 : 108
    const db = tall ? [146, 388] : [500, 450]
    const cache = tall ? [304, 388] : [730, 450]
    const busY = tall ? 340 : 370
    const door = tall ? [78, 450] : [250, 456]
    const tunnelPath = tall ? `M 192 496 H 78 V 430` : `M 86 456 H 308`
    return <g>
        <Part id="network">
            <rect x={wall.x} y={wall.y} width={wall.w} height={wall.h} rx={12} fill="#f8fafc" stroke="#94a3b8" strokeWidth={3}/>
            <Wall x={wall.x} y={wall.y} w={wall.w} h={8}/>
            <Wall x={wall.x} y={wall.y + wall.h - 8} w={wall.w} h={8}/>
            <Label x={wall.x + (tall ? 84 : 112)} y={wall.y + 28} name="network" size={tall ? 17 : 20}/>
        </Part>
        <Part id="user">
            <PersonWithPhone cx={user[0]} cy={user[1]} s={tall ? 48 : 74}/>
            <Label x={user[0]} y={user[1] + (tall ? 46 : 68)} name="user" size={tall ? 17 : 19}/>
            <RouteLine from={tall ? [94, 48] : [96, 174]} to={tall ? [168, 48] : [132, 208]} color="#2563eb"/>
        </Part>
        <Part id="load-balancer">
            {tall ? <g data-testid="fortvax-load-balancer">
                <path d={`M ${lb[0] - 38} ${lb[1] - 18} H ${lb[0] + 38} L ${lb[0] + 14} ${lb[1] + 2} v 18 h -28 v -18 Z`} fill="#dbeafe" stroke="#2563eb" strokeWidth={3}/>
                <Label x={326} y={54} name="lb" size={17}/>
            </g> : <LoadBalancer x={lb[0]} y={lb[1]} labelSize={19}/>}
            <RouteLine from={tall ? [lb[0], 72] : [202, 232]} to={tall ? [lb[0], 156] : [274, 232]} color="#2563eb"/>
        </Part>
        <Part id="hierarchy">
            <rect x={groupBox.x} y={groupBox.y} width={groupBox.w} height={groupBox.h} rx={10} fill="#ffffff" stroke="#6366f1" strokeWidth={2} strokeDasharray="6 4"/>
            <Label x={groupBox.x + (tall ? 72 : 96)} y={groupBox.y + 20} name="machine_group" color="#4338ca" size={tall ? 14 : 16}/>
            <rect x={clusterBox.x} y={clusterBox.y} width={clusterBox.w} height={clusterBox.h} rx={8} fill="#eef2ff" stroke="#4f46e5" strokeWidth={2}/>
            <Label x={clusterBox.x + (tall ? 66 : 86)} y={clusterBox.y + 18} name="cluster" color="#3730a3" size={tall ? 14 : 16}/>
            <rect x={serviceBox.x} y={serviceBox.y} width={serviceBox.w} height={serviceBox.h} rx={6} fill="#f8fafc" stroke="#818cf8" strokeWidth={1.5}/>
            <Label x={serviceBox.x + (tall ? 38 : 52)} y={serviceBox.y + 18} name="service" color="#4338ca" size={tall ? 13 : 15}/>
            {machineXs.map((x, i) => <Machine key={i} x={x} y={machineY} w={machineW} h={machineH} count={2} hideLabel/>)}
            <Label x={tall ? 334 : 816} y={tall ? 176 : 110} name="container" color="#3730a3" size={tall ? 14 : 16}/>
        </Part>
        <path d={`M ${machineXs[0]} ${serviceBox.y + serviceBox.h} V ${busY} H ${machineXs[2]} M ${machineXs[1]} ${serviceBox.y + serviceBox.h} V ${busY} M ${machineXs[2]} ${serviceBox.y + serviceBox.h} V ${busY} M ${db[0]} ${busY} V ${db[1] - 32} M ${cache[0]} ${busY} V ${cache[1] - 32}`}
              fill="none" stroke="#818cf8" strokeWidth={2}/>
        <Part id="database">
            <Database cx={db[0]} cy={db[1]} w={tall ? 76 : 92} h={tall ? 50 : 62}/>
            <Label x={db[0]} y={db[1] + (tall ? 46 : 56)} name="db" size={tall ? 17 : 19}/>
        </Part>
        <Part id="cache">
            <Cache x={cache[0]} y={cache[1]} usedB w={tall ? 92 : 108} h={tall ? 54 : 64} labelSize={tall ? 17 : 19}/>
        </Part>
        <Part id="health-lights">
            <Label x={tall ? 350 : 865} y={tall ? 144 : 70} name="health_check" color="#15803d" size={tall ? 15 : 18}/>
            <HealthLight x={groupBox.x + groupBox.w - 16} y={groupBox.y + 18} layer="machine" status="ok" staticMode r={11}/>
            <HealthLight x={serviceBox.x + serviceBox.w - 16} y={serviceBox.y + 18} layer="service" status="ok" staticMode r={11}/>
            <HealthLight x={db[0] + (tall ? 46 : 56)} y={db[1] - 18} layer="db" status="ok" staticMode r={11}/>
            <HealthLight x={cache[0] + (tall ? 54 : 64)} y={cache[1] - 18} layer="cache" status="ok" staticMode r={11}/>
        </Part>
        <Part id="tunnel">
            <path d={tunnelPath} data-testid="fortvax-tunnel-path" data-through="firewall" stroke="#bfdbfe" strokeWidth={18} strokeLinecap="round" fill="none"/>
            <path d={tunnelPath} stroke="#2563eb" strokeWidth={2.5} fill="none"/>
            <Label x={tall ? 264 : 122} y={tall ? 502 : 504} text="WireGuard" size={tall ? 18 : 19}/>
            <Firewall x={door[0]} y={door[1]} labelX={tall ? 146 : 250} labelY={tall ? 474 : 568} labelSize={tall ? 17 : 19}/>
        </Part>
    </g>
}
