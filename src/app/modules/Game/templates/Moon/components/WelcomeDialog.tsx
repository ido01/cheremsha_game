import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import React from 'react'

import type { FlightResponse } from '../api'
import { CoinBalance } from './CoinBalance'

interface WelcomeDialogProps {
    welcome: FlightResponse | null
    error: string
    coins: number
    coinPopKey: number
    onContinue: () => void
    onReload: () => void
}

export const WelcomeDialog: React.FC<WelcomeDialogProps> = ({
    welcome,
    error,
    coins,
    coinPopKey,
    onContinue,
    onReload,
}) => (
    <Dialog open={welcome !== null || Boolean(error)}>
        <DialogTitle>
            <Typography variant="h4">{error ? 'Упс!' : welcome?.state.started ? 'С возвращением!' : 'Moon'}</Typography>
        </DialogTitle>
        <DialogContent>
            {error ? (
                <>
                    <Typography variant="body1">Что-то пошло не так :(</Typography>
                    <Typography>И нам очень жаль! Повторите загрузку с надеждой на иной исход.</Typography>
                </>
            ) : (
                welcome && (
                    <>
                        {!welcome.state.started && (
                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                <Typography variant="body3">Готовы долететь до Луны?</Typography>
                                <Typography variant="body3">
                                    Стартуем с 300 км/ч. Ускоряемся скроллом, свайпами и улучшениями в магазине.
                                </Typography>
                                <Typography variant="body3">Полет продолжится даже после выхода из игры.</Typography>
                            </Box>
                        )}
                        {welcome.state.started && (
                            <>
                                <Typography variant="body3">Пока вас не было, автопилот пролетел:</Typography>
                                <Typography variant="h6">{`${welcome.backgroundDistanceKm.toLocaleString('ru-RU', {
                                    maximumFractionDigits: 2,
                                })} км`}</Typography>
                                {welcome.backgroundCoins > 0 && (
                                    <Box sx={{ mt: 1 }}>
                                        <Typography variant="body3">Вы заработали:</Typography>
                                        <CoinBalance
                                            coins={welcome.backgroundCoins}
                                            coinPopKey={coinPopKey}
                                            color="#df813c"
                                            sx={{ zIndex: 1 }}
                                        />
                                    </Box>
                                )}
                            </>
                        )}
                    </>
                )
            )}
        </DialogContent>
        <DialogActions>
            {welcome && !error && (
                <Button
                    variant="contained"
                    color={welcome.state.started ? 'warning' : 'success'}
                    sx={{ py: 1, width: '100%' }}
                    onClick={onContinue}
                >
                    {welcome.state.started ? 'Продолжить' : 'Старт'}
                </Button>
            )}
            {error && (
                <Button variant="contained" color="error" sx={{ py: 0, width: '100%' }} onClick={onReload}>
                    Повторить загрузку
                </Button>
            )}
        </DialogActions>
    </Dialog>
)
