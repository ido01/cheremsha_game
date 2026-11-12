import { DESTINATIONS } from '../destinations'
import { getNextDestination, getReachedGoals, getUncelebratedGoals } from './progress'

test('does not report a goal that was already passed', () => {
    const moon = DESTINATIONS[0]
    expect(getReachedGoals(moon.distanceKm, moon.distanceKm + 100)).toEqual([])
})

test('reports a goal exactly at the threshold', () => {
    const moon = DESTINATIONS[0]
    expect(getReachedGoals(moon.distanceKm - 1, moon.distanceKm).map((goal) => goal.name)).toEqual([moon.name])
})

test('reports every goal crossed during background progress in order', () => {
    expect(getReachedGoals(0, DESTINATIONS[1].distanceKm).map((goal) => goal.name)).toEqual([
        DESTINATIONS[0].name,
        DESTINATIONS[1].name,
    ])
})

test('ignores invalid or reversed snapshots', () => {
    expect(getReachedGoals(Number.NaN, 100)).toEqual([])
    expect(getReachedGoals(1000, 500)).toEqual([])
    expect(getReachedGoals(0, 0)).toEqual([])
})

test('returns the next destination and stops after the final goal', () => {
    expect(getNextDestination(DESTINATIONS[0])?.name).toBe(DESTINATIONS[1].name)
    expect(getNextDestination(DESTINATIONS[DESTINATIONS.length - 1])).toBeNull()
})

test('lists only goals above the acknowledged index and already reached', () => {
    expect(getUncelebratedGoals(DESTINATIONS[2].distanceKm, -1).map((goal) => goal.name)).toEqual([
        DESTINATIONS[0].name,
        DESTINATIONS[1].name,
        DESTINATIONS[2].name,
    ])
    expect(getUncelebratedGoals(DESTINATIONS[2].distanceKm, 1).map((goal) => goal.name)).toEqual([DESTINATIONS[2].name])
    expect(getUncelebratedGoals(DESTINATIONS[1].distanceKm, 2)).toEqual([])
})
