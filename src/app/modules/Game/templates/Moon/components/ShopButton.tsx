import StoreIcon from '@mui/icons-material/Store'
import { Badge, IconButton } from '@mui/material'
import React, { useMemo } from 'react'

import type { Purchases } from '../economy'
import { canBuyAnyUpgrade } from '../utils/shop'

interface ShopButtonProps {
    distanceKm: number
    coins: number
    purchases: Purchases
    onOpen: () => void
}

export const ShopButton: React.FC<ShopButtonProps> = ({ distanceKm, coins, purchases, onOpen }) => {
    const canBuy = useMemo(() => canBuyAnyUpgrade(distanceKm, coins, purchases), [distanceKm, coins, purchases])

    return (
        <IconButton
            size="large"
            onClick={onOpen}
            sx={{ color: '#e79b49', position: 'absolute', zIndex: 2, bottom: 16, left: 16 }}
        >
            <StoreIcon />
            {canBuy && (
                <Badge
                    badgeContent={''}
                    color="error"
                    overlap="circular"
                    sx={{
                        top: '-8px',
                        right: '2px',
                        '& .MuiBadge-badge': {
                            padding: 0,
                            width: '8px',
                            height: '8px',
                            minWidth: '8px',
                            borderRadius: '50%',
                        },
                    }}
                />
            )}
        </IconButton>
    )
}
