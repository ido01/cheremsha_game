import { DESTINATIONS, getDestination, ROUTE_DISTANCE_KM } from './destinations'
import { getTotalUpgradeLevel, INITIAL_PURCHASES, UPGRADE_KINDS, UPGRADE_PRICE_GROWTH, upgradePrice } from './economy'
import { SHOP_UPGRADE_KINDS } from './utils/shop'

test('all shop items share a price based on the total level', () => {
    const purchases = { ...INITIAL_PURCHASES }
    expect(getTotalUpgradeLevel(purchases)).toBe(0)
    expect(upgradePrice(getTotalUpgradeLevel(purchases))).toBe(1)
    UPGRADE_KINDS.forEach((kind, index) => {
        purchases[kind] += 1
        expect(getTotalUpgradeLevel(purchases)).toBe(index + 1)
        expect(upgradePrice(getTotalUpgradeLevel(purchases))).toBeGreaterThanOrEqual(
            upgradePrice(getTotalUpgradeLevel(purchases) - 1)
        )
    })
})

test('shared price is rounded down to a whole coin', () => {
    expect(upgradePrice(1)).toBe(1)
    expect(upgradePrice(4)).toBe(1)
    expect(upgradePrice(5)).toBe(2)
    expect(upgradePrice(6)).toBe(2)
    expect(upgradePrice(10)).toBe(5)
})

test('shared prices stay integral and grow slower than per-item doubling', () => {
    expect(UPGRADE_PRICE_GROWTH).toBeGreaterThan(1)
    expect(UPGRADE_PRICE_GROWTH).toBeLessThan(2)
    for (let totalLevel = 2; totalLevel < 30; totalLevel += 1) {
        expect(Number.isInteger(upgradePrice(totalLevel))).toBe(true)
        expect(upgradePrice(totalLevel)).toBeGreaterThanOrEqual(upgradePrice(totalLevel - 1))
        expect(upgradePrice(totalLevel)).toBeLessThan(2 ** totalLevel)
    }
    expect(upgradePrice(20)).toBeGreaterThan(upgradePrice(10))
})

test('income and time upgrades are hidden from the shop but kept in the economy', () => {
    expect(SHOP_UPGRADE_KINDS).not.toContain('income')
    expect(SHOP_UPGRADE_KINDS).not.toContain('time')
    expect(UPGRADE_KINDS).toContain('income')
    expect(UPGRADE_KINDS).toContain('time')
    expect(INITIAL_PURCHASES.income).toBe(0)
    expect(INITIAL_PURCHASES.time).toBe(0)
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
