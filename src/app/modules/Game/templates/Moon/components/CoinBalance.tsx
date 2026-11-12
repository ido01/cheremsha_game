import type { SxProps, Theme } from '@mui/material'
import { Box } from '@mui/material'
import { keyframes } from '@mui/material/styles'
import React from 'react'

import { COIN_IMAGE } from '../utils/assets'
import { formatCoins } from '../utils/formatCoins'

const COIN_POP_DURATION_MS = 200
const coinPop = keyframes`
    0% {
        transform: scale(1);
    }
    45% {
        transform: scale(1.35);
    }
    100% {
        transform: scale(1);
    }
`

interface CoinBalanceProps {
    coins: number
    coinPopKey: number
    size?: number
    fontSize?: string | number
    color?: string
    gap?: string
    compact?: boolean
    sx?: SxProps<Theme>
}

export const CoinBalance: React.FC<CoinBalanceProps> = ({
    coins,
    coinPopKey,
    size = 32,
    fontSize = '24px',
    color = '#e79b49',
    gap = '4px',
    compact = false,
    sx,
}) => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap, ...sx }}>
        <Box
            key={coinPopKey}
            sx={{
                height: `${size}px`,
                width: `${size}px`,
                backgroundImage: COIN_IMAGE,
                backgroundSize: 'cover',
                transformOrigin: 'center',
                animation: coinPopKey > 0 ? `${coinPop} ${COIN_POP_DURATION_MS}ms ease-out` : 'none',
            }}
        />
        <Box sx={{ color, fontWeight: 'bold', fontSize }}>
            {compact ? formatCoins(coins) : coins.toLocaleString('ru-RU')}
        </Box>
    </Box>
)
