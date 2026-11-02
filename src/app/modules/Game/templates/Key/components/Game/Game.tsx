import LogoutIcon from '@mui/icons-material/Logout'
import ReplayIcon from '@mui/icons-material/Replay'
import { Box, Button, IconButton, Typography } from '@mui/material'
import React, { useEffect, useMemo, useState } from 'react'
import { EGameState } from 'types/IGame'
import { request } from 'utils/request'

import { IKey, KeyResponse } from '../../types'
import { Line } from './Line'

interface Game {
    level: number
    size: number
    onEndGame: () => void
    onChangeState: (state: EGameState) => void
}

export const Game: React.FC<Game> = ({ onChangeState }) => {
    const [loading, setLoading] = useState(true)
    const [game, setGame] = useState<IKey>()
    const [tmp, setTmp] = useState('')

    const initValue = useMemo(() => {
        return Array(game?.length).fill(0).join('')
    }, [game])

    const getGame = () => {
        setLoading(true)
        request('games/getKeyGame').then((response: KeyResponse) => {
            setTmp('')
            setGame(response.data)
            setLoading(false)
        })
    }

    const nextGame = () => {
        setLoading(true)
        request('games/nextKeyGame').then((response: KeyResponse) => {
            setTmp('')
            setGame(response.data)
            setLoading(false)
        })
    }

    const handleReload = () => {
        request('games/resetKeyGame', {
            method: 'POST',
        }).then((response: KeyResponse) => {
            setTmp('')
            setGame(response.data)
        })
    }

    const sendCheck = () => {
        request('games/setKeyGame', {
            method: 'POST',
            data: {
                value: tmp,
            },
        }).then((response: KeyResponse) => {
            setTmp('')
            setGame(response.data)
        })
    }

    const handleCheck = (value: string) => {
        setTmp(value)
    }

    useEffect(() => {
        getGame()
    }, [])

    return (
        <Box>
            <Box
                sx={{
                    px: { xs: 2, md: 2, lg: 4 },
                    height: '88px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                }}
            >
                <Typography variant="h6">Уровень: {game?.game}</Typography>

                <Box
                    sx={{
                        display: 'flex',
                        gap: 1,
                    }}
                >
                    <IconButton onClick={() => onChangeState(EGameState.INIT)}>
                        <LogoutIcon />
                    </IconButton>
                </Box>
            </Box>
            <Box
                sx={{
                    flex: '1 0 auto',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: 2,
                    px: { xs: 2, md: 2, lg: 4 },
                    pb: 2,
                    overflow: 'auto',
                    maxHeight: 'calc(100vh - 180px)',
                }}
            >
                {!loading && game && (
                    <>
                        {game.trys.map((item, index) => (
                            <Line
                                key={index}
                                max={game.max}
                                initialValue={item.value}
                                statusValue={item.result}
                                status={item.status}
                            />
                        ))}
                        {game.trys.length < game.length && game.status !== 'success' && (
                            <Line
                                key={game.trys.length + 1}
                                max={game.max}
                                initialValue={initValue}
                                statusValue=""
                                onClick={handleCheck}
                            />
                        )}
                    </>
                )}
            </Box>

            {/* {game && game.status === 'success' && (
                <Box
                    sx={{
                        px: 4,
                        py: 2,
                        textAlign: 'center',
                        position: 'fixed',
                        bottom: 0,
                        left: 0,
                        width: '100%',
                        backgroundColor: '#CFD8DC',
                    }}
                >
                    <Button
                        fullWidth
                        disabled={loading}
                        color="success"
                        variant="contained"
                        size="large"
                        onClick={nextGame}
                    >
                        Следующий уровень
                    </Button>
                </Box>
            )} */}
            <Box
                sx={{
                    px: { xs: 2, md: 2, lg: 4 },
                    py: 2,
                    textAlign: 'center',
                    position: 'fixed',
                    bottom: 0,
                    left: 0,
                    width: '100%',
                    backgroundColor: '#CFD8DC',
                    display: 'flex',
                    gap: 1,
                }}
            >
                {game && game.status === 'success' && (
                    <Button
                        fullWidth
                        disabled={loading}
                        color="success"
                        variant="outlined"
                        size="large"
                        onClick={nextGame}
                        sx={{
                            fontSize: '14px',
                            borderRadius: '8px',
                            padding: '0px 4px',
                            textDecoration: 'none',
                        }}
                    >
                        Следующий уровень
                    </Button>
                )}
                {game && game.status !== 'success' && game.trys.length === game.length && (
                    <Button
                        fullWidth
                        disabled={loading}
                        color="error"
                        variant="outlined"
                        size="large"
                        onClick={handleReload}
                        sx={{
                            fontSize: '14px',
                            borderRadius: '8px',
                            padding: '0px 4px',
                            textDecoration: 'none',
                        }}
                    >
                        Перезагрузить
                    </Button>
                )}
                {game && game.status !== 'success' && game.trys.length !== game.length && (
                    <Button
                        fullWidth
                        disabled={loading}
                        color="primary"
                        variant="outlined"
                        size="large"
                        onClick={sendCheck}
                        sx={{
                            fontSize: '14px',
                            borderRadius: '8px',
                            padding: '0px 4px',
                            textDecoration: 'none',
                        }}
                    >
                        Проверить
                    </Button>
                )}

                <Box
                    sx={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '68px',
                    }}
                >
                    <Typography
                        color="#78909C"
                        sx={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                        }}
                        variant="h6"
                    >
                        {game && game.status === 'success' && game.trys.length}
                        {game &&
                            game.status !== 'success' &&
                            game.trys.length < game.try &&
                            (game.trys.length || 0) + 1}
                        {game && game.status !== 'success' && game.trys.length >= game.try && game.try}
                    </Typography>
                    <Typography color="#90A4AE" variant="h4">
                        /
                    </Typography>
                    <Typography
                        color="#90A4AE"
                        sx={{
                            position: 'absolute',
                            bottom: 0,
                            right: 0,
                        }}
                        variant="h6"
                    >
                        {game?.try}
                    </Typography>
                </Box>

                {game && game.status !== 'success' && game.trys.length !== game.length && (
                    <Button
                        disabled={loading}
                        color="error"
                        variant="outlined"
                        size="large"
                        sx={{
                            fontSize: '14px',
                            borderRadius: '8px',
                            padding: 0,
                            textDecoration: 'none',
                        }}
                        onClick={handleReload}
                    >
                        <ReplayIcon />
                    </Button>
                )}
            </Box>
            {/* {game && game.status !== 'success' && game.trys.length === game.length && (
                <Box
                    sx={{
                        px: 4,
                        py: 2,
                        textAlign: 'center',
                        position: 'fixed',
                        bottom: 0,
                        left: 0,
                        width: '100%',
                        backgroundColor: '#CFD8DC',
                    }}
                >
                    <Button
                        fullWidth
                        disabled={loading}
                        color="error"
                        variant="contained"
                        size="large"
                        onClick={handleReload}
                    >
                        Перезагрузить
                    </Button>
                </Box>
            )} */}
        </Box>
    )
}
