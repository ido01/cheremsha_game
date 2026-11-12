import React, { useEffect, useRef } from 'react'

import type { FlightState } from '../api'
import { ROUTE_DISTANCE_KM } from '../economy'
import { getBaseSpeed } from '../utils/flight'
import type { MoonImages, Star } from '../utils/scene'
import {
    BOOST_FIRE_FULL_SPEED_KMH,
    createMoonImages,
    createStars,
    drawScene,
    FIRE_FLICKER_BASE_RATE,
    FIRE_FLICKER_BOOST_GAIN,
    FIRE_OPACITY_BOOST_REDUCTION,
    releaseMoonImages,
} from '../utils/scene'

const HUD_UPDATE_INTERVAL_MS = 100

export interface AnimationControl {
    start: () => void
    stop: () => void
    draw: () => void
}

interface UseMoonCanvasOptions {
    loading: boolean
    canvasRef: React.RefObject<HTMLCanvasElement | null>
    runningRef: React.RefObject<boolean>
    distanceRef: React.RefObject<number>
    visualDistanceRef: React.RefObject<number>
    speedRef: React.RefObject<number>
    purchasesRef: React.RefObject<FlightState['purchases']>
    lastUpdateRef: React.RefObject<number | null>
    boostActiveRef: React.RefObject<boolean>
    arrivalSavedRef: React.RefObject<boolean>
    boostSaveTimerRef: React.RefObject<ReturnType<typeof setTimeout> | null>
    animationControlRef: React.RefObject<AnimationControl | null>
    advanceFlight: (time: number) => void
    persist: () => void
    activateBoost: (scrollPixels?: number) => void
    onHudUpdate: (distanceKm: number, speedKmh: number) => void
    onFpsUpdate: (fps: number) => void
}

