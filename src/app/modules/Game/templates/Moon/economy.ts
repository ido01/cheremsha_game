export { ROUTE_DISTANCE_KM } from './destinations'
export const KM_PER_COIN = 500
export const INITIAL_SPEED_KMH = 300
export const SCROLL_SPEED_GAIN = 2
export const TIME_SPEED_PER_LEVEL = 1.1
export const OFFLINE_BASE_HOURS = 8
export const OFFLINE_HOURS_PER_LEVEL = 8

export const UPGRADE_KINDS = ['engine', 'scroll', 'income', 'time', 'offline'] as const
export type Upgrade = typeof UPGRADE_KINDS[number]
export type Purchases = Record<Upgrade, number> & { spent: number }
export const INITIAL_UPGRADE_PRICE = 1
export const UPGRADE_PRICE_GROWTH = 2.5
export const INITIAL_PURCHASES: Purchases = {
    engine: 0,
    scroll: 0,
    income: 0,
    time: 0,
    offline: 0,
    spent: 0,
}

// Level is the number of upgrades already bought. Round up to whole coins.
export const upgradePrice = (level: number) => Math.ceil(INITIAL_UPGRADE_PRICE * UPGRADE_PRICE_GROWTH ** level)
// Each level speeds up the game clock by 10%: distance, income and boost decay
// use this multiplier, while the rendered scene keeps the visual speed.
export const timeSpeedMultiplier = (level: number) => TIME_SPEED_PER_LEVEL ** level
// Maximum real time counted while the game is closed.
export const offlineProgressSeconds = (level: number) => (OFFLINE_BASE_HOURS + OFFLINE_HOURS_PER_LEVEL * level) * 3600
