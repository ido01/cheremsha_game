import { MOON_DISTANCE_KM } from '../destinations'

const SECONDS_PER_HOUR = 3600

export interface SpeedDisplay {
    value: string
    unit: 'км/ч' | 'км/с'
}

/** Switches to km/s once the rocket has reached the Moon. */
export function isMoonReachedForSpeed(distanceKm: number): boolean {
    return distanceKm >= MOON_DISTANCE_KM
}

export function formatSpeedKmPerSecond(speedKmh: number): string {
    const speedKmS = Math.max(0, speedKmh) / SECONDS_PER_HOUR
    const maximumFractionDigits = speedKmS < 10 ? 2 : speedKmS < 100 ? 1 : 0
    return speedKmS.toLocaleString('ru-RU', {
        minimumFractionDigits: maximumFractionDigits,
        maximumFractionDigits,
    })
}

export function getSpeedDisplay(speedKmh: number, distanceKm: number): SpeedDisplay {
    if (isMoonReachedForSpeed(distanceKm)) {
        return { value: formatSpeedKmPerSecond(speedKmh), unit: 'км/с' }
    }
    return { value: Math.round(speedKmh).toLocaleString('ru-RU'), unit: 'км/ч' }
}
