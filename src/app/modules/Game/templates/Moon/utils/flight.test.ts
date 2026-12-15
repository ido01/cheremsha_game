import { INITIAL_PURCHASES, ROUTE_DISTANCE_KM, SPEED_OF_LIGHT_KMH } from '../economy'
import { advanceFlightStep, getBaseSpeed } from './flight'

const baseFlight = () => ({
    distanceKm: 0,
    visualDistanceKm: 0,
    incomeDistance: 0,
    speedKmh: 300,
    purchases: { ...INITIAL_PURCHASES },
    realSeconds: 3600,
})

test('each engine level multiplies the base speed by 1.2', () => {
    const purchases = { ...INITIAL_PURCHASES, engine: 2 }
    expect(getBaseSpeed(purchases)).toBeCloseTo(432)
})

test('stale stored speed is raised to the multiplicative engine base', () => {
    const state = {
        ...baseFlight(),
        speedKmh: 300,
        purchases: { ...INITIAL_PURCHASES, engine: 1 },
    }
    const next = advanceFlightStep(state)
    expect(next.distanceKm).toBe(360)
    expect(next.speedKmh).toBe(360)
})

test('base flight advances distance, visual distance and income together', () => {
    const next = advanceFlightStep(baseFlight())
    expect(next.distanceKm).toBe(300)
    expect(next.visualDistanceKm).toBe(300)
    expect(next.incomeDistance).toBe(300)
    expect(next.speedKmh).toBe(300)
})

test('time upgrade accelerates progress but keeps the visual speed', () => {
    const state = baseFlight()
    state.purchases.time = 1
    const next = advanceFlightStep(state)
    expect(next.distanceKm).toBeCloseTo(330)
    expect(next.visualDistanceKm).toBeCloseTo(300)
    expect(next.incomeDistance).toBeCloseTo(330)
    expect(next.speedKmh).toBe(300)
})

test('arrival clamps progress and stops the rocket', () => {
    const state = { ...baseFlight(), distanceKm: ROUTE_DISTANCE_KM - 10 }
    const next = advanceFlightStep(state)
    expect(next.distanceKm).toBe(ROUTE_DISTANCE_KM)
    expect(next.visualDistanceKm).toBe(state.visualDistanceKm + 10)
    expect(next.speedKmh).toBe(0)
})

test('speed is capped at the speed of light', () => {
    const purchases = { ...INITIAL_PURCHASES, engine: 500 }
    expect(getBaseSpeed(purchases)).toBe(SPEED_OF_LIGHT_KMH)

    const next = advanceFlightStep({
        ...baseFlight(),
        speedKmh: SPEED_OF_LIGHT_KMH * 2,
        purchases,
        realSeconds: 1,
    })
    expect(next.speedKmh).toBe(SPEED_OF_LIGHT_KMH)
})
