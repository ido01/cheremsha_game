import { DESTINATIONS } from '../destinations'
import { moonAsset } from './assets'

const VISUAL_SCALE = 120
const STAR_SPEED_FACTOR = 0.001
export const MOON_SKY_TOP_COLOR = '#030716'
export const BOOST_FIRE_FULL_SPEED_KMH = 90000
const BOOST_FIRE_EXTENSION_PX = 34
export const FIRE_FLICKER_BASE_RATE = 1000 / 150
export const FIRE_FLICKER_BOOST_GAIN = 3
export const FIRE_OPACITY_BOOST_REDUCTION = 0.4

export interface MoonImages {
    earth: HTMLImageElement
    destinations: Array<HTMLImageElement | null>
}

export interface Star {
    x: number
    baseY: number
    speed: number
    radius: number
    color: string
}

export function createMoonImages(): MoonImages {
    const earth = new Image()
    earth.src = moonAsset('earth.png')
    const destinations = DESTINATIONS.map((stop) => {
        if (!stop.image) return null
        const image = new Image()
        image.src = moonAsset(stop.image)
        return image
    })
    return { earth, destinations }
}

export function releaseMoonImages(images: MoonImages) {
    images.earth.src = ''
    images.destinations.forEach((image) => {
        if (image) image.src = ''
    })
}

function drawPlanet(
    context: CanvasRenderingContext2D,
    image: HTMLImageElement,
    x: number,
    y: number,
    radius: number,
    angle: number
) {
    if (!image.complete || !image.naturalWidth) return
    const scale = (radius * 2) / Math.max(image.naturalWidth, image.naturalHeight)
    const width = image.naturalWidth * scale
    const height = image.naturalHeight * scale
    context.save()
    context.translate(x, y)
    context.rotate(angle)
    context.drawImage(image, -width / 2, -height / 2, width, height)
    context.restore()
}

function mixColor(from: [number, number, number], to: [number, number, number], amount: number) {
    const red = Math.round(from[0] + (to[0] - from[0]) * amount)
    const green = Math.round(from[1] + (to[1] - from[1]) * amount)
    const blue = Math.round(from[2] + (to[2] - from[2]) * amount)
    return `rgb(${red}, ${green}, ${blue})`
}

export function createStars(width: number, height: number): Star[] {
    const random = (seed: number) => Math.abs(Math.sin(seed * 12.9898) * 43_758.5453) % 1
    const count = Math.floor((width * height) / 5_000)
    const stars: Star[] = []
    for (let index = 0; index < count; index += 1) {
        stars.push({
            x: random(index + 1) * width,
            baseY: random(index + 2) * height,
            speed: 0.3 + random(index + 5) * 1.2,
            radius: random(index + 3) * 1.4 + 0.3,
            color: `rgba(255, 255, 255, ${random(index + 4) * 0.65 + 0.2})`,
        })
    }
    return stars
}

