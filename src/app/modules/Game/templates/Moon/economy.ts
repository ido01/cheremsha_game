export { ROUTE_DISTANCE_KM } from './destinations'
export const KM_PER_COIN = 500
export const INITIAL_SPEED_KMH = 300
export const ENGINE_SPEED_GROWTH = 1.2
export const SCROLL_SPEED_GAIN = 2
// Speed of light in vacuum: 299 792.458 km/s, expressed in km/h.
export const SPEED_OF_LIGHT_KMH = 299_792.458 * 3600
export const TIME_SPEED_PER_LEVEL = 1.1
export const OFFLINE_BASE_HOURS = 2
export const OFFLINE_HOURS_PER_LEVEL = 2

export const UPGRADE_KINDS = ['engine', 'scroll', 'income', 'time', 'offline'] as const
export type Upgrade = typeof UPGRADE_KINDS[number]
export type Purchases = Record<Upgrade, number> & { spent: number }
export const INITIAL_UPGRADE_PRICE = 1
// All shop items share one price based on the total number of bought levels.
// A 2x multiplier would stall the shop after a few purchases, so the curve is
// softened while remaining exponential.
export const UPGRADE_PRICE_GROWTH = 1.175
export const INITIAL_PURCHASES: Purchases = {
    engine: 0,
    scroll: 0,
    income: 0,
    time: 0,
    offline: 0,
    spent: 0,
}

/** Sum of all shop levels; also the exponent of the shared price. */
export const getTotalUpgradeLevel = (purchases: Purchases): number =>
    UPGRADE_KINDS.reduce((total, kind) => total + purchases[kind], 0)
// The shop shows the same next price for every item. Round down to whole coins.
export const upgradePrice = (totalLevel: number) =>
    Math.floor(INITIAL_UPGRADE_PRICE * UPGRADE_PRICE_GROWTH ** Math.max(0, totalLevel))
// Each engine level multiplies the base speed by 1.2.
export const engineSpeedMultiplier = (level: number) => ENGINE_SPEED_GROWTH ** level
// Each level speeds up the game clock by 10%: distance, income and boost decay
// use this multiplier, while the rendered scene keeps the visual speed.
export const timeSpeedMultiplier = (level: number) => TIME_SPEED_PER_LEVEL ** level
/** The rocket can never move faster than light. */
export const clampSpeedKmh = (speedKmh: number) => Math.min(SPEED_OF_LIGHT_KMH, Math.max(0, speedKmh))
// Maximum real time counted while the game is closed.
export const offlineProgressSeconds = (level: number) => (OFFLINE_BASE_HOURS + OFFLINE_HOURS_PER_LEVEL * level) * 3600
