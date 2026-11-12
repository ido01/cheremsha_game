import { Box, Paper } from '@mui/material'
import React from 'react'
import { useNavigate } from 'react-router-dom'

import { CoinBalance } from './components/CoinBalance'
import { FlightProgress } from './components/FlightProgress'
import { GameMenuButton } from './components/GameMenuButton'
import { GoalReachedDialog } from './components/GoalReachedDialog'
import { LeaderboardDialog } from './components/LeaderboardDialog'
import { ShopButton } from './components/ShopButton'
import { ShopDialog } from './components/ShopDialog'
import { SpeedIndicator } from './components/SpeedIndicator'
import { WelcomeDialog } from './components/WelcomeDialog'
import { useMoonCanvas } from './hooks/useMoonCanvas'
import { useMoonGame } from './hooks/useMoonGame'
import { useMoonStatusBarColor } from './hooks/useMoonStatusBarColor'
import { usePageScrollLock } from './hooks/usePageScrollLock'
import { MOON_SKY_TOP_COLOR } from './utils/scene'

/** Moon game shell: composition of the flight state, canvas and HUD. */
export const Moon: React.FC = () => {
    const game = useMoonGame()
    const navigate = useNavigate()
    useMoonStatusBarColor()
    usePageScrollLock()
    useMoonCanvas({
        loading: game.loading,
        canvasRef: game.canvasRef,
        runningRef: game.runningRef,
        distanceRef: game.distanceRef,
        visualDistanceRef: game.visualDistanceRef,
        speedRef: game.speedRef,
        purchasesRef: game.purchasesRef,
        lastUpdateRef: game.lastUpdateRef,
        boostActiveRef: game.boostActiveRef,
        arrivalSavedRef: game.arrivalSavedRef,
        boostSaveTimerRef: game.boostSaveTimerRef,
        animationControlRef: game.animationControlRef,
        advanceFlight: game.advanceFlight,
        persist: game.persist,
        activateBoost: game.activateBoost,
        onHudUpdate: game.updateHud,
    })

    const exitToGameList = () => {
        game.persist()
        location.href = '/games'
    }

    return (
        <Box
            sx={{
                position: 'fixed',
                inset: 0,
                width: '100%',
                height: '100dvh',
                flex: '1 1 auto',
                minHeight: 0,
                display: 'flex',
                alignItems: 'stretch',
                justifyContent: 'stretch',
                boxSizing: 'border-box',
                overflow: 'hidden',
                bgcolor: MOON_SKY_TOP_COLOR,
                touchAction: 'none',
                overscrollBehavior: 'none',
            }}
        >
            <WelcomeDialog
                welcome={game.welcome}
                error={game.error}
                coins={game.coins}
                coinPopKey={game.coinPopKey}
                onContinue={game.startFlight}
                onReload={() => window.location.reload()}
            />
            <GoalReachedDialog celebration={game.goalCelebration} onContinue={game.dismissGoalCelebration} />
            <Paper
                square
                sx={{
                    width: '100%',
                    height: '100%',
                    flex: 1,
                    minHeight: 0,
                    boxSizing: 'border-box',
                    overflow: 'hidden',
                    position: 'relative',
                    bgcolor: MOON_SKY_TOP_COLOR,
                }}
            >
                <Box
                    sx={{
                        position: 'absolute',
                        zIndex: 1,
                        top: 16,
                        left: 16,
                        display: 'flex',
                        gap: '8px',
                        alignItems: 'center',
                        pointerEvents: 'none',
                    }}
                >
                    <CoinBalance coins={game.coins} coinPopKey={game.coinPopKey} gap="8px" color="#e79b49" compact />
                </Box>
                <SpeedIndicator speedKmh={game.speedKmh} />
                <ShopButton
                    distanceKm={game.distanceKm}
                    coins={game.coins}
                    purchases={game.purchases}
                    onOpen={() => game.setShopOpen(true)}
                />
                <GameMenuButton onOpenLeaderboard={() => game.setLeaderboardOpen(true)} onExit={exitToGameList} />
                <LeaderboardDialog open={game.leaderboardOpen} onClose={() => game.setLeaderboardOpen(false)} />
                <ShopDialog
                    open={game.shopOpen}
                    coins={game.coins}
                    coinPopKey={game.coinPopKey}
                    purchases={game.purchases}
                    onClose={() => game.setShopOpen(false)}
                    onBuy={game.buyUpgrade}
                />
                <canvas
                    ref={game.canvasRef}
                    aria-label="Путь ракеты по Солнечной системе"
                    style={{ display: 'block', width: '100%', height: '100%' }}
                />
                <FlightProgress distanceKm={game.distanceKm} />
            </Paper>
        </Box>
    )
}
