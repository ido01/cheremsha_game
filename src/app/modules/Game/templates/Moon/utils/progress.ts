import type { MoonDestination } from '../destinations'
import { DESTINATIONS, getDestination } from '../destinations'

export interface MoonGoalCelebration {
    destination: MoonDestination
    index: number
    reachedInBackground: boolean
}

/** Goals whose threshold was crossed between two distance snapshots. */
export function getReachedGoals(fromKm: number, toKm: number): MoonDestination[] {
    if (!Number.isFinite(fromKm) || !Number.isFinite(toKm) || toKm <= fromKm) return []
    return DESTINATIONS.filter((goal) => goal.distanceKm > fromKm && goal.distanceKm <= toKm)
}

export function getUncelebratedGoals(distanceKm: number, lastCelebratedGoalIndex: number): MoonDestination[] {
    return DESTINATIONS.filter((goal, index) => index > lastCelebratedGoalIndex && goal.distanceKm <= distanceKm)
}

export function getGoalIndex(destination: MoonDestination): number {
    return DESTINATIONS.indexOf(destination)
}

export function getNextDestination(destination: MoonDestination): MoonDestination | null {
    const index = DESTINATIONS.indexOf(destination)
    return index >= 0 && index < DESTINATIONS.length - 1 ? DESTINATIONS[index + 1] : null
}

export function getFlightProgress(distanceKm: number) {
    const destination = getDestination(distanceKm)
    const destinationIndex = DESTINATIONS.indexOf(destination)
    const legStartKm = destinationIndex > 0 ? DESTINATIONS[destinationIndex - 1].distanceKm : 0
    const legProgress = Math.min(
        1,
        Math.max(0, (distanceKm - legStartKm) / Math.max(1, destination.distanceKm - legStartKm))
    )
    return {
        destination,
        legProgress,
        goalImage: destination.image,
        destinationDistanceLabel: `${Math.round(destination.distanceKm).toLocaleString('ru-RU')} км`,
        travelledDistanceLabel: `${Math.floor(distanceKm).toLocaleString('ru-RU')} км`,
    }
}
