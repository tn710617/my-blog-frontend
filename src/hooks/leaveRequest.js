let leaveGuard = null

export function setLeaveGuard(guard) {
    leaveGuard = guard
    return () => {
        if (leaveGuard === guard) leaveGuard = null
    }
}

export function requestLeave(request) {
    return Boolean(leaveGuard?.(request))
}