export function useMoonCanvas(options: UseMoonCanvasOptions) {
    const {
        loading,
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
        onHudUpdate,
        onFpsUpdate,
    } = options
    const imagesRef = useRef<MoonImages | null>(null)
    const callbacksRef = useRef({ advanceFlight, persist, activateBoost, onHudUpdate, onFpsUpdate })
    callbacksRef.current = { advanceFlight, persist, activateBoost, onHudUpdate, onFpsUpdate }

    useEffect(() => {
        const images = createMoonImages()
        imagesRef.current = images
        return () => {
            releaseMoonImages(images)
            imagesRef.current = null
        }
    }, [])

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const context = canvas.getContext('2d')
        if (!context) return
        const images = imagesRef.current
        if (!images) return
        let animationFrame = 0
        let isLoopRunning = false
        let firePhase = Math.PI / 2
        let lastRenderTime: number | null = null
        let framesInPeriod = 0
        let fpsPeriodStartedAt = performance.now()
        let lastHudUpdateAt = performance.now() - HUD_UPDATE_INTERVAL_MS
        let wasArrived = false
        let viewportWidth = 0
        let viewportHeight = 0
        let pixelRatio = 0
        let stars: Star[] = []
        lastUpdateRef.current = performance.now()

        const resizeCanvas = (width: number, height: number) => {
            if (width <= 0 || height <= 0) {
                viewportWidth = width
                viewportHeight = height
                stars = []
                return
            }
            const sizeChanged = viewportWidth !== width || viewportHeight !== height
            const nextPixelRatio = window.devicePixelRatio || 1
            const backingWidth = Math.round(width * nextPixelRatio)
            const backingHeight = Math.round(height * nextPixelRatio)
            if (canvas.width !== backingWidth || canvas.height !== backingHeight || pixelRatio !== nextPixelRatio) {
                canvas.width = backingWidth
                canvas.height = backingHeight
                context.setTransform(nextPixelRatio, 0, 0, nextPixelRatio, 0, 0)
            }
            viewportWidth = width
            viewportHeight = height
            pixelRatio = nextPixelRatio
            if (sizeChanged) stars = createStars(width, height)
        }

        const drawFrame = (time: number, boostSpeedKmh: number, fireOpacity: number) => {
            drawScene(
                context,
                viewportWidth,
                viewportHeight,
                stars,
                images,
                visualDistanceRef.current,
                time,
                boostSpeedKmh,
                fireOpacity
            )
        }

        const drawCurrentScene = (time: number) => {
            const baseSpeed = getBaseSpeed(purchasesRef.current)
            const boostSpeedKmh = Math.max(0, speedRef.current - baseSpeed)
            const fireBoost = Math.min(1, Math.max(0, boostSpeedKmh / BOOST_FIRE_FULL_SPEED_KMH))
            const fireOpacity = ((Math.sin(firePhase) + 1) / 2) * (1 - fireBoost * FIRE_OPACITY_BOOST_REDUCTION)
            drawFrame(time, boostSpeedKmh, fireOpacity)
        }

        const render = (time: number) => {
            if (document.hidden || !runningRef.current) {
                isLoopRunning = false
                animationFrame = 0
                return
            }
            callbacksRef.current.advanceFlight(time)
            const arrived = distanceRef.current >= ROUTE_DISTANCE_KM
            const arrivedNow = arrived && !wasArrived
            wasArrived = arrived
            const baseSpeed = getBaseSpeed(purchasesRef.current)
            // Exponential decay never reaches zero exactly; finish the boost
            // once its remaining contribution is below 0.1 km/h.
            const boostEnded = boostActiveRef.current && (arrived || speedRef.current - baseSpeed < 0.1)
            if (boostEnded) {
                boostActiveRef.current = false
                speedRef.current = arrived ? 0 : baseSpeed
            }
            if (boostEnded || (arrived && !arrivalSavedRef.current)) {
                arrivalSavedRef.current = arrived
                if (boostSaveTimerRef.current !== null) {
                    clearTimeout(boostSaveTimerRef.current)
                    boostSaveTimerRef.current = null
                }
                callbacksRef.current.persist()
            }
            const frameSeconds =
                lastRenderTime === null ? 0 : Math.min(0.1, Math.max(0, (time - lastRenderTime) / 1000))
            lastRenderTime = time
            const boostSpeedKmh = Math.max(0, speedRef.current - baseSpeed)
            const fireBoost = Math.min(1, Math.max(0, boostSpeedKmh / BOOST_FIRE_FULL_SPEED_KMH))
            firePhase += frameSeconds * FIRE_FLICKER_BASE_RATE * (1 + fireBoost * FIRE_FLICKER_BOOST_GAIN)
            const fireOpacity = ((Math.sin(firePhase) + 1) / 2) * (1 - fireBoost * FIRE_OPACITY_BOOST_REDUCTION)
            if (arrivedNow || time - lastHudUpdateAt >= HUD_UPDATE_INTERVAL_MS) {
                lastHudUpdateAt = time
                callbacksRef.current.onHudUpdate(distanceRef.current, speedRef.current)
            }
            const nextPixelRatio = window.devicePixelRatio || 1
            if (nextPixelRatio !== pixelRatio) resizeCanvas(viewportWidth, viewportHeight)
            drawFrame(time, boostSpeedKmh, fireOpacity)
            framesInPeriod += 1
            const fpsElapsed = time - fpsPeriodStartedAt
            if (fpsElapsed >= 1000) {
                callbacksRef.current.onFpsUpdate(Math.round((framesInPeriod * 1000) / fpsElapsed))
                framesInPeriod = 0
                fpsPeriodStartedAt = time
            }
            animationFrame = requestAnimationFrame(render)
        }

        const stop = () => {
            if (animationFrame !== 0) cancelAnimationFrame(animationFrame)
            animationFrame = 0
            isLoopRunning = false
        }

        const start = () => {
            if (isLoopRunning || document.hidden || !runningRef.current) return
            isLoopRunning = true
            lastRenderTime = null
            framesInPeriod = 0
            fpsPeriodStartedAt = performance.now()
            animationFrame = requestAnimationFrame(render)
        }

        const draw = () => {
            const nextPixelRatio = window.devicePixelRatio || 1
            if (nextPixelRatio !== pixelRatio) resizeCanvas(viewportWidth, viewportHeight)
            drawCurrentScene(performance.now())
        }

        animationControlRef.current = { start, stop, draw }

        resizeCanvas(canvas.clientWidth, canvas.clientHeight)
        drawCurrentScene(performance.now())
        const resizeObserver = new ResizeObserver(([entry]) => {
            if (!entry) return
            resizeCanvas(entry.contentRect.width, entry.contentRect.height)
            drawCurrentScene(performance.now())
        })
        resizeObserver.observe(canvas)
        if (runningRef.current && !document.hidden) start()

        const onVisibilityChange = () => {
            if (document.hidden) {
                stop()
            } else if (runningRef.current) {
                start()
            } else {
                drawCurrentScene(performance.now())
            }
        }

        const handleWheel = (event: WheelEvent) => {
            if (event.ctrlKey || event.deltaY === 0) return
            event.preventDefault()
            const unitPixels = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1
            callbacksRef.current.activateBoost(Math.abs(event.deltaY) * unitPixels)
        }
        document.addEventListener('visibilitychange', onVisibilityChange)
        canvas.addEventListener('wheel', handleWheel, { passive: false })
        return () => {
            stop()
            animationControlRef.current = null
            resizeObserver.disconnect()
            document.removeEventListener('visibilitychange', onVisibilityChange)
            if (boostSaveTimerRef.current !== null) clearTimeout(boostSaveTimerRef.current)
            canvas.removeEventListener('wheel', handleWheel)
        }
    }, [loading])
}
