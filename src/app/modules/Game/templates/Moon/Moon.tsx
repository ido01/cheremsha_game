import AvTimerIcon from '@mui/icons-material/AvTimer'
import BedtimeIcon from '@mui/icons-material/Bedtime'
import CloseIcon from '@mui/icons-material/Close'
import ElectricBoltIcon from '@mui/icons-material/ElectricBolt'
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn'
import SpeedIcon from '@mui/icons-material/Speed'
import StoreIcon from '@mui/icons-material/Store'
import {
    Badge,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Paper,
    Typography,
} from '@mui/material'
import { keyframes } from '@mui/material/styles'
import React, { useEffect, useMemo, useRef } from 'react'

import { BOOST_DECAY_PER_SECOND, FlightResponse, moonApi } from './api'
import { DESTINATIONS, getDestination } from './destinations'
import {
    INITIAL_PURCHASES,
    INITIAL_SPEED_KMH,
    offlineProgressSeconds,
    ROUTE_DISTANCE_KM,
    SCROLL_SPEED_GAIN,
    timeSpeedMultiplier,
    Upgrade,
    UPGRADE_KINDS,
    upgradePrice,
} from './economy'

const VISUAL_SCALE = 120
const BOOST_SPEED_KMH = 900000
const BOOST_FIRE_FULL_SPEED_KMH = 90000
const BOOST_FIRE_EXTENSION_PX = 34
const FIRE_FLICKER_BASE_RATE = 1000 / 150
const FIRE_FLICKER_BOOST_GAIN = 3
const FIRE_OPACITY_BOOST_REDUCTION = 0.4
const PERIODIC_SAVE_INTERVAL_MS = 30000
const MAX_SAVE_FAILURES = 10
const COIN_POP_DURATION_MS = 200
const HUD_UPDATE_INTERVAL_MS = 100
const coinPop = keyframes`
    0% {
        transform: scale(1);
    }
    45% {
        transform: scale(1.35);
    }
    100% {
        transform: scale(1);
    }
`

const MOON_ASSETS = `${process.env.PUBLIC_URL}/assets/space/moon`
const COIN_IMAGE = `url(${process.env.PUBLIC_URL}/assets/moon/coin-128.png)`

function upgradeEffectHint(kind: Upgrade, level: number): string {
    switch (kind) {
        case 'engine':
            return `Скорость полёта ${Math.round(INITIAL_SPEED_KMH * (1 + level)).toLocaleString('ru-RU')} км/ч`
        case 'scroll':
            return `Множитель скролла ×${(1 + level).toLocaleString('ru-RU')}`
        case 'income':
            return `Множитель дохода ×${(1 + level).toLocaleString('ru-RU')}`
        case 'time':
            return `Скорость времени ×${timeSpeedMultiplier(level).toFixed(2)}`
        case 'offline':
            return `Учитывается ${Math.round(offlineProgressSeconds(level) / 3600)} ч в фоне`
    }
}

interface MoonImages {
    earth: HTMLImageElement
    destinations: Array<HTMLImageElement | null>
}

function createMoonImages(): MoonImages {
    const earth = new Image()
    earth.src = `${MOON_ASSETS}/earth.png`
    const destinations = DESTINATIONS.map((stop) => {
        if (!stop.image) return null
        const image = new Image()
        image.src = `${MOON_ASSETS}/${stop.image}`
        return image
    })
    return { earth, destinations }
}

function releaseMoonImages(images: MoonImages) {
    images.earth.src = ''
    images.destinations.forEach((image) => {
        if (image) image.src = ''
    })
}

function drawPlanet(
    context: CanvasRenderingContext2D,
    image: HTMLImageElement,
    x: number,
    y: number,
    radius: number,
    angle: number
) {
    if (!image.complete || !image.naturalWidth) return
    const scale = (radius * 2) / Math.max(image.naturalWidth, image.naturalHeight)
    const width = image.naturalWidth * scale
    const height = image.naturalHeight * scale
    context.save()
    context.translate(x, y)
    context.rotate(angle)
    context.drawImage(image, -width / 2, -height / 2, width, height)
    context.restore()
}

