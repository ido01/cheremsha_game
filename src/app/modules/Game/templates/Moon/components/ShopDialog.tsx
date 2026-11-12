import CloseIcon from '@mui/icons-material/Close'
import { Box, Dialog, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material'
import React from 'react'

import type { Purchases, Upgrade } from '../economy'
import { UPGRADE_KINDS, upgradePrice } from '../economy'
import { CoinBalance } from './CoinBalance'
import { UpgradeCard } from './UpgradeCard'

interface ShopDialogProps {
    open: boolean
    coins: number
    coinPopKey: number
    purchases: Purchases
    onClose: () => void
    onBuy: (kind: Upgrade) => void
}

export const ShopDialog: React.FC<ShopDialogProps> = ({ open, coins, coinPopKey, purchases, onClose, onBuy }) => (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
        <DialogTitle>
            МАГАЗИН
            <IconButton
                aria-label="Закрыть магазин"
                onClick={onClose}
                size="small"
                sx={{ position: 'absolute', top: 8, right: 8 }}
            >
                <CloseIcon />
            </IconButton>
        </DialogTitle>
        <DialogContent>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
                <Typography variant="body3">Улучшения полета</Typography>
                <CoinBalance coins={coins} coinPopKey={coinPopKey} color="#df813c" sx={{ zIndex: 1 }} />
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                {UPGRADE_KINDS.map((kind) => {
                    const level = purchases[kind]
                    return (
                        <UpgradeCard
                            key={kind}
                            kind={kind}
                            level={level}
                            price={upgradePrice(level)}
                            coins={coins}
                            onBuy={onBuy}
                        />
                    )
                })}
            </Box>
        </DialogContent>
    </Dialog>
)
