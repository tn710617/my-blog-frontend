import {useCallback, useEffect, useRef, useState} from "react";
import {useLocation, useNavigate} from "react-router";
import {isSheetHistoryEntry} from "./useBackToClose";
import {setLeaveGuard} from "./leaveRequest";

const GUARD_KEY = "__leaveGuard"

export const BACK_FALLBACK_MS = 1000

const isGuardEntry = (state = window.history.state) => Boolean(state && state[GUARD_KEY])

const pushGuardEntry = () => {
    window.history.pushState({...(window.history.state ?? {}), [GUARD_KEY]: true}, "")
}

const entriesAbovePage = () => {
    const state = window.history.state
    return (isGuardEntry(state) ? 1 : 0) + (isGuardEntry(state) && isSheetHistoryEntry(state) ? 1 : 0)
}

const linkTarget = (event) => {
    if (event.defaultPrevented || event.button !== 0) return null
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
    const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null
    if (!anchor || anchor.hasAttribute("download")) return null
    if (anchor.target && anchor.target !== "_self") return null
    const url = new URL(anchor.href, window.location.href)
    if (url.origin !== window.location.origin) return null
    return url
}

const pathOf = (to) => {
    const url = new URL(to, window.location.origin)
    return url.pathname + url.search
}

export default function useLeaveGuard(dirty) {
    const navigate = useNavigate()
    const location = useLocation()
    const [pending, setPending] = useState(null)
    const dirtyRef = useRef(dirty)
    const leavingRef = useRef(false)
    const unloadingRef = useRef(false)
    const afterPopRef = useRef(null)
    const fallbackTimerRef = useRef(null)
    const unmountedRef = useRef(false)
    const currentPathRef = useRef(location.pathname + location.search)

    dirtyRef.current = dirty
    currentPathRef.current = location.pathname + location.search

    useEffect(() => {
        unmountedRef.current = false
        return () => {
            unmountedRef.current = true
            clearTimeout(fallbackTimerRef.current)
        }
    }, [])

    const resumeGuard = useCallback(() => {
        leavingRef.current = false
        afterPopRef.current = null
        clearTimeout(fallbackTimerRef.current)
        if (dirtyRef.current && !isGuardEntry() && !isSheetHistoryEntry()) pushGuardEntry()
    }, [])

    useEffect(() => {
        if (!dirty) return undefined
        const handleBeforeUnload = (event) => {
            if (leavingRef.current) {
                unloadingRef.current = true
                return
            }
            event.preventDefault()
            event.returnValue = ""
        }
        const handlePageHide = () => {
            unloadingRef.current = true
        }
        window.addEventListener("beforeunload", handleBeforeUnload)
        window.addEventListener("pagehide", handlePageHide)
        return () => {
            window.removeEventListener("beforeunload", handleBeforeUnload)
            window.removeEventListener("pagehide", handlePageHide)
        }
    }, [dirty])

    useEffect(() => {
        if (!dirty) return undefined
        if (!isGuardEntry()) pushGuardEntry()
        return () => {
            queueMicrotask(() => {
                if (dirtyRef.current || leavingRef.current || unmountedRef.current) return
                if (isGuardEntry() && !isSheetHistoryEntry()) window.history.back()
            })
        }
    }, [dirty])

    const runAfterLeave = useCallback(async (action) => {
        try {
            await action()
        } catch {
            resumeGuard()
        }
    }, [resumeGuard])

    useEffect(() => {
        const handlePopState = (event) => {
            if (leavingRef.current) {
                if (isGuardEntry(event.state) || isSheetHistoryEntry(event.state)) return
                const action = afterPopRef.current
                afterPopRef.current = null
                if (action) {
                    runAfterLeave(action)
                    return
                }
                clearTimeout(fallbackTimerRef.current)
                leavingRef.current = false
                setPending(null)
                return
            }
            if (!dirtyRef.current) return
            if (isGuardEntry(event.state) || isSheetHistoryEntry(event.state)) return
            pushGuardEntry()
            setPending({back: true})
        }
        window.addEventListener("popstate", handlePopState)
        return () => window.removeEventListener("popstate", handlePopState)
    }, [runAfterLeave])

    useEffect(() => {
        if (!dirty) return undefined
        return setLeaveGuard((request) => {
            if (request.to !== undefined && pathOf(request.to) === currentPathRef.current) return false
            setPending(request)
            return true
        })
    }, [dirty])

    useEffect(() => {
        if (!dirty) return undefined
        const handleClick = (event) => {
            const url = linkTarget(event)
            if (!url) return
            const to = url.pathname + url.search + url.hash
            if (url.pathname + url.search === location.pathname + location.search) return
            event.preventDefault()
            setPending({to})
        }
        document.addEventListener("click", handleClick, true)
        return () => document.removeEventListener("click", handleClick, true)
    }, [dirty, location.pathname, location.search])

    const leaveThen = useCallback((action) => {
        leavingRef.current = true
        const steps = entriesAbovePage()
        if (steps === 0) {
            runAfterLeave(action)
            return
        }
        afterPopRef.current = action
        window.history.go(-steps)
    }, [runAfterLeave])

    const leaveTo = useCallback((to) => leaveThen(() => navigate(to)), [leaveThen, navigate])

    const confirmLeave = useCallback(() => {
        if (!pending) return
        if (pending.to !== undefined) {
            leaveTo(pending.to)
            return
        }
        if (pending.action) {
            leaveThen(pending.action)
            return
        }
        leavingRef.current = true
        window.history.go(-(entriesAbovePage() + 1))
        clearTimeout(fallbackTimerRef.current)
        fallbackTimerRef.current = setTimeout(() => {
            if (unmountedRef.current || unloadingRef.current) return
            leaveTo("/")
        }, BACK_FALLBACK_MS)
    }, [pending, leaveTo, leaveThen])

    const stay = useCallback(() => {
        setPending(null)
        if (!leavingRef.current) return
        clearTimeout(fallbackTimerRef.current)
        if (isGuardEntry() || isSheetHistoryEntry()) resumeGuard()
    }, [resumeGuard])

    const guardedNavigate = useCallback((to) => {
        if (dirtyRef.current) setPending({to})
        else navigate(to)
    }, [navigate])

    return {isAsking: pending !== null, confirmLeave, stay, leaveTo, navigate: guardedNavigate}
}
