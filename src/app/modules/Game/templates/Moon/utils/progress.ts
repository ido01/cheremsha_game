import { DESTINATIONS, getDestination } from '../destinations'

export function getFlightProgress(distanceKm: number) {
    const destination = getDestination(distanceKm)
    const destinationIndex = DESTINATIONS.indexOf(destination)
    const legStartKm = destinationIndex > 0 ? DESTINATIONS[destinationIndex - 1].distanceKm : 0
    const legProgress = Math.min(
        1,
        Math.max(0, (distanceKm - legStartKm) / Math.max(1, destination.distanceKm - legStartKm))
    )
    const targetRemainingKm = Math.max(0, destination.distanceKm - distanceKm)

    return {
        destination,
        legProgress,
        goalImage: destination.image,
        remainingDistanceLabel: `${Math.ceil(targetRemainingKm).toLocaleString('ru-RU')} км`,
        travelledDistanceLabel: `${Math.floor(distanceKm).toLocaleString('ru-RU')} км`,
    }
}
