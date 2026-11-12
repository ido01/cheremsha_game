import { Box, Paper } from '@mui/material'
import React from 'react'

import { CoinBalance } from './components/CoinBalance'
import { FlightProgress } from './components/FlightProgress'
import { FpsBadge } from './components/FpsBadge'
import { ShopButton } from './components/ShopButton'
import { ShopDialog } from './components/ShopDialog'
import { SpeedIndicator } from './components/SpeedIndicator'
import { WelcomeDialog } from './components/WelcomeDialog'
import { useMoonCanvas } from './hooks/useMoonCanvas'
import { useMoonGame } from './hooks/useMoonGame'

/** Moon game shell: composition of the flight state, canvas and HUD. */
export const Moon: React.FC = () => {
    const game = useMoonGame()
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
        onFpsUpdate: game.updateFps,
    })

    return (
        <Box
            sx={{
                width: '100%',
                height: '100dvh',
                flex: '1 1 auto',
                minHeight: 0,
                display: 'flex',
                alignItems: 'stretch',
                justifyContent: 'stretch',
                boxSizing: 'border-box',
                overflow: 'hidden',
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
                    }}
                >
                    <CoinBalance coins={game.coins} coinPopKey={game.coinPopKey} gap="8px" color="#e79b49" />
                </Box>
                <SpeedIndicator speedKmh={game.speedKmh} />
                <ShopButton
                    distanceKm={game.distanceKm}
                    coins={game.coins}
                    purchases={game.purchases}
                    onOpen={() => game.setShopOpen(true)}
                />
                <FpsBadge fps={game.fps} />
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
