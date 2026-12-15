import type { Purchases } from '../economy'
import {
    clampSpeedKmh,
    engineSpeedMultiplier,
    INITIAL_SPEED_KMH,
    ROUTE_DISTANCE_KM,
    timeSpeedMultiplier,
} from '../economy'

export const BOOST_DECAY_PER_SECOND = 1.5

export const getBaseSpeed = (purchases: Purchases) =>
    clampSpeedKmh(INITIAL_SPEED_KMH * engineSpeedMultiplier(purchases.engine))

export interface FlightStepInput {
    distanceKm: number
    visualDistanceKm: number
    incomeDistance: number
    speedKmh: number
    purchases: Purchases
    realSeconds: number
}

export interface FlightStepResult {
    distanceKm: number
    visualDistanceKm: number
    incomeDistance: number
    speedKmh: number
}

export function advanceFlightStep(input: FlightStepInput): FlightStepResult {
    const { distanceKm, visualDistanceKm, incomeDistance, speedKmh, purchases, realSeconds } = input
    if (distanceKm >= ROUTE_DISTANCE_KM) {
        return { distanceKm, visualDistanceKm, incomeDistance, speedKmh: 0 }
    }

    const timeMultiplier = timeSpeedMultiplier(purchases.time)
    const seconds = realSeconds * timeMultiplier
    const baseSpeed = getBaseSpeed(purchases)
    const extraSpeed = Math.max(0, clampSpeedKmh(speedKmh) - baseSpeed)
    const decay = Math.exp(-BOOST_DECAY_PER_SECOND * seconds)
    const nextDistance = Math.min(
        ROUTE_DISTANCE_KM,
        distanceKm + (baseSpeed * seconds + (extraSpeed * (1 - decay)) / BOOST_DECAY_PER_SECOND) / 3600
    )
    const travelled = nextDistance - distanceKm

    return {
        distanceKm: nextDistance,
        // The accelerated clock only affects progress; the rendered scene keeps
        // the speed it had before the upgrade.
        visualDistanceKm: visualDistanceKm + travelled / timeMultiplier,
        incomeDistance: incomeDistance + travelled * (1 + purchases.income),
        speedKmh: nextDistance >= ROUTE_DISTANCE_KM ? 0 : clampSpeedKmh(baseSpeed + extraSpeed * decay),
    }
}
