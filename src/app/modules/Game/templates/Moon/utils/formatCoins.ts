const COIN_UNITS = ['', 'к', 'млн', 'млрд', 'трлн', 'квдрлн', 'квинтлн']

/** Formats large coin values compactly: 1100 -> 1.1к, 1000000 -> 1млн. */
export function formatCoins(coins: number): string {
    const sign = coins < 0 ? '-' : ''
    let value = Math.abs(coins)
    if (value < 1000) return `${sign}${Math.round(value).toLocaleString('ru-RU')}`

    let unitIndex = 0
    while (value >= 1000 && unitIndex < COIN_UNITS.length - 1) {
        value /= 1000
        unitIndex += 1
    }

    let rounded = Math.round(value * 10) / 10
    if (rounded >= 1000 && unitIndex < COIN_UNITS.length - 1) {
        value /= 1000
        unitIndex += 1
        rounded = Math.round(value * 10) / 10
    }

    return `${sign}${rounded}${COIN_UNITS[unitIndex]}`
}
