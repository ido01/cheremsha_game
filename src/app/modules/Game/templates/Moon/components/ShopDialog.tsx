import CloseIcon from '@mui/icons-material/Close'
import { Box, Dialog, DialogContent, DialogTitle, IconButton, Typography } from '@mui/material'
import React from 'react'

import type { Purchases, Upgrade } from '../economy'
import { getTotalUpgradeLevel, upgradePrice } from '../economy'
import { SHOP_UPGRADE_KINDS } from '../utils/shop'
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

export const ShopDialog: React.FC<ShopDialogProps> = ({ open, coins, coinPopKey, purchases, onClose, onBuy }) => {
    const totalLevel = getTotalUpgradeLevel(purchases)
    const price = upgradePrice(totalLevel)

    return (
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
                    <Box>
                        <Typography variant="body3">Улучшения полета</Typography>
                        <Typography variant="body3" sx={{ fontWeight: 100, display: 'block', fontSize: '11px' }}>
                            Суммарный уровень: {totalLevel}. Цена общая для всех улучшений.
                        </Typography>
                    </Box>
                    <CoinBalance coins={coins} coinPopKey={coinPopKey} color="#df813c" sx={{ zIndex: 1 }} />
                </Box>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                    {SHOP_UPGRADE_KINDS.map((kind) => (
                        <UpgradeCard
                            key={kind}
                            kind={kind}
                            level={purchases[kind]}
                            price={price}
                            coins={coins}
                            onBuy={onBuy}
                        />
                    ))}
                </Box>
            </DialogContent>
        </Dialog>
    )
}
