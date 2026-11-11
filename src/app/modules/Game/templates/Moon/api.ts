import { request } from 'utils/request'

import { INITIAL_PURCHASES, INITIAL_SPEED_KMH, KM_PER_COIN, ROUTE_DISTANCE_KM } from './economy'

export const BOOST_DECAY_PER_SECOND = 1.5

export interface FlightState {
    distanceKm: number
    incomeDistance: number
    speedKmh: number
    purchases: typeof INITIAL_PURCHASES
    coins: number
    totalEarnedCoins: number
    spentCoins: number
    started: boolean
    /** Unix timestamp in milliseconds. */
    savedAt: number
}

export interface FlightResponse {
    state: FlightState
    backgroundDistanceKm: number
}

export function advanceState(state: FlightState, now: number): FlightState {
    if (!state.started) return { ...state, savedAt: now }
    const seconds = Math.max(0, now - state.savedAt) / 1000
    const baseSpeed = INITIAL_SPEED_KMH * (1 + state.purchases.engine)
    const extra = Math.max(0, state.speedKmh - baseSpeed)
    const decay = Math.exp(-BOOST_DECAY_PER_SECOND * seconds)
    const distanceKm = Math.min(
        ROUTE_DISTANCE_KM,
        state.distanceKm + (baseSpeed * seconds + (extra * (1 - decay)) / BOOST_DECAY_PER_SECOND) / 3600
    )
    const travelled = distanceKm - state.distanceKm
    const incomeDistance = state.incomeDistance + travelled * (1 + state.purchases.income)
    const totalEarnedCoins = Math.floor(incomeDistance / KM_PER_COIN)
    return {
        ...state,
        distanceKm,
        incomeDistance,
        totalEarnedCoins,
        coins: totalEarnedCoins - state.spentCoins,
        speedKmh: distanceKm >= ROUTE_DISTANCE_KM ? 0 : baseSpeed + extra * decay,
        savedAt: Math.max(now, state.savedAt),
    }
}

interface ApiResponse {
    data?: {
        [key: string]: unknown
        distanceKm: number
        speedKmh: number
        coins: number
        totalEarnedCoins: number
        spentCoins: number
        savedAt: number
        backgroundDistanceKm: number
        started: boolean
        kmUntilNextCoin?: number
        purchases: { [key: string]: number; engine: number; scroll: number; income: number }
    }
}
function parseResponse(response: ApiResponse): FlightResponse {
    const data = response?.data
    if (!data || typeof data !== 'object') throw new Error('/games/moon: отсутствует объект data')
    const numericFields = [
        'distanceKm',
        'speedKmh',
        'coins',
        'totalEarnedCoins',
        'spentCoins',
        'savedAt',
        'backgroundDistanceKm',
    ]
    const invalid = numericFields.filter((key) => {
        const value = data[key]
        return typeof value !== 'number' || !Number.isFinite(value) || value < 0
    })
    if (typeof data.started !== 'boolean') invalid.push('started')
    for (const kind of ['engine', 'scroll', 'income']) {
        if (!Number.isSafeInteger(data.purchases?.[kind]) || data.purchases[kind] < 0) {
            invalid.push(`purchases.${kind}`)
        }
    }
    if (invalid.length) throw new Error(`/games/moon: неверные или отсутствующие поля: ${invalid.join(', ')}`)
    // Compatibility for the existing local simulation. Exact fractional
    // reward progress requires kmUntilNextCoin from the backend.
    const multiplier = 1 + data.purchases.income
    const fraction =
        typeof data.kmUntilNextCoin === 'number'
            ? Math.max(0, Math.min(KM_PER_COIN, KM_PER_COIN - data.kmUntilNextCoin * multiplier))
            : 0
    const state: FlightState = {
        distanceKm: data.distanceKm,
        speedKmh: data.speedKmh,
        coins: data.coins,
        totalEarnedCoins: data.totalEarnedCoins,
        spentCoins: data.spentCoins,
        incomeDistance:
            typeof data.incomeDistanceKm === 'number'
                ? data.incomeDistanceKm
                : data.totalEarnedCoins * KM_PER_COIN + fraction,
        purchases: { ...data.purchases, spent: data.spentCoins },
        started: data.started,
        savedAt: data.savedAt,
    }
    return { state, backgroundDistanceKm: data.backgroundDistanceKm }
}
const MOON_REQUEST_TIMEOUT_MS = 15_000

interface PendingSave {
    state: FlightState
    promise: Promise<FlightResponse>
    resolve: (response: FlightResponse) => void
    reject: (reason?: unknown) => void
}

let activeSave: Promise<FlightResponse> | null = null
let pendingSave: PendingSave | null = null

async function saveState(state: FlightState): Promise<FlightResponse> {
    return parseResponse(
        await request('games/moon', {
            method: 'PUT',
            timeout: MOON_REQUEST_TIMEOUT_MS,
            data: {
                distanceKm: state.distanceKm,
                incomeDistanceKm: state.incomeDistance,
                speedKmh: state.speedKmh,
                purchases: {
                    engine: state.purchases.engine,
                    scroll: state.purchases.scroll,
                    income: state.purchases.income,
                },
                spentCoins: state.purchases.spent,
                started: state.started,
                savedAt: state.savedAt,
            },
        })
    )
}

function enqueueSave(state: FlightState): Promise<FlightResponse> {
    if (pendingSave) {
        pendingSave.state = state
        return pendingSave.promise
    }

    if (!activeSave) {
        const operation = saveState(state)
        activeSave = operation
        const release = () => {
            activeSave = null
            if (!pendingSave) return
            const next = pendingSave
            pendingSave = null
            const nextOperation = saveState(next.state)
            activeSave = nextOperation
            void nextOperation.then(next.resolve, next.reject)
            void nextOperation.then(release, release)
        }
        void operation.then(release, release)
        return operation
    }

    let resolve!: (response: FlightResponse) => void
    let reject!: (reason?: unknown) => void
    const promise = new Promise<FlightResponse>((resolvePromise, rejectPromise) => {
        resolve = resolvePromise
        reject = rejectPromise
    })
    pendingSave = { state, promise, resolve, reject }
    return promise
}

export const moonApi = {
    async load(signal?: AbortSignal): Promise<FlightResponse> {
        return parseResponse(await request('games/moon', { method: 'GET', signal, timeout: MOON_REQUEST_TIMEOUT_MS }))
    },
    async save(state: FlightState): Promise<FlightResponse> {
        return enqueueSave(state)
    },
}
