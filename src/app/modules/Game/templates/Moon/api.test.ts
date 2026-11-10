import { request } from 'utils/request'

import { advanceState, FlightState, moonApi } from './api'
import { INITIAL_PURCHASES, ROUTE_DISTANCE_KM } from './economy'

jest.mock('utils/request', () => ({ request: jest.fn() }))

const flight = (): FlightState => ({
    distanceKm: 0,
    incomeDistance: 0,
    speedKmh: 300,
    coins: 0,
    totalEarnedCoins: 0,
    spentCoins: 0,
    purchases: { ...INITIAL_PURCHASES },
    started: true,
    savedAt: 1000,
})

beforeEach(() => {
    localStorage.clear()
    jest.clearAllMocks()
    ;(request as jest.Mock).mockResolvedValue({
        data: {
            ...flight(),
            started: false,
            savedAt: 0,
            backgroundDistanceKm: 0,
        },
    })
})

test('a new flight does not move before Start', async () => {
    const { state } = await moonApi.load()
    expect(state.started).toBe(false)
    expect(advanceState(state, state.savedAt + 3600000).distanceKm).toBe(0)
})

test('background flight uses engine and income upgrades', () => {
    const state = flight()
    state.purchases.engine = 1
    state.purchases.income = 2
    state.speedKmh = 600
    const next = advanceState(state, state.savedAt + 3600000)
    expect(next.distanceKm).toBe(600)
    expect(next.incomeDistance).toBe(1800)
})

test('arrival clamps distance and earnings, stopping the rocket', () => {
    const state = { ...flight(), distanceKm: ROUTE_DISTANCE_KM - 10 }
    const next = advanceState(state, state.savedAt + 3600000)
    expect(next.distanceKm).toBe(ROUTE_DISTANCE_KM)
    expect(next.incomeDistance).toBe(10)
    expect(next.speedKmh).toBe(0)
})

test('GET restores server balance and background distance', async () => {
    ;(request as jest.Mock).mockResolvedValue({
        data: {
            ...flight(),
            coins: 9,
            totalEarnedCoins: 10,
            spentCoins: 1,
            backgroundDistanceKm: 300,
            kmUntilNextCoin: 250,
        },
    })
    const response = await moonApi.load()
    expect(request).toHaveBeenCalledWith('games/moon', { method: 'GET' })
    expect(response.state.coins).toBe(9)
    expect(response.backgroundDistanceKm).toBe(300)
    expect(response.state.incomeDistance).toBe(5250)
})

test('GET reports missing response fields', async () => {
    ;(request as jest.Mock).mockResolvedValue({ data: { started: false } })
    await expect(moonApi.load()).rejects.toThrow('coins')
})

test('PUT saves client-calculated coins and fractional income progress', async () => {
    const state = flight()
    await moonApi.save(state)
    const [path, config] = (request as jest.Mock).mock.calls[0]
    expect(path).toBe('games/moon')
    expect(config.method).toBe('PUT')
    expect(config.data.coins).toBe(state.coins)
    expect(config.data.incomeDistanceKm).toBe(state.incomeDistance)
    expect(config.data.purchases).not.toHaveProperty('spent')
})
