import type { IUser } from 'types/IUser'
import { request } from 'utils/request'

import { getLastReachedDestinationIndex } from './destinations'
import {
    engineSpeedMultiplier,
    INITIAL_PURCHASES,
    INITIAL_SPEED_KMH,
    KM_PER_COIN,
    offlineProgressSeconds,
    ROUTE_DISTANCE_KM,
    timeSpeedMultiplier,
    UPGRADE_KINDS,
} from './economy'
import { BOOST_DECAY_PER_SECOND } from './utils/flight'

export interface FlightState {
    distanceKm: number
    incomeDistance: number
    speedKmh: number
    purchases: typeof INITIAL_PURCHASES
    coins: number
    totalEarnedCoins: number
    spentCoins: number
    started: boolean
    /** 0-based index of the last goal the player has acknowledged. -1 means none. */
    lastCelebratedGoalIndex: number
    /** Unix timestamp in milliseconds. */
    savedAt: number
}

export interface FlightResponse {
    state: FlightState
    backgroundDistanceKm: number
    backgroundCoins: number
}

export interface MoonLeaderboardEntry extends FlightState {
    user?: IUser
}

interface MoonLeaderboardResponse {
    data: MoonLeaderboardEntry[]
}

export function advanceState(state: FlightState, now: number): FlightState {
    if (!state.started) return { ...state, savedAt: now }
    const realSeconds = Math.max(0, now - state.savedAt) / 1000
    // Offline progress only counts the purchased time window, then the game
    // clock multiplier increases the distance and earnings during that window.
    const seconds =
        Math.min(realSeconds, offlineProgressSeconds(state.purchases.offline)) *
        timeSpeedMultiplier(state.purchases.time)
    const baseSpeed = INITIAL_SPEED_KMH * engineSpeedMultiplier(state.purchases.engine)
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
        backgroundCoins: number
        started: boolean
        lastCelebratedGoalIndex?: number | null
        kmUntilNextCoin?: number
        purchases: {
            [key: string]: number | undefined
            engine: number
            scroll: number
            income: number
            time?: number
            offline?: number
        }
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
        'backgroundCoins',
    ]
    const invalid = numericFields.filter((key) => {
        const value = data[key]
        return typeof value !== 'number' || !Number.isFinite(value) || value < 0
    })
    if (typeof data.started !== 'boolean') invalid.push('started')
    for (const kind of UPGRADE_KINDS) {
        const value = data.purchases?.[kind]
        // Older server responses do not know these upgrades yet; treat the
        // missing levels as zero instead of rejecting the whole state.
        if (value === undefined && (kind === 'time' || kind === 'offline')) continue
        if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
            invalid.push(`purchases.${kind}`)
        }
    }
    const lastReachedGoalIndex = getLastReachedDestinationIndex(data.distanceKm)
    let lastCelebratedGoalIndex = lastReachedGoalIndex
    if (data.lastCelebratedGoalIndex !== undefined && data.lastCelebratedGoalIndex !== null) {
        if (
            typeof data.lastCelebratedGoalIndex !== 'number' ||
            !Number.isSafeInteger(data.lastCelebratedGoalIndex) ||
            data.lastCelebratedGoalIndex < -1
        ) {
            invalid.push('lastCelebratedGoalIndex')
        } else {
            // Never let the client consider a goal celebrated before it was reached.
            lastCelebratedGoalIndex = Math.min(data.lastCelebratedGoalIndex, lastReachedGoalIndex)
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
        purchases: {
            engine: data.purchases.engine,
            scroll: data.purchases.scroll,
            income: data.purchases.income,
            time: data.purchases.time ?? 0,
            offline: data.purchases.offline ?? 0,
            spent: data.spentCoins,
        },
        started: data.started,
        lastCelebratedGoalIndex,
        savedAt: data.savedAt,
    }
    return { state, backgroundDistanceKm: data.backgroundDistanceKm, backgroundCoins: data.backgroundCoins }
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
            skipErrorNotification: true,
            data: {
                distanceKm: state.distanceKm,
                incomeDistanceKm: state.incomeDistance,
                speedKmh: state.speedKmh,
                purchases: {
                    engine: state.purchases.engine,
                    scroll: state.purchases.scroll,
                    income: state.purchases.income,
                    time: state.purchases.time,
                    offline: state.purchases.offline,
                },
                spentCoins: state.purchases.spent,
                started: state.started,
                lastCelebratedGoalIndex: state.lastCelebratedGoalIndex,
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
        return parseResponse(
            await request('games/moon', {
                method: 'GET',
                signal,
                timeout: MOON_REQUEST_TIMEOUT_MS,
                skipErrorNotification: true,
            })
        )
    },
    async save(state: FlightState): Promise<FlightResponse> {
        return enqueueSave(state)
    },
    async loadLeaderboard(signal?: AbortSignal): Promise<MoonLeaderboardEntry[]> {
        const response: MoonLeaderboardResponse = await request('games/moon/list', {
            method: 'GET',
            signal,
            timeout: MOON_REQUEST_TIMEOUT_MS,
            skipErrorNotification: true,
        })
        if (!response || !Array.isArray(response.data)) {
            throw new Error('/games/moon/list: отсутствует массив data')
        }
        return response.data
    },
}
