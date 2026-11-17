import type { Purchases, Upgrade } from '../economy'
import {
    engineSpeedMultiplier,
    getTotalUpgradeLevel,
    INITIAL_SPEED_KMH,
    offlineProgressSeconds,
    ROUTE_DISTANCE_KM,
    timeSpeedMultiplier,
    UPGRADE_KINDS,
    upgradePrice,
} from '../economy'

// `time` stays in the economy and API, but is temporarily hidden from the shop.
export const SHOP_UPGRADE_KINDS: Upgrade[] = UPGRADE_KINDS.filter((kind) => kind !== 'time')

export const UPGRADE_TITLES: Record<Upgrade, string> = {
    engine: 'Скорость полёта',
    scroll: 'Ускорение скроллом',
    income: 'Доход',
    time: 'Ускоритель времени',
    offline: 'Фоновый прогресс',
}

export function upgradeEffectHint(kind: Upgrade, level: number): string {
    switch (kind) {
        case 'engine':
            return `Скорость полёта ×${engineSpeedMultiplier(level).toFixed(2)} (${Math.round(
                INITIAL_SPEED_KMH * engineSpeedMultiplier(level)
            ).toLocaleString('ru-RU')} км/ч)`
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
