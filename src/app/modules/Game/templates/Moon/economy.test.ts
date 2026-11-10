import { DESTINATIONS, getDestination, ROUTE_DISTANCE_KM } from './destinations'
import { INITIAL_PURCHASES, UPGRADE_KINDS, upgradePrice } from './economy'

test('prices start at one and continue beyond level ten', () => {
    UPGRADE_KINDS.forEach((kind) => expect(upgradePrice(INITIAL_PURCHASES[kind])).toBe(1))
    for (let level = 1; level < 30; level += 1) {
        expect(Number.isInteger(upgradePrice(level))).toBe(true)
        expect(upgradePrice(level)).toBeGreaterThan(upgradePrice(level - 1))
    }
})

test('destinations use cumulative distances and advance at each milestone', () => {
    expect(DESTINATIONS[0].distanceKm).toBe(384400)
    let distance = 0
    DESTINATIONS.forEach((stop) => {
        expect(getDestination(distance).name).toBe(stop.name)
        distance += stop.legKm
        expect(stop.distanceKm).toBe(distance)
    })
    expect(distance).toBe(ROUTE_DISTANCE_KM)
    expect(getDestination(distance).name).toBe('Солнце')
})
