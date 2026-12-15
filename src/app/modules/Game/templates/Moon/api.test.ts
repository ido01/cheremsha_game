import { request } from 'utils/request'

import { advanceState, FlightState, moonApi } from './api'
import { DESTINATIONS } from './destinations'
import { INITIAL_PURCHASES, ROUTE_DISTANCE_KM, SPEED_OF_LIGHT_KMH } from './economy'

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
    lastCelebratedGoalIndex: -1,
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
            backgroundCoins: 0,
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
    state.speedKmh = 360
    const next = advanceState(state, state.savedAt + 3600000)
    expect(next.distanceKm).toBe(360)
    expect(next.incomeDistance).toBe(1080)
})

test('arrival clamps distance and earnings, stopping the rocket', () => {
    const state = { ...flight(), distanceKm: ROUTE_DISTANCE_KM - 10 }
    const next = advanceState(state, state.savedAt + 3600000)
    expect(next.distanceKm).toBe(ROUTE_DISTANCE_KM)
    expect(next.incomeDistance).toBe(10)
    expect(next.speedKmh).toBe(0)
})

test('time upgrade accelerates distance and income without changing displayed speed', () => {
    const state = flight()
    state.purchases.time = 1
    const next = advanceState(state, state.savedAt + 3600000)
    expect(next.distanceKm).toBeCloseTo(330)
    expect(next.incomeDistance).toBeCloseTo(330)
    expect(next.speedKmh).toBe(300)
})

test('offline upgrade extends the counted background time window', () => {
    const state = flight()
    const elapsed = state.savedAt + 100 * 3600000
    expect(advanceState(state, elapsed).distanceKm).toBe(300 * 2)
    state.purchases.offline = 1
    expect(advanceState(state, elapsed).distanceKm).toBe(300 * 4)
})

test('GET restores server balance and background distance', async () => {
    ;(request as jest.Mock).mockResolvedValue({
        data: {
            ...flight(),
            coins: 9,
            totalEarnedCoins: 10,
            spentCoins: 1,
            backgroundDistanceKm: 300,
            backgroundCoins: 3,
            kmUntilNextCoin: 250,
        },
    })
    const response = await moonApi.load()
    expect(request).toHaveBeenCalledWith('games/moon', expect.objectContaining({ method: 'GET', timeout: 15_000 }))
    expect(response.state.coins).toBe(9)
    expect(response.backgroundDistanceKm).toBe(300)
    expect(response.backgroundCoins).toBe(3)
    expect(response.state.incomeDistance).toBe(5250)
})

test('GET reads lastCelebratedGoalIndex and clamps it to goals already reached', async () => {
    ;(request as jest.Mock).mockResolvedValue({
        data: {
            ...flight(),
            distanceKm: DESTINATIONS[0].distanceKm,
            lastCelebratedGoalIndex: 8,
            backgroundDistanceKm: 0,
            backgroundCoins: 0,
        },
    })

    const response = await moonApi.load()

    expect(response.state.lastCelebratedGoalIndex).toBe(0)
})

test('GET keeps an explicit -1 so unacknowledged goals are shown', async () => {
    ;(request as jest.Mock).mockResolvedValue({
        data: {
            ...flight(),
            distanceKm: DESTINATIONS[1].distanceKm,
            lastCelebratedGoalIndex: -1,
            backgroundDistanceKm: DESTINATIONS[1].distanceKm,
            backgroundCoins: 0,
        },
    })

    const response = await moonApi.load()

    expect(response.state.lastCelebratedGoalIndex).toBe(-1)
})

test('GET assumes passed goals are celebrated when an older server omits the field', async () => {
    const legacy = { ...flight(), distanceKm: DESTINATIONS[0].distanceKm } as Record<string, unknown>
    delete legacy.lastCelebratedGoalIndex
    ;(request as jest.Mock).mockResolvedValue({
        data: { ...legacy, backgroundDistanceKm: 0, backgroundCoins: 0 },
    })

    const response = await moonApi.load()

    expect(response.state.lastCelebratedGoalIndex).toBe(0)
})

test('GET reports missing response fields', async () => {
    ;(request as jest.Mock).mockResolvedValue({ data: { started: false } })
    await expect(moonApi.load()).rejects.toThrow('coins')
})

