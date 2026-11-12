import { formatCoins } from './formatCoins'

describe('formatCoins', () => {
    it('keeps small values unchanged', () => {
        expect(formatCoins(0)).toBe('0')
        expect(formatCoins(999)).toBe('999')
    })

    it('shortens thousands', () => {
        expect(formatCoins(1000)).toBe('1к')
        expect(formatCoins(1100)).toBe('1.1к')
        expect(formatCoins(10_000)).toBe('10к')
    })

    it('shortens millions, billions and trillions', () => {
        expect(formatCoins(1_000_000)).toBe('1млн')
        expect(formatCoins(1_100_000)).toBe('1.1млн')
        expect(formatCoins(2_500_000_000)).toBe('2.5млрд')
        expect(formatCoins(3_000_000_000_000)).toBe('3трлн')
    })

    it('moves to the next unit when rounding reaches 1000', () => {
        expect(formatCoins(999_950)).toBe('1млн')
    })
})
