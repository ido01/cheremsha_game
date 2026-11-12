import { useCallback, useEffect, useRef, useState } from 'react'

import type { FlightResponse } from '../api'
import { moonApi } from '../api'
import type { Upgrade } from '../economy'
import { INITIAL_PURCHASES, INITIAL_SPEED_KMH, ROUTE_DISTANCE_KM, SCROLL_SPEED_GAIN, upgradePrice } from '../economy'
import { advanceFlightStep, getBaseSpeed } from '../utils/flight'
import type { AnimationControl } from './useMoonCanvas'

const BOOST_SPEED_KMH = 900000
const PERIODIC_SAVE_INTERVAL_MS = 30000
const MAX_SAVE_FAILURES = 10

export function useMoonGame() {
    const [welcome, setWelcome] = useState<FlightResponse | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [distanceKm, setDistanceKm] = useState(0)
    const [speedKmh, setSpeedKmh] = useState(INITIAL_SPEED_KMH)
    const [shopOpen, setShopOpen] = useState(false)
    const [leaderboardOpen, setLeaderboardOpen] = useState(false)
    const [coins, setCoins] = useState(0)
    const [coinPopKey, setCoinPopKey] = useState(0)
    const [purchases, setPurchases] = useState({ ...INITIAL_PURCHASES })

    const runningRef = useRef(false)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const coinsRef = useRef(0)
    const previousCoinsRef = useRef<number | null>(null)
    const purchasesRef = useRef(purchases)
    const incomeDistanceRef = useRef(0)
    const distanceRef = useRef(0)
    const visualDistanceRef = useRef(0)
    const speedRef = useRef(INITIAL_SPEED_KMH)
    const lastUpdateRef = useRef<number | null>(null)
    const boostSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const boostActiveRef = useRef(false)
    const arrivalSavedRef = useRef(false)
    const purchaseRevisionRef = useRef(0)
    const saveFailuresRef = useRef(0)
    const aliveRef = useRef(true)
    const animationControlRef = useRef<AnimationControl | null>(null)

    const advanceFlight = useCallback((time: number) => {
        const realSeconds = Math.max(0, (time - (lastUpdateRef.current ?? time)) / 1000)
        lastUpdateRef.current = time
        if (!runningRef.current) return

        const next = advanceFlightStep({
            distanceKm: distanceRef.current,
            visualDistanceKm: visualDistanceRef.current,
            incomeDistance: incomeDistanceRef.current,
            speedKmh: speedRef.current,
            purchases: purchasesRef.current,
            realSeconds,
        })
        distanceRef.current = next.distanceKm
        visualDistanceRef.current = next.visualDistanceKm
        incomeDistanceRef.current = next.incomeDistance
        speedRef.current = next.speedKmh
    }, [])

    const persist = useCallback(() => {
        if (!runningRef.current) return
        advanceFlight(performance.now())
        const purchaseRevision = purchaseRevisionRef.current
        void moonApi
            .save({
                distanceKm: distanceRef.current,
                incomeDistance: incomeDistanceRef.current,
                speedKmh: speedRef.current,
                purchases: { ...purchasesRef.current },
                coins: coinsRef.current,
                totalEarnedCoins: coinsRef.current + purchasesRef.current.spent,
                spentCoins: purchasesRef.current.spent,
                started: true,
                savedAt: Date.now(),
            })
            .then(({ state }) => {
                if (!aliveRef.current) return
                saveFailuresRef.current = 0
                // A response from a request started before the latest purchase
                // must not roll back the optimistically updated shop state.
                if (purchaseRevision !== purchaseRevisionRef.current) return
                coinsRef.current = state.coins
                setCoins(state.coins)
                purchasesRef.current = state.purchases
                setPurchases(state.purchases)
            })
            .catch(() => {
                if (!aliveRef.current) return
                saveFailuresRef.current += 1
                if (saveFailuresRef.current >= MAX_SAVE_FAILURES) {
                    runningRef.current = false
                    animationControlRef.current?.stop()
                    setError(
                        'Не удалось сохранить полёт в API после нескольких попыток. Перезагрузите игру для восстановления серверного состояния.'
                    )
                }
            })
    }, [advanceFlight])

    const activateBoost = useCallback(
        (scrollPixels = 100) => {
            advanceFlight(performance.now())
            if (!runningRef.current || distanceRef.current >= ROUTE_DISTANCE_KM) return
            speedRef.current = Math.min(
                BOOST_SPEED_KMH,
                speedRef.current + scrollPixels * SCROLL_SPEED_GAIN * (1 + purchasesRef.current.scroll)
            )
            boostActiveRef.current = true
            if (boostSaveTimerRef.current !== null) clearTimeout(boostSaveTimerRef.current)
            boostSaveTimerRef.current = setTimeout(() => {
                boostSaveTimerRef.current = null
                persist()
            }, 250)
        },
        [advanceFlight, persist]
    )

    const buyUpgrade = useCallback(
        (kind: Upgrade) => {
            advanceFlight(performance.now())
            if (!runningRef.current) return
            const current = purchasesRef.current
            const price = upgradePrice(current[kind])
            if (price > coinsRef.current) return
            if (distanceRef.current >= ROUTE_DISTANCE_KM) return
            const next = { ...current, [kind]: current[kind] + 1, spent: current.spent + price }
            const nextCoins = coinsRef.current - price
            purchaseRevisionRef.current += 1
            coinsRef.current = nextCoins
            purchasesRef.current = next
            setCoins(nextCoins)
            setPurchases(next)
            persist()
        },
        [advanceFlight, persist]
    )

    const startFlight = useCallback(() => {
        if (!runningRef.current) {
            lastUpdateRef.current = performance.now()
            runningRef.current = true
            animationControlRef.current?.start()
        }
        persist()
        setWelcome(null)
    }, [persist])

    const updateHud = useCallback((nextDistanceKm: number, nextSpeedKmh: number) => {
        setDistanceKm(nextDistanceKm)
        setSpeedKmh(nextSpeedKmh)
    }, [])

    useEffect(() => {
        aliveRef.current = true
        let cancelled = false
        const loadController = new AbortController()
        void moonApi
            .load(loadController.signal)
            .then((response) => {
                if (cancelled) return
                const state = response.state
                distanceRef.current = state.distanceKm
                visualDistanceRef.current = state.distanceKm
                incomeDistanceRef.current = state.incomeDistance
                speedRef.current = state.speedKmh
                boostActiveRef.current = state.speedKmh > getBaseSpeed(state.purchases)
                arrivalSavedRef.current = state.distanceKm >= ROUTE_DISTANCE_KM
                purchasesRef.current = state.purchases
                setDistanceKm(state.distanceKm)
                setSpeedKmh(state.speedKmh)
                setPurchases(state.purchases)
                coinsRef.current = state.coins
                previousCoinsRef.current = state.coins
                setCoins(state.coins)
                lastUpdateRef.current = performance.now()
                runningRef.current = state.started
                if (state.started && !document.hidden) {
                    animationControlRef.current?.start()
                } else {
                    animationControlRef.current?.draw()
                }
                if (!state.started || response.backgroundDistanceKm > 0) {
                    setWelcome(response)
                } else {
                    setWelcome(null)
                }
                setLoading(false)
            })
            .catch((loadError: unknown) => {
                if (!cancelled) {
                    setLoading(false)
                    setError(loadError instanceof Error ? loadError.message : 'Не удалось загрузить полёт из API.')
                }
            })
        const interval = window.setInterval(persist, PERIODIC_SAVE_INTERVAL_MS)
        const onHide = () => {
            if (document.hidden) persist()
        }
        window.addEventListener('pagehide', persist)
        document.addEventListener('visibilitychange', onHide)
        return () => {
            cancelled = true
            loadController.abort()
            persist()
            aliveRef.current = false
            runningRef.current = false
            window.clearInterval(interval)
            window.removeEventListener('pagehide', persist)
            document.removeEventListener('visibilitychange', onHide)
        }
    }, [persist])

    useEffect(() => {
        const previous = previousCoinsRef.current
        previousCoinsRef.current = coins
        if (previous !== null && coins > previous) {
            setCoinPopKey((value) => value + 1)
        }
    }, [coins])

    return {
        welcome,
        loading,
        error,
        distanceKm,
        speedKmh,
        shopOpen,
        leaderboardOpen,
        coins,
        coinPopKey,
        purchases,
        setShopOpen,
        setLeaderboardOpen,
        startFlight,
        buyUpgrade,
        canvasRef,
        runningRef,
        distanceRef,
        visualDistanceRef,
        speedRef,
        purchasesRef,
        lastUpdateRef,
        boostActiveRef,
        arrivalSavedRef,
        boostSaveTimerRef,
        animationControlRef,
        advanceFlight,
        persist,
        activateBoost,
        updateHud,
    }
}