export function drawScene(
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
    stars: Star[],
    images: MoonImages,
    distanceKm: number,
    animationTime: number,
    boostSpeedKmh: number,
    fireOpacity: number
) {
    if (width <= 0 || height <= 0) return

    const gradientShift = (Math.sin(animationTime / 2_500) + 1) / 2
    const gradient = context.createLinearGradient(0, 0, width, height)
    gradient.addColorStop(0, mixColor([3, 7, 22], [5, 9, 29], gradientShift))
    gradient.addColorStop(0.55, mixColor([11, 21, 51], [16, 28, 66], gradientShift))
    gradient.addColorStop(1, mixColor([16, 29, 62], [21, 40, 89], gradientShift))
    context.fillStyle = gradient
    context.fillRect(0, 0, width, height)

    // Stars read as distant space: their on-screen speed is the current flight
    // speed multiplied by STAR_SPEED_FACTOR. Since distanceKm integrates speed,
    // the accumulated offset is distanceKm * 3600 seconds/h * factor.
    const starOffset = distanceKm * 3600 * STAR_SPEED_FACTOR
    for (let index = 0; index < stars.length; index += 1) {
        const star = stars[index]
        const y = (star.baseY + starOffset * star.speed) % height
        context.fillStyle = star.color
        context.beginPath()
        context.arc(star.x, y, star.radius, 0, Math.PI * 2)
        context.fill()
    }

    const pixelsPerKm = (height * 0.85 * VISUAL_SCALE) / 384_400
    const sceneOffset = distanceKm * pixelsPerKm
    const earthRadius = Math.min(height * 0.22, 92)
    const centerX = width / 2
    // The rocket rests at height - 96 with its lowest vertex 18px below center.
    // Place Earth so that vertex touches the planet surface at the start.
    const rocketRestY = Math.max(48, height - 96)
    const earthY = rocketRestY + 18 + earthRadius + sceneOffset

    context.strokeStyle = 'rgba(159, 190, 255, 0.4)'
    context.setLineDash([6, 8])
    context.lineWidth = 2
    context.beginPath()
    context.moveTo(centerX, earthY - earthRadius)
    context.lineTo(centerX, 0)
    context.stroke()
    context.setLineDash([])

    drawPlanet(context, images.earth, centerX, earthY, earthRadius, animationTime / 120_000)

    const fireBoost = Math.min(1, Math.max(0, boostSpeedKmh / BOOST_FIRE_FULL_SPEED_KMH))
    const fireExtension = fireBoost * BOOST_FIRE_EXTENSION_PX
    const fireHorizontalExtension = fireExtension * 0.25
    const rocketX = centerX
    // Boost lifts the rocket by the same amount the flame stretches downwards.
    const rocketY = height - 96 - fireExtension / 3
    const visibleRocketY = Math.max(48, rocketY)
    context.save()
    context.translate(rocketX, visibleRocketY)
    const points = [
        [0, -18],
        [-18, 18],
        [0, 9],
        [18, 18],
    ]
    context.strokeStyle = '#03a9f4'
    context.fillStyle = 'rgba(3, 168, 244, 0.1)'
    context.lineWidth = 1
    context.beginPath()
    points.forEach(([x, y], index) => {
        if (index === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
    })
    context.closePath()
    context.fill()
    context.stroke()
    context.fillStyle = '#03a9f4'
    points.forEach(([x, y]) => {
        context.beginPath()
        context.arc(x, y, 2, 0, Math.PI * 2)
        context.fill()
    })

    context.lineWidth = 3
    context.strokeStyle = `rgba(255, 87, 34, ${fireOpacity})`
    context.beginPath()
    context.moveTo(-15 - fireHorizontalExtension, 26 + fireHorizontalExtension)
    context.lineTo(0, 17)
    context.lineTo(15 + fireHorizontalExtension, 26 + fireHorizontalExtension)
    context.stroke()
    context.strokeStyle = `rgba(255, 153, 0, ${fireOpacity})`
    context.fillStyle = `rgba(255, 153, 0, ${fireOpacity * fireBoost})`
    context.beginPath()
    context.moveTo(-13 - fireHorizontalExtension, 28 + fireHorizontalExtension)
    context.lineTo(0, 20)
    context.lineTo(13 + fireHorizontalExtension, 28 + fireHorizontalExtension)
    context.stroke()
    context.fill()
    // The lower flame edge closes into a diamond and stretches its bottom vertex.
    context.strokeStyle = `rgba(255, 153, 0, ${fireOpacity * fireBoost})`
    context.fillStyle = `rgba(255, 153, 0, ${fireOpacity * fireBoost})`
    context.beginPath()
    context.moveTo(-13 - fireHorizontalExtension, 28 + fireHorizontalExtension)
    context.lineTo(0, 28 + fireExtension * 2)
    context.lineTo(13 + fireHorizontalExtension, 28 + fireHorizontalExtension)
    context.stroke()
    context.fill()
    context.restore()

    context.fillStyle = 'rgba(255, 255, 255, 0.85)'
    context.font = '14px sans-serif'
    context.textAlign = 'center'
    context.fillText('Земля', centerX, earthY + earthRadius + 24)
    context.fillStyle = 'rgba(206, 220, 255, 0.7)'

    DESTINATIONS.forEach((stop, index) => {
        const y = Math.max(48, height - 96) - (stop.distanceKm - distanceKm) * pixelsPerKm
        if (y < -90 || y > height + 90) return
        const image = images.destinations[index]
        if (image) {
            drawPlanet(context, image, centerX, y, 34, animationTime / 180_000)
        } else {
            const glow = context.createRadialGradient(centerX, y, 0, centerX, y, 60)
            glow.addColorStop(0, '#fff9c4')
            glow.addColorStop(0.65, '#ffb300')
            glow.addColorStop(1, 'rgba(255, 152, 0, 0)')
            context.fillStyle = glow
            context.beginPath()
            context.arc(centerX, y, 60, 0, Math.PI * 2)
            context.fill()
        }
        context.fillStyle = 'rgba(255, 255, 255, 0.85)'
        context.fillText(stop.name, centerX, y + 54)
    })
}
