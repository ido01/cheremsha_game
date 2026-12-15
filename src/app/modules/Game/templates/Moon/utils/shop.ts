import type { Purchases, Upgrade } from '../economy'
import {
    engineSpeedMultiplier,
    getTotalUpgradeLevel,
    INITIAL_PURCHASES,
    offlineProgressSeconds,
    ROUTE_DISTANCE_KM,
    timeSpeedMultiplier,
    UPGRADE_KINDS,
    upgradePrice,
} from '../economy'
import { getBaseSpeed } from './flight'

// Some upgrades stay in the economy and API, but are not offered in the shop.
const HIDDEN_SHOP_UPGRADES: Upgrade[] = ['income', 'time']
export const SHOP_UPGRADE_KINDS: Upgrade[] = UPGRADE_KINDS.filter((kind) => !HIDDEN_SHOP_UPGRADES.includes(kind))

export const UPGRADE_TITLES: Record<Upgrade, string> = {
    engine: 'Скорость полёта',
    scroll: 'Ускорение скроллом',
    income: 'Доход',
    time: 'Ускоритель времени',
    offline: 'Фоновый прогресс',
}

export function upgradeEffectHint(kind: Upgrade, level: number): string {
    switch (kind) {
        case 'engine': {
            const speedKmh = getBaseSpeed({ ...INITIAL_PURCHASES, engine: level })
            return `Скорость полёта ×${engineSpeedMultiplier(level).toFixed(2)} (${Math.round(speedKmh).toLocaleString(
                'ru-RU'
            )} км/ч)`
        }
        case 'scroll':
            return `Множитель скролла ×${(1 + level).toLocaleString('ru-RU')}`
        case 'income':
            return `Множитель дохода ×${(1 + level).toLocaleString('ru-RU')}`
        case 'time':
            return `Скорость времени ×${timeSpeedMultiplier(level).toFixed(2)}`
        case 'offline':
            return `Учитывается ${Math.round(offlineProgressSeconds(level) / 3600)} ч в фоне`
    }
}

export const canBuyAnyUpgrade = (distanceKm: number, coins: number, purchases: Purchases): boolean =>
    distanceKm < ROUTE_DISTANCE_KM && coins >= upgradePrice(getTotalUpgradeLevel(purchases))