test('leaderboard loads from games/moon/list with user data', async () => {
    ;(request as jest.Mock).mockResolvedValue({
        data: [
            {
                ...flight(),
                distanceKm: 12345,
                coins: 1200,
                user: { name: 'Иван', last_name: 'Петров' },
            },
        ],
    })

    const items = await moonApi.loadLeaderboard()

    expect(request).toHaveBeenCalledWith('games/moon/list', expect.objectContaining({ method: 'GET', timeout: 15_000 }))
    expect(items).toHaveLength(1)
    expect(items[0].user?.name).toBe('Иван')
    expect(items[0].distanceKm).toBe(12345)
    expect(items[0].coins).toBe(1200)
})

test('leaderboard rejects a malformed response', async () => {
    ;(request as jest.Mock).mockResolvedValue({ data: null })
    await expect(moonApi.loadLeaderboard()).rejects.toThrow('/games/moon/list')
})

test('PUT saves the current contract without client-calculated balance', async () => {
    const state = flight()
    state.incomeDistance = 12.5
    state.purchases.spent = 3
    state.purchases.time = 2
    state.purchases.offline = 1
    state.lastCelebratedGoalIndex = 2
    await moonApi.save(state)
    const [path, config] = (request as jest.Mock).mock.calls[0]
    expect(path).toBe('games/moon')
    expect(config.method).toBe('PUT')
    expect(config.timeout).toBe(15_000)
    expect(config.data.incomeDistanceKm).toBe(state.incomeDistance)
    expect(config.data.spentCoins).toBe(state.purchases.spent)
    expect(config.data.lastCelebratedGoalIndex).toBe(2)
    expect(config.data).not.toHaveProperty('coins')
    expect(config.data).not.toHaveProperty('totalEarnedCoins')
    expect(config.data.purchases).not.toHaveProperty('spent')
    expect(config.data.purchases).toMatchObject({ engine: 0, scroll: 0, income: 0, time: 2, offline: 1 })
})

test('PUT keeps only the latest snapshot while a save is in flight', async () => {
    let resolveFirst!: (value: unknown) => void
    let resolveSecond!: (value: unknown) => void
    const firstRequest = new Promise<unknown>((resolve) => {
        resolveFirst = resolve
    })
    const secondRequest = new Promise<unknown>((resolve) => {
        resolveSecond = resolve
    })
    ;(request as jest.Mock).mockImplementationOnce(() => firstRequest).mockImplementationOnce(() => secondRequest)

    const response = (distanceKm: number) => ({
        data: { ...flight(), distanceKm, backgroundDistanceKm: 0, backgroundCoins: 0 },
    })
    const firstSave = moonApi.save({ ...flight(), distanceKm: 1 })
    const secondSave = moonApi.save({ ...flight(), distanceKm: 2 })
    const thirdSave = moonApi.save({ ...flight(), distanceKm: 3 })

    expect(request).toHaveBeenCalledTimes(1)
    expect((request as jest.Mock).mock.calls[0][1].data.distanceKm).toBe(1)

    resolveFirst(response(1))
    await firstSave
    await Promise.resolve()

    expect(request).toHaveBeenCalledTimes(2)
    expect((request as jest.Mock).mock.calls[1][1].data.distanceKm).toBe(3)

    resolveSecond(response(3))
    await Promise.all([secondSave, thirdSave])
})

test('PUT continues with the latest snapshot after a failed save', async () => {
    ;(request as jest.Mock).mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce({
        data: { ...flight(), distanceKm: 2, backgroundDistanceKm: 0, backgroundCoins: 0 },
    })

    const firstSave = moonApi.save({ ...flight(), distanceKm: 1 })
    const secondSave = moonApi.save({ ...flight(), distanceKm: 2 })

    await expect(firstSave).rejects.toThrow('timeout')
    await expect(secondSave).resolves.toMatchObject({ state: { distanceKm: 2 } })

    expect(request).toHaveBeenCalledTimes(2)
    expect((request as jest.Mock).mock.calls[1][1].data.distanceKm).toBe(2)
})

test('background flight speed is capped at the speed of light', () => {
    const state = flight()
    state.purchases.engine = 500
    state.speedKmh = SPEED_OF_LIGHT_KMH * 2
    const next = advanceState(state, state.savedAt + 1000)
    expect(next.speedKmh).toBe(SPEED_OF_LIGHT_KMH)
})
