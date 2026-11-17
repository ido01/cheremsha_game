// Simplified itinerary: outward to Neptune, then inward to the Sun.
// Leg lengths use differences of mean orbital radii, not live positions.
const stops = [
    { name: 'Луна', image: 'moon.png', legKm: 384_400 },
    { name: 'Марс', image: 'mars.png', legKm: 227_939_200 - 149_598_000 },
    { name: 'Юпитер', image: 'jupiter.png', legKm: 778_570_000 - 227_939_200 },
    { name: 'Сатурн', image: 'saturn.png', legKm: 1_433_529_000 - 778_570_000 },
    { name: 'Уран', image: 'uranus.png', legKm: 2_872_463_000 - 1_433_529_000 },
    { name: 'Нептун', image: 'neptune.png', legKm: 4_495_060_000 - 2_872_463_000 },
    { name: 'Венера', image: 'venus.png', legKm: 4_495_060_000 - 108_208_000 },
    { name: 'Меркурий', image: 'mercuri.png', legKm: 108_208_000 - 57_909_000 },
    { name: 'Солнце', image: null, legKm: 57_909_000 },
]

let totalKm = 0
export const DESTINATIONS = stops.map((stop) => {
    totalKm += stop.legKm
    return { ...stop, distanceKm: totalKm }
})
export const ROUTE_DISTANCE_KM = totalKm
export const MOON_DISTANCE_KM = DESTINATIONS[0].distanceKm
export type MoonDestination = typeof DESTINATIONS[number]
export const getDestination = (distanceKm: number) =>
    DESTINATIONS.find((stop) => stop.distanceKm > distanceKm) || DESTINATIONS[DESTINATIONS.length - 1]
export const getLastReachedDestinationIndex = (distanceKm: number) =>
    DESTINATIONS.reduce((lastIndex, goal, index) => (goal.distanceKm <= distanceKm ? index : lastIndex), -1)
