import {
    INITIAL_PURCHASES,
    INITIAL_SPEED_KMH,
    offlineProgressSeconds,
    ROUTE_DISTANCE_KM,
    timeSpeedMultiplier,
    Upgrade,
    UPGRADE_KINDS,
    upgradePrice,
} from '../economy'

export const UPGRADE_TITLES: Record<Upgrade, string> = {
    engine: 'Первоначальная скорость полета',
    scroll: 'Ускорение при скролле',
    income: 'Скорость набора монет',
    time: 'Ускоритель времени',
    offline: 'Фоновый прогресс',
}

export function upgradeEffectHint(kind: Upgrade, level: number): string {
    switch (kind) {
        case 'engine':
            return `Скорость полёта ${Math.round(INITIAL_SPEED_KMH * (1 + level)).toLocaleString('ru-RU')} км/ч`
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

export const canBuyAnyUpgrade = (distanceKm: number, coins: number, purchases: typeof INITIAL_PURCHASES): boolean =>
    distanceKm < ROUTE_DISTANCE_KM && UPGRADE_KINDS.some((kind) => coins >= upgradePrice(purchases[kind]))
