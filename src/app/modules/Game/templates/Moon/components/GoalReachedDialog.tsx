import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import React from 'react'

import { moonAsset } from '../utils/assets'
import type { MoonGoalCelebration } from '../utils/progress'
import { getGoalIndex, getNextDestination } from '../utils/progress'

interface GoalReachedDialogProps {
    celebration: MoonGoalCelebration | null
    onContinue: () => void
}

export const GoalReachedDialog: React.FC<GoalReachedDialogProps> = ({ celebration, onContinue }) => {
    const destination = celebration?.destination ?? null
    const nextDestination = destination ? getNextDestination(destination) : null
    const isFinal = destination !== null && nextDestination === null
    const isMoon = destination !== null && getGoalIndex(destination) === 0

    return (
        <Dialog open={celebration !== null} onClose={onContinue} fullWidth maxWidth="xs">
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <EmojiEventsIcon color="warning" />
                <Typography variant="h4" component="span">
                    Цель достигнута!
                </Typography>
            </DialogTitle>
            <DialogContent>
                {destination && celebration && (
                    <>
                        <Box
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: 1.5,
                                textAlign: 'center',
                            }}
                        >
                            {destination.image ? (
                                <Box
                                    component="img"
                                    src={moonAsset(destination.image)}
                                    alt={destination.name}
                                    sx={{ display: 'block', width: 96, height: 96, objectFit: 'contain' }}
                                />
                            ) : (
                                <Box
                                    role="img"
                                    aria-label={destination.name}
                                    sx={{
                                        width: 96,
                                        height: 96,
                                        borderRadius: '50%',
                                        background: 'radial-gradient(circle, #fff6c0 0%, #ffb300 55%, #ff6f00 100%)',
                                        boxShadow: '0 0 24px rgba(255, 193, 7, 0.65)',
                                    }}
                                />
                            )}
                            <Box>
                                <Typography variant="h6">{destination.name}</Typography>
                                <Typography variant="body3">
                                    {`${Math.round(destination.distanceKm).toLocaleString('ru-RU')} км от Земли`}
                                </Typography>
                            </Box>
                        </Box>
                        <Typography variant="body3" sx={{ mt: 2 }}>
                            {`Поздравляем! Вы достигли цели «${destination.name}».`}
                        </Typography>
                        {isMoon && (
                            <Alert severity="warning" sx={{ mt: 2 }}>
                                Обратите внимание: начиная с Луны скорость отображается в км/с, а не в км/ч — так
                                удобнее на межпланетных расстояниях.
                            </Alert>
                        )}
                        {celebration.reachedInBackground && (
                            <Typography variant="body3" sx={{ mt: 1 }}>
                                Цель была достигнута, пока вас не было: автопилот справился с полётом.
                            </Typography>
                        )}
                        <Typography variant="body3" sx={{ mt: 1 }}>
                            {nextDestination
                                ? `Впереди новая цель — ${nextDestination.name}. Не сбавляйте скорость!`
                                : 'Вы прошли весь маршрут через Солнечную систему. Это был долгий путь!'}
                        </Typography>
                    </>
                )}
            </DialogContent>
            <DialogActions>
                <Button
                    variant="contained"
                    color={isFinal ? 'success' : 'warning'}
                    sx={{ py: 1, width: '100%' }}
                    onClick={onContinue}
                >
                    {isFinal ? 'Завершить маршрут' : 'Продолжить полёт'}
                </Button>
            </DialogActions>
        </Dialog>
    )
}
