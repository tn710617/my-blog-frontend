import {useCallback, useEffect, useRef, useState} from "react";
import {useLocation, useNavigate} from "react-router";
import {isSheetHistoryEntry, setSheetNavigationGuard} from "./useBackToClose";

const GUARD_KEY = "__leaveGuard"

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

export default function useLeaveGuard(dirty) {
    const navigate = useNavigate()
    const location = useLocation()
    const [pending, setPending] = useState(null)
    const dirtyRef = useRef(dirty)
    const leavingRef = useRef(false)
    const navigateAfterPopRef = useRef(null)
    const unmountedRef = useRef(false)

    dirtyRef.current = dirty

    useEffect(() => {
        unmountedRef.current = false
        return () => {
            unmountedRef.current = true
        }
    }, [])

    useEffect(() => {
        if (!dirty) return undefined
        const handleBeforeUnload = (event) => {
            if (leavingRef.current) return
            event.preventDefault()
            event.returnValue = ""
        }
        window.addEventListener("beforeunload", handleBeforeUnload)
        return () => window.removeEventListener("beforeunload", handleBeforeUnload)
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

    useEffect(() => {
        const handlePopState = (event) => {
            if (leavingRef.current) {
                const to = navigateAfterPopRef.current
                if (to && !isGuardEntry(event.state) && !isSheetHistoryEntry(event.state)) {
                    navigateAfterPopRef.current = null
                    navigate(to)
                }
                return
            }
            if (!dirtyRef.current) return
            if (isGuardEntry(event.state) || isSheetHistoryEntry(event.state)) return
            pushGuardEntry()
            setPending({back: true})
        }
        window.addEventListener("popstate", handlePopState)
        return () => window.removeEventListener("popstate", handlePopState)
    }, [navigate])

    useEffect(() => {
        if (!dirty) return undefined
        return setSheetNavigationGuard((to) => {
            setPending({to})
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

    const leaveTo = useCallback((to) => {
        leavingRef.current = true
        const steps = entriesAbovePage()
        if (steps === 0) {
            navigate(to)
            return
        }
        navigateAfterPopRef.current = to
        window.history.go(-steps)
    }, [navigate])

    const confirmLeave = useCallback(() => {
        if (!pending) return
        if (pending.to) {
            leaveTo(pending.to)
            return
        }
        leavingRef.current = true
        window.history.go(-(entriesAbovePage() + 1))
    }, [pending, leaveTo])

    const stay = useCallback(() => setPending(null), [])

    const guardedNavigate = useCallback((to) => {
        if (dirtyRef.current) setPending({to})
        else navigate(to)
    }, [navigate])

    return {isAsking: pending !== null, confirmLeave, stay, leaveTo, navigate: guardedNavigate}
}
