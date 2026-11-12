import CloseIcon from '@mui/icons-material/Close'
import { Box, CircularProgress, Dialog, IconButton, Typography } from '@mui/material'
import Table from 'app/components/Table'
import { AvatarImage } from 'app/modules/Profile/components/AvatarImage'
import React, { useEffect, useState } from 'react'
import type { TTableRowData } from 'types/ITableDisplay'

import type { MoonLeaderboardEntry } from '../api'
import { moonApi } from '../api'
import { formatCoins } from '../utils/formatCoins'
import { MOON_SKY_TOP_COLOR } from '../utils/scene'

interface LeaderboardDialogProps {
    open: boolean
    onClose: () => void
}

const getUserName = (item: MoonLeaderboardEntry) => {
    const name = [item.user?.last_name, item.user?.name].filter(Boolean).join(' ')
    return name || item.user?.username || 'Игрок'
}

const formatDistance = (distanceKm: number) =>
    Number.isFinite(distanceKm) ? `${Math.floor(distanceKm).toLocaleString('ru-RU')} км` : '—'

const formatBalance = (coins: number) => (Number.isFinite(coins) ? formatCoins(coins) : '—')

const tableRows: TTableRowData[] = [
    {
        title: '',
        name: 'name',
        xs: 12,
        element: (item: MoonLeaderboardEntry, index?: number) => (
            <Box
                sx={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                    pr: 2,
                    pl: 1,
                    color: '#fff',
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, minWidth: 0 }}>
                    {index !== undefined && (
                        <Box
                            sx={{
                                flexShrink: 0,
                                borderRadius: '50%',
                                border: '2px solid #999',
                                width: '36px',
                                height: '36px',
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                            }}
                        >
                            <Typography variant="body3">{index + 1}</Typography>
                        </Box>
                    )}
                    <AvatarImage name={getUserName(item)} image={item.user?.image} size={36} />
                    <Typography variant="body2" noWrap>
                        {getUserName(item)}
                    </Typography>
                </Box>

                <Box sx={{ flexShrink: 0, textAlign: 'right' }}>
                    <Typography variant="body2" fontWeight="bold">
                        {formatDistance(item.distanceKm)}
                    </Typography>
                </Box>
            </Box>
        ),
    },
]

export const LeaderboardDialog: React.FC<LeaderboardDialogProps> = ({ open, onClose }) => {
    const [items, setItems] = useState<MoonLeaderboardEntry[]>([])
    const [isLoading, setLoading] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        if (!open) {
            setItems([])
            setError('')
            return
        }

        let cancelled = false
        const controller = new AbortController()
        setLoading(true)
        setError('')
        void moonApi
            .loadLeaderboard(controller.signal)
            .then((response) => {
                if (!cancelled) setItems(response)
            })
            .catch(() => {
                if (!cancelled) setError('Не удалось загрузить таблицу лидеров.')
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })

        return () => {
            cancelled = true
            controller.abort()
        }
    }, [open])

    return (
        <Dialog
            fullWidth
            maxWidth="sm"
            open={open}
            onClose={onClose}
            PaperProps={{
                sx: {
                    bgcolor: MOON_SKY_TOP_COLOR,
                    backgroundImage: 'none',
                },
            }}
        >
            <Box sx={{ position: 'relative', p: { xs: 2, sm: 3 }, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <IconButton
                    aria-label="Закрыть таблицу лидеров"
                    onClick={onClose}
                    sx={{ position: 'absolute', top: 8, right: 8, color: 'rgba(255, 255, 255, 0.7)' }}
                >
                    <CloseIcon />
                </IconButton>
                <Typography variant="h5" sx={{ pr: 5, color: '#fff' }}>
                    Таблица лидеров
                </Typography>

                {error ? (
                    <Typography color="error">{error}</Typography>
                ) : (
                    <>
                        {isLoading && items.length === 0 && (
                            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                                <CircularProgress sx={{ color: '#4fc3f7' }} />
                            </Box>
                        )}
                        {!isLoading && items.length === 0 && (
                            <Typography sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>Пока нет результатов</Typography>
                        )}
                        {items.length > 0 && (
                            <Table
                                items={items}
                                rows={tableRows}
                                isLoading={isLoading}
                                disableBorder
                                disablePadding
                                disableBgcolor
                            />
                        )}
                    </>
                )}
            </Box>
        </Dialog>
    )
}
