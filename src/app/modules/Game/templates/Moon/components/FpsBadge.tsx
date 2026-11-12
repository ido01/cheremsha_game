import { Box } from '@mui/material'
import React from 'react'

interface FpsBadgeProps {
    fps: number
}

export const FpsBadge: React.FC<FpsBadgeProps> = ({ fps }) => (
    <Box
        sx={{
            position: 'absolute',
            zIndex: 2,
            right: 40,
            bottom: 16,
            bgcolor: 'rgba(3, 7, 22, 0.78)',
            color: 'rgba(206, 220, 255, 0.85)',
            borderRadius: 1,
            px: 1,
            py: 0.5,
            fontSize: '11px',
            fontVariantNumeric: 'tabular-nums',
            pointerEvents: 'none',
        }}
    >
        FPS: {fps}
    </Box>
)