function mixColor(from: [number, number, number], to: [number, number, number], amount: number) {
    const red = Math.round(from[0] + (to[0] - from[0]) * amount)
    const green = Math.round(from[1] + (to[1] - from[1]) * amount)
    const blue = Math.round(from[2] + (to[2] - from[2]) * amount)
    return `rgb(${red}, ${green}, ${blue})`
}

interface Star {
    x: number
    baseY: number
    speed: number
    radius: number
    color: string
}

interface AnimationControl {
    start: () => void
    stop: () => void
    draw: () => void
}

function createStars(width: number, height: number): Star[] {
    const random = (seed: number) => Math.abs(Math.sin(seed * 12.9898) * 43_758.5453) % 1
    const count = Math.floor((width * height) / 5_000)
    const stars: Star[] = []
    for (let index = 0; index < count; index += 1) {
        stars.push({
            x: random(index + 1) * width,
            baseY: random(index + 2) * height,
            speed: 0.3 + random(index + 5) * 1.2,
            radius: random(index + 3) * 1.4 + 0.3,
            color: `rgba(255, 255, 255, ${random(index + 4) * 0.65 + 0.2})`,
        })
    }
    return stars
}

function drawScene(
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
    stars: Star[],
    images: MoonImages,
    distanceKm: number,
    animationTime: number,
    boostSpeedKmh: number,
    fireOpacity: number
) {
    if (width <= 0 || height <= 0) return

    const gradientShift = (Math.sin(animationTime / 2_500) + 1) / 2
    const gradient = context.createLinearGradient(0, 0, width, height)
    gradient.addColorStop(0, mixColor([3, 7, 22], [5, 9, 29], gradientShift))
    gradient.addColorStop(0.55, mixColor([11, 21, 51], [16, 28, 66], gradientShift))
    gradient.addColorStop(1, mixColor([16, 29, 62], [21, 40, 89], gradientShift))
    context.fillStyle = gradient
    context.fillRect(0, 0, width, height)

    const starOffset = (distanceKm / INITIAL_SPEED_KMH) * 3600 * 62.5
    for (let index = 0; index < stars.length; index += 1) {
        const star = stars[index]
        const y = (star.baseY + starOffset * star.speed) % height
        context.fillStyle = star.color
        context.beginPath()
        context.arc(star.x, y, star.radius, 0, Math.PI * 2)
        context.fill()
    }

    const pixelsPerKm = (height * 0.85 * VISUAL_SCALE) / 384_400
    const sceneOffset = distanceKm * pixelsPerKm
    const earthY = height - 70 + sceneOffset
    const earthRadius = Math.min(height * 0.22, 92)
    const centerX = width / 2

    context.strokeStyle = 'rgba(159, 190, 255, 0.4)'
    context.setLineDash([6, 8])
    context.lineWidth = 2
    context.beginPath()
    context.moveTo(centerX, earthY - earthRadius)
    context.lineTo(centerX, 0)
    context.stroke()
    context.setLineDash([])

    drawPlanet(context, images.earth, centerX, earthY, earthRadius, animationTime / 120_000)

    const fireBoost = Math.min(1, Math.max(0, boostSpeedKmh / BOOST_FIRE_FULL_SPEED_KMH))
    const fireExtension = fireBoost * BOOST_FIRE_EXTENSION_PX
    const fireHorizontalExtension = fireExtension * 0.25
    const rocketX = centerX
    // Boost lifts the rocket by the same amount the flame stretches downwards.
    const rocketY = height - 96 - fireExtension / 3
    const visibleRocketY = Math.max(48, rocketY)
    context.save()
    context.translate(rocketX, visibleRocketY)
    const points = [
        [0, -18],
        [-18, 18],
        [0, 9],
        [18, 18],
    ]
    context.strokeStyle = '#03a9f4'
    context.fillStyle = 'rgba(3, 168, 244, 0.1)'
    context.lineWidth = 1
    context.beginPath()
    points.forEach(([x, y], index) => {
        if (index === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
    })
    context.closePath()
    context.fill()
    context.stroke()
    context.fillStyle = '#03a9f4'
    points.forEach(([x, y]) => {
        context.beginPath()
        context.arc(x, y, 2, 0, Math.PI * 2)
        context.fill()
    })

    context.lineWidth = 3
    context.strokeStyle = `rgba(255, 87, 34, ${fireOpacity})`
    context.beginPath()
    context.moveTo(-15 - fireHorizontalExtension, 26 + fireHorizontalExtension)
    context.lineTo(0, 17)
    context.lineTo(15 + fireHorizontalExtension, 26 + fireHorizontalExtension)
    context.stroke()
    context.strokeStyle = `rgba(255, 153, 0, ${fireOpacity})`
    context.fillStyle = `rgba(255, 153, 0, ${fireOpacity * fireBoost})`
    context.beginPath()
    context.moveTo(-13 - fireHorizontalExtension, 28 + fireHorizontalExtension)
    context.lineTo(0, 20)
    context.lineTo(13 + fireHorizontalExtension, 28 + fireHorizontalExtension)
    context.stroke()
    context.fill()
    // The lower flame edge closes into a diamond and stretches its bottom vertex.
    context.strokeStyle = `rgba(255, 153, 0, ${fireOpacity * fireBoost})`
    context.fillStyle = `rgba(255, 153, 0, ${fireOpacity * fireBoost})`
    context.beginPath()
    context.moveTo(-13 - fireHorizontalExtension, 28 + fireHorizontalExtension)
    context.lineTo(0, 28 + fireExtension * 2)
    context.lineTo(13 + fireHorizontalExtension, 28 + fireHorizontalExtension)
    context.stroke()
    context.fill()
    context.restore()

    context.fillStyle = 'rgba(255, 255, 255, 0.85)'
    context.font = '14px sans-serif'
    context.textAlign = 'center'
    context.fillText('Земля', centerX, earthY + earthRadius + 24)
    context.fillStyle = 'rgba(206, 220, 255, 0.7)'
    // context.font = '12px sans-serif'
    // context.fillText(`${ROUTE_DISTANCE_KM.toLocaleString('ru-RU')} км вверх`, centerX, 20)

    DESTINATIONS.forEach((stop, index) => {
        const y = Math.max(48, height - 96) - (stop.distanceKm - distanceKm) * pixelsPerKm
        if (y < -90 || y > height + 90) return
        const image = images.destinations[index]
        if (image) {
            drawPlanet(context, image, centerX, y, 34, animationTime / 180_000)
        } else {
            const glow = context.createRadialGradient(centerX, y, 0, centerX, y, 60)
            glow.addColorStop(0, '#fff9c4')
            glow.addColorStop(0.65, '#ffb300')
            glow.addColorStop(1, 'rgba(255, 152, 0, 0)')
            context.fillStyle = glow
            context.beginPath()
            context.arc(centerX, y, 60, 0, Math.PI * 2)
            context.fill()
        }
        context.fillStyle = 'rgba(255, 255, 255, 0.85)'
        context.fillText(stop.name, centerX, y + 54)
    })
}

/** Initial shell for the Moon game. Game mechanics can be added here. */
export const Moon: React.FC = () => {
    const [welcome, setWelcome] = React.useState<FlightResponse | null>(null)
    const [loading, setLoading] = React.useState(true)
    const [error, setError] = React.useState('')
    const runningRef = useRef(false)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [distanceKm, setDistanceKm] = React.useState(0)
    const [speedKmh, setSpeedKmh] = React.useState(INITIAL_SPEED_KMH)
    const [fps, setFps] = React.useState(0)
    const [shopOpen, setShopOpen] = React.useState(false)
    const [coins, setCoins] = React.useState(0)
    const coinsRef = useRef(0)
    const [coinPopKey, setCoinPopKey] = React.useState(0)
    const previousCoinsRef = useRef<number | null>(null)
    const [purchases, setPurchases] = React.useState({ ...INITIAL_PURCHASES })
    const purchasesRef = useRef(purchases)
    const incomeDistanceRef = useRef(0)
    const distanceRef = useRef(0)
    const visualDistanceRef = useRef(0)
    const speedRef = useRef(INITIAL_SPEED_KMH)
    const lastUpdateRef = useRef<number | null>(null)
    const boostSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const boostActiveRef = useRef(false)
    const arrivalSavedRef = useRef(false)
    const saveFailuresRef = useRef(0)
    const aliveRef = useRef(true)
    const animationControlRef = useRef<AnimationControl | null>(null)
    const imagesRef = useRef<MoonImages | null>(null)

    const advanceFlight = (time: number) => {
        const realSeconds = Math.max(0, (time - (lastUpdateRef.current ?? time)) / 1000)
        lastUpdateRef.current = time
        if (!runningRef.current) return
        if (distanceRef.current >= ROUTE_DISTANCE_KM) {
            speedRef.current = 0
            return
        }
        const timeMultiplier = timeSpeedMultiplier(purchasesRef.current.time)
        const seconds = realSeconds * timeMultiplier
        const baseSpeed = INITIAL_SPEED_KMH * (1 + purchasesRef.current.engine)
        const extraSpeed = speedRef.current - baseSpeed
        const decay = Math.exp(-BOOST_DECAY_PER_SECOND * seconds)
        const previousDistance = distanceRef.current
        distanceRef.current = Math.min(
            ROUTE_DISTANCE_KM,
            distanceRef.current + (baseSpeed * seconds + (extraSpeed * (1 - decay)) / BOOST_DECAY_PER_SECOND) / 3600
        )
        const travelled = distanceRef.current - previousDistance
        // The accelerated clock only affects progress; the rendered scene keeps
        // the speed it had before the upgrade.
        visualDistanceRef.current += travelled / timeMultiplier
        incomeDistanceRef.current += travelled * (1 + purchasesRef.current.income)
        speedRef.current = distanceRef.current >= ROUTE_DISTANCE_KM ? 0 : baseSpeed + extraSpeed * decay
    }

    const activateBoost = (scrollPixels = 100) => {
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
    }

    const buyUpgrade = (kind: Upgrade) => {
        advanceFlight(performance.now())
        if (!runningRef.current) return
        const current = purchasesRef.current
        const price = upgradePrice(current[kind])
        if (price > coinsRef.current) return
        if (distanceRef.current >= ROUTE_DISTANCE_KM) return
        const next = { ...current, [kind]: current[kind] + 1, spent: current.spent + price }
        purchasesRef.current = next
        setPurchases(next)
        persist()
    }

    const persist = () => {
        if (!runningRef.current) return
        advanceFlight(performance.now())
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
    }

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
                boostActiveRef.current = state.speedKmh > INITIAL_SPEED_KMH * (1 + state.purchases.engine)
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
    }, [])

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
            const baseSpeed = INITIAL_SPEED_KMH * (1 + purchasesRef.current.engine)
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
            advanceFlight(time)
            const arrived = distanceRef.current >= ROUTE_DISTANCE_KM
            const arrivedNow = arrived && !wasArrived
            wasArrived = arrived
            const baseSpeed = INITIAL_SPEED_KMH * (1 + purchasesRef.current.engine)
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
                persist()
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
                setSpeedKmh(speedRef.current)
                setDistanceKm(distanceRef.current)
            }
            const nextPixelRatio = window.devicePixelRatio || 1
            if (nextPixelRatio !== pixelRatio) resizeCanvas(viewportWidth, viewportHeight)
            drawFrame(time, boostSpeedKmh, fireOpacity)
            framesInPeriod += 1
            const fpsElapsed = time - fpsPeriodStartedAt
            if (fpsElapsed >= 1000) {
                setFps(Math.round((framesInPeriod * 1000) / fpsElapsed))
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
            activateBoost(Math.abs(event.deltaY) * unitPixels)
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

    useEffect(() => {
        const previous = previousCoinsRef.current
        previousCoinsRef.current = coins
        if (previous !== null && coins > previous) {
            setCoinPopKey((value) => value + 1)
        }
    }, [coins])

    const destination = getDestination(distanceKm)
    const destinationIndex = DESTINATIONS.indexOf(destination)
    const legStartKm = destinationIndex > 0 ? DESTINATIONS[destinationIndex - 1].distanceKm : 0
    const legProgress = Math.min(
        1,
        Math.max(0, (distanceKm - legStartKm) / Math.max(1, destination.distanceKm - legStartKm))
    )
    const goalImage = destination.image ? `${process.env.PUBLIC_URL}/assets/space/moon/${destination.image}` : null
    const earthImage = `${process.env.PUBLIC_URL}/assets/space/moon/earth.png`

    const canBuyUpgrade = useMemo(
        () => distanceKm < ROUTE_DISTANCE_KM && UPGRADE_KINDS.some((kind) => coins >= upgradePrice(purchases[kind])),
        [coins, distanceKm, purchases]
    )

    const targetRemainingKm = Math.max(0, destination.distanceKm - distanceKm)
    const travelledDistanceLabel = `${Math.floor(distanceKm).toLocaleString('ru-RU')} км`
    const remainingDistanceLabel = `${Math.ceil(targetRemainingKm).toLocaleString('ru-RU')} км`

    return (
        <Box
            sx={{
                width: '100%',
                height: '100dvh',
                flex: '1 1 auto',
                minHeight: 0,
                display: 'flex',
                alignItems: 'stretch',
                justifyContent: 'stretch',
                boxSizing: 'border-box',
                overflow: 'hidden',
            }}
        >
            <Dialog open={welcome !== null || Boolean(error)}>
                <DialogTitle>
                    <Typography variant="h4">
                        {error ? 'Упс!' : welcome?.state.started ? 'С возвращением!' : 'Moon'}
                    </Typography>
                </DialogTitle>
                <DialogContent>
                    {error ? (
                        <>
                            <Typography variant="body1">Что-то пошло не так :(</Typography>
                            <Typography>И нам очень жаль! Повторите загрузку с надеждой на иной исход.</Typography>
                        </>
                    ) : (
                        welcome && (
                            <>
                                {!welcome.state.started && (
                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                        <Typography variant="body3">Готовы долететь до Луны?</Typography>
                                        <Typography variant="body3">
                                            Стартуем с 300 км/ч. Ускоряемся скроллом и улучшениями в магазине.
                                        </Typography>
                                        <Typography variant="body3">
                                            Полет продолжится даже после выхода из игры.
                                        </Typography>
                                    </Box>
                                )}
                                {welcome.state.started && (
                                    <>
                                        <Typography variant="body3">Пока вас не было, автопилот пролетел:</Typography>
                                        <Typography variant="h6">{`${welcome.backgroundDistanceKm.toLocaleString(
                                            'ru-RU',
                                            {
                                                maximumFractionDigits: 2,
                                            }
                                        )} км`}</Typography>
                                        {welcome.backgroundCoins > 0 && (
                                            <Box
                                                sx={{
                                                    mt: 1,
                                                }}
                                            >
                                                <Typography variant="body3">Вы заработали:</Typography>
                                                <Box
                                                    sx={{
                                                        zIndex: 1,
                                                        display: 'flex',
                                                        gap: '4px',
                                                        alignItems: 'center',
                                                    }}
                                                >
                                                    <Box
                                                        sx={{ color: '#df813c', fontWeight: 'bold', fontSize: '24px' }}
                                                    >
                                                        {coins.toLocaleString('ru-RU')}
                                                    </Box>
                                                    <Box
                                                        key={coinPopKey}
                                                        sx={{
                                                            height: `${32}px`,
                                                            width: `${32}px`,
                                                            backgroundImage: COIN_IMAGE,
                                                            backgroundSize: 'cover',
                                                            transformOrigin: 'center',
                                                            animation:
                                                                coinPopKey > 0
                                                                    ? `${coinPop} ${COIN_POP_DURATION_MS}ms ease-out`
                                                                    : 'none',
                                                        }}
                                                    ></Box>
                                                </Box>
                                            </Box>
                                        )}
                                    </>
                                )}
                            </>
                        )
                    )}
                </DialogContent>
                <DialogActions>
                    {welcome && !error && (
                        <Button
                            variant="contained"
                            color={welcome.state.started ? 'warning' : 'success'}
                            sx={{ py: 1, width: '100%' }}
                            onClick={() => {
                                if (!runningRef.current) {
                                    lastUpdateRef.current = performance.now()
                                    runningRef.current = true
                                    animationControlRef.current?.start()
                                }
                                persist()
                                setWelcome(null)
                            }}
                        >
                            {welcome.state.started ? 'Продолжить' : 'Старт'}
                        </Button>
                    )}
                    {error && (
                        <Button
                            variant="contained"
                            color="error"
                            sx={{ py: 0, width: '100%' }}
                            onClick={() => window.location.reload()}
                        >
                            Повторить загрузку
                        </Button>
                    )}
                </DialogActions>
            </Dialog>
            <Paper
                square
                sx={{
                    width: '100%',
                    height: '100%',
                    flex: 1,
                    minHeight: 0,
                    boxSizing: 'border-box',
                    overflow: 'hidden',
                    position: 'relative',
                }}
            >
                <Box
                    sx={{
                        position: 'absolute',
                        zIndex: 1,
                        top: 16,
                        left: 16,
                        display: 'flex',
                        gap: '8px',
                        alignItems: 'center',
                    }}
                >
                    <Box
                        key={coinPopKey}
                        sx={{
                            height: `${32}px`,
                            width: `${32}px`,
                            backgroundImage: COIN_IMAGE,
                            backgroundSize: 'cover',
                            transformOrigin: 'center',
                            animation: coinPopKey > 0 ? `${coinPop} ${COIN_POP_DURATION_MS}ms ease-out` : 'none',
                        }}
                    ></Box>
                    <Box sx={{ color: '#e79b49', fontWeight: 'bold', fontSize: '24px' }}>
                        {coins.toLocaleString('ru-RU')}
                    </Box>
                </Box>
                <Box
                    sx={{
                        position: 'absolute',
                        top: 16,
                        left: 0,
                        width: '100%',
                        display: 'flex',
                        justifyContent: 'center',
                    }}
                >
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            borderTopLeftRadius: '50%',
                            borderTopRightRadius: '50%',
                            borderBottomLeftRadius: '8px',
                            borderBottomRightRadius: '8px',
                            p: '8px 16px',
                            backgroundColor: '#BBDEFB20',
                            color: '#BBDEFB',
                        }}
                    >
                        <Box sx={{ fontSize: '32px', fontStyle: 'italic' }}>
                            {Math.round(speedKmh).toLocaleString('ru-RU')}
                        </Box>
                        <Box sx={{ fontSize: '11px', lineHeight: '0px' }}>км/ч</Box>
                    </Box>
                </Box>
                <IconButton
                    size="large"
                    onClick={() => setShopOpen(true)}
                    sx={{ color: '#e79b49', position: 'absolute', zIndex: 2, bottom: 16, left: 16 }}
                >
                    <StoreIcon />
                    {canBuyUpgrade && (
                        <Badge
                            badgeContent={''}
                            color="error"
                            overlap="circular"
                            sx={{
                                top: '-8px',
                                right: '2px',
                                '& .MuiBadge-badge': {
                                    padding: 0,
                                    width: '8px',
                                    height: '8px',
                                    minWidth: '8px',
                                    borderRadius: '50%',
                                },
                            }}
                        />
                    )}
                </IconButton>
                <Box
                    sx={{
                        position: 'absolute',
                        zIndex: 2,
                        right: 40,
                        bottom: 16,
                        bgcolor: 'rgba(3, 7, 22, 0.78)',
                        color: 'rgba(206, 220, 255, 0.85)',
                        borderRadius: 1,
                        px: 1,
                        py: 0.5,
                        fontSize: '11px',
                        fontVariantNumeric: 'tabular-nums',
                        pointerEvents: 'none',
                    }}
                >
                    FPS: {fps}
                </Box>
                <Dialog open={shopOpen} onClose={() => setShopOpen(false)} fullWidth maxWidth="sm">
                    <DialogTitle>
                        МАГАЗИН
                        <IconButton
                            aria-label="Закрыть магазин"
                            onClick={() => setShopOpen(false)}
                            size="small"
                            sx={{ position: 'absolute', top: 8, right: 8 }}
                        >
                            <CloseIcon />
                        </IconButton>
                    </DialogTitle>
                    <DialogContent>
                        <Box
                            sx={{
                                display: 'flex',
                                gap: 2,
                                alignItems: 'center',
                                justifyContent: 'space-between',
                            }}
                        >
                            <Typography variant="body3">Улучшения полета</Typography>
                            <Box
                                sx={{
                                    zIndex: 1,
                                    display: 'flex',
                                    gap: '4px',
                                    alignItems: 'center',
                                }}
                            >
                                <Box sx={{ color: '#df813c', fontWeight: 'bold', fontSize: '24px' }}>
                                    {coins.toLocaleString('ru-RU')}
                                </Box>
                                <Box
                                    key={coinPopKey}
                                    sx={{
                                        height: `${32}px`,
                                        width: `${32}px`,
                                        backgroundImage: COIN_IMAGE,
                                        backgroundSize: 'cover',
                                        transformOrigin: 'center',
                                        animation:
                                            coinPopKey > 0 ? `${coinPop} ${COIN_POP_DURATION_MS}ms ease-out` : 'none',
                                    }}
                                ></Box>
                            </Box>
                        </Box>
                        <Box
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 2,
                                mt: 2,
                            }}
                        >
                            {UPGRADE_KINDS.map((kind) => {
                                const level = purchases[kind]
                                const price = upgradePrice(level)
                                const effectHint = upgradeEffectHint(kind, level)
                                return (
                                    <Box
                                        key={kind}
                                        sx={{
                                            border: coins < price ? '2px solid #90A4AE' : '2px solid #df813c',
                                            borderRadius: '16px',
                                            cursor: coins < price ? 'default' : 'pointer',
                                            flex: 1,
                                            display: 'flex',
                                            gap: 1,
                                            px: 1,
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                        }}
                                        onClick={() => buyUpgrade(kind)}
                                    >
                                        <Box
                                            sx={{
                                                display: 'flex',
                                                gap: 1,
                                                alignItems: 'center',
                                            }}
                                        >
                                            {kind === 'engine' && (
                                                <SpeedIcon
                                                    sx={{
                                                        fontSize: '48px',
                                                        color: coins < price ? '#90A4AE' : '#df813c',
                                                    }}
                                                />
                                            )}
                                            {kind === 'scroll' && (
                                                <ElectricBoltIcon
                                                    sx={{
                                                        fontSize: '48px',
                                                        color: coins < price ? '#90A4AE' : '#df813c',
                                                    }}
                                                />
                                            )}
                                            {kind === 'income' && (
                                                <MonetizationOnIcon
                                                    sx={{
                                                        fontSize: '48px',
                                                        color: coins < price ? '#90A4AE' : '#df813c',
                                                    }}
                                                />
                                            )}
                                            {kind === 'time' && (
                                                <AvTimerIcon
                                                    sx={{
                                                        fontSize: '48px',
                                                        color: coins < price ? '#90A4AE' : '#df813c',
                                                    }}
                                                />
                                            )}
                                            {kind === 'offline' && (
                                                <BedtimeIcon
                                                    sx={{
                                                        fontSize: '48px',
                                                        color: coins < price ? '#90A4AE' : '#df813c',
                                                    }}
                                                />
                                            )}
                                            <Box
                                                sx={{
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    gap: 0,
                                                }}
                                            >
                                                {kind === 'engine' && (
                                                    <Typography variant="body3" sx={{ fontWeight: 500 }}>
                                                        Первоначальная скорость полета
                                                    </Typography>
                                                )}
                                                {kind === 'scroll' && (
                                                    <Typography variant="body3" sx={{ fontWeight: 500 }}>
                                                        Ускорение при скролле
                                                    </Typography>
                                                )}
                                                {kind === 'income' && (
                                                    <Typography variant="body3" sx={{ fontWeight: 500 }}>
                                                        Скорость набора монет
                                                    </Typography>
                                                )}
                                                {kind === 'time' && (
                                                    <Typography variant="body3" sx={{ fontWeight: 500 }}>
                                                        Ускоритель времени
                                                    </Typography>
                                                )}
                                                {kind === 'offline' && (
                                                    <Typography variant="body3" sx={{ fontWeight: 500 }}>
                                                        Фоновый прогресс
                                                    </Typography>
                                                )}
                                                <Box
                                                    sx={{
                                                        display: 'flex',
                                                        gap: 0.5,
                                                        alignItems: 'center',
                                                    }}
                                                >
                                                    <Typography variant="body3" sx={{ fontWeight: 100 }}>
                                                        Уровень:
                                                    </Typography>
                                                    <Typography variant="h6" sx={{ lineHeight: '12px' }}>
                                                        {level}
                                                    </Typography>
                                                </Box>
                                                <Typography variant="body3" sx={{ fontWeight: 100, fontSize: '11px' }}>
                                                    {effectHint}
                                                </Typography>
                                            </Box>
                                        </Box>

                                        <Button
                                            variant="contained"
                                            color="warning"
                                            disabled={coins < price}
                                            sx={{ py: 0, px: 1 }}
                                        >
                                            {`${price.toLocaleString('ru-RU')} монет`}
                                        </Button>
                                    </Box>
                                )
                            })}
                        </Box>
                    </DialogContent>
                </Dialog>
                <canvas
                    ref={canvasRef}
                    aria-label="Путь ракеты по Солнечной системе"
                    style={{ display: 'block', width: '100%', height: '100%' }}
                />
                <Box
                    role="progressbar"
                    aria-label={`Прогресс до ${destination.name}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(legProgress * 100)}
                    sx={{
                        position: 'absolute',
                        top: 16,
                        right: 16,
                        bottom: 16,
                        width: 16,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        zIndex: 2,
                        pointerEvents: 'none',
                    }}
                >
                    <Box
                        sx={{
                            position: 'absolute',
                            top: 0,
                            right: 'calc(100% + 8px)',
                            height: 16,
                            display: 'flex',
                            alignItems: 'center',
                            color: '#fff',
                            fontSize: '11px',
                            fontWeight: 600,
                            lineHeight: 1,
                            whiteSpace: 'nowrap',
                            fontVariantNumeric: 'tabular-nums',
                            textShadow: '0 1px 3px rgba(0, 0, 0, 0.9)',
                        }}
                    >
                        {remainingDistanceLabel}
                    </Box>
                    {goalImage ? (
                        <Box
                            component="img"
                            src={goalImage}
                            alt={destination.name}
                            sx={{ display: 'block', width: 16, height: 16, objectFit: 'contain' }}
                        />
                    ) : (
                        <Box
                            title={destination.name}
                            sx={{
                                width: 16,
                                height: 16,
                                borderRadius: '50%',
                                background: 'radial-gradient(circle, #fff6c0 0%, #ffb300 55%, #ff6f00 100%)',
                                boxShadow: '0 0 6px rgba(255, 193, 7, 0.9)',
                            }}
                        />
                    )}
                    <Box
                        sx={{
                            position: 'relative',
                            width: '1px',
                            flex: 1,
                            my: '6px',
                            bgcolor: 'rgba(255, 255, 255, 0.28)',
                            borderRadius: '1px',
                        }}
                    >
                        <Box
                            sx={{
                                position: 'absolute',
                                left: 0,
                                bottom: 0,
                                width: '100%',
                                height: `${legProgress * 100}%`,
                                bgcolor: '#4fc3f7',
                                borderRadius: '1px',
                                transition: 'height 100ms linear',
                                willChange: 'height',
                            }}
                        />
                        <Box
                            sx={{
                                position: 'absolute',
                                left: '50%',
                                bottom: `${legProgress * 100}%`,
                                width: 0,
                                height: 0,
                                borderTop: '5px solid transparent',
                                borderBottom: '5px solid transparent',
                                borderLeft: '9px solid #03a9f4',
                                transform: 'translate(-100%, 50%)',
                                filter: 'drop-shadow(0 0 3px rgba(3, 169, 244, 0.9))',
                                transition: 'bottom 100ms linear',
                                willChange: 'bottom',
                            }}
                        />
                        <Box
                            sx={{
                                position: 'absolute',
                                right: 16,
                                bottom: `${legProgress * 100}%`,
                                transform: 'translateY(50%)',
                                color: '#fff',
                                fontSize: '11px',
                                fontWeight: 600,
                                lineHeight: 1,
                                whiteSpace: 'nowrap',
                                fontVariantNumeric: 'tabular-nums',
                                textShadow: '0 1px 3px rgba(0, 0, 0, 0.9)',
                                transition: 'bottom 100ms linear',
                                willChange: 'bottom',
                            }}
                        >
                            {travelledDistanceLabel}
                        </Box>
                    </Box>
                    <Box
                        component="img"
                        src={earthImage}
                        alt="Земля"
                        sx={{ display: 'block', width: 16, height: 16, objectFit: 'contain' }}
                    />
                </Box>
            </Paper>
        </Box>
    )
}
