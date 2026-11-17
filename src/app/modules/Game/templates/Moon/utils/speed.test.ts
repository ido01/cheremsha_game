import { MOON_DISTANCE_KM } from '../destinations'
import { formatSpeedKmPerSecond, getSpeedDisplay, isMoonReachedForSpeed } from './speed'

describe('Moon speed display', () => {
    it('keeps km/h before the Moon', () => {
        expect(isMoonReachedForSpeed(MOON_DISTANCE_KM - 1)).toBe(false)
        expect(getSpeedDisplay(300, 0)).toEqual({ value: '300', unit: 'км/ч' })
        expect(getSpeedDisplay(450.4, MOON_DISTANCE_KM - 1)).toEqual({ value: '450', unit: 'км/ч' })
    })

    it('switches to km/s once the Moon is reached', () => {
        expect(isMoonReachedForSpeed(MOON_DISTANCE_KM)).toBe(true)
        expect(getSpeedDisplay(300, MOON_DISTANCE_KM)).toEqual({ value: '0,08', unit: 'км/с' })
    })

    it('formats km/s with useful precision', () => {
        expect(formatSpeedKmPerSecond(3600)).toBe('1,00')
        expect(formatSpeedKmPerSecond(36_000)).toBe('10,0')
        expect(formatSpeedKmPerSecond(900_000)).toBe('250')
    })
})
