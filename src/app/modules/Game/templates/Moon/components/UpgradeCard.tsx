import AvTimerIcon from '@mui/icons-material/AvTimer'
import BedtimeIcon from '@mui/icons-material/Bedtime'
import ElectricBoltIcon from '@mui/icons-material/ElectricBolt'
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn'
import SpeedIcon from '@mui/icons-material/Speed'
import { Box, Button, Typography } from '@mui/material'
import type { ElementType } from 'react'
import React from 'react'

import type { Upgrade } from '../economy'
import { UPGRADE_TITLES, upgradeEffectHint } from '../utils/shop'

const UPGRADE_ICONS: Record<Upgrade, ElementType> = {
    engine: SpeedIcon,
    scroll: ElectricBoltIcon,
    income: MonetizationOnIcon,
    time: AvTimerIcon,
    offline: BedtimeIcon,
}

interface UpgradeCardProps {
    kind: Upgrade
    level: number
    price: number
    coins: number
    onBuy: (kind: Upgrade) => void
}

export const UpgradeCard: React.FC<UpgradeCardProps> = ({ kind, level, price, coins, onBuy }) => {
    const disabled = coins < price
    const Icon = UPGRADE_ICONS[kind]

    return (
        <Box
            sx={{
                border: disabled ? '2px solid #90A4AE' : '2px solid #df813c',
                borderRadius: '16px',
                cursor: disabled ? 'default' : 'pointer',
                flex: 1,
                display: 'flex',
                gap: 1,
                px: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
            }}
            onClick={() => onBuy(kind)}
        >
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <Icon sx={{ fontSize: '48px', color: disabled ? '#90A4AE' : '#df813c' }} />
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                    <Typography variant="body3" sx={{ fontWeight: 500 }}>
                        {UPGRADE_TITLES[kind]}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center' }}>
                        <Typography variant="body3" sx={{ fontWeight: 100 }}>
                            Уровень:
                        </Typography>
                        <Typography variant="h6" sx={{ lineHeight: '12px' }}>
                            {level}
                        </Typography>
                    </Box>
                    <Typography variant="body3" sx={{ fontWeight: 100, fontSize: '11px' }}>
                        {upgradeEffectHint(kind, level)}
                    </Typography>
                </Box>
            </Box>

            <Button variant="contained" color="warning" disabled={disabled} sx={{ py: 0, px: 1 }}>
                {`${price.toLocaleString('ru-RU')} монет`}
            </Button>
        </Box>
    )
}
