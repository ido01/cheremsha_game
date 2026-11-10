export { ROUTE_DISTANCE_KM } from './destinations'
export const KM_PER_COIN = 500
export const INITIAL_SPEED_KMH = 300
export const SCROLL_SPEED_GAIN = 2

export const UPGRADE_KINDS = ['engine', 'scroll', 'income'] as const
export type Upgrade = typeof UPGRADE_KINDS[number]
export const INITIAL_UPGRADE_PRICE = 1
export const UPGRADE_PRICE_GROWTH = 2.5
export const INITIAL_PURCHASES: Record<Upgrade, number> & { spent: number } = {
    engine: 0,
    scroll: 0,
    income: 0,
    spent: 0,
}

// Level is the number of upgrades already bought. Round up to whole coins.
export const upgradePrice = (level: number) => Math.ceil(INITIAL_UPGRADE_PRICE * UPGRADE_PRICE_GROWTH ** level)
