import { Box } from '@mui/material'
import React from 'react'

import { getSpeedDisplay } from '../utils/speed'

interface SpeedIndicatorProps {
    speedKmh: number
    distanceKm: number
}

export const SpeedIndicator: React.FC<SpeedIndicatorProps> = ({ speedKmh, distanceKm }) => {
    const speed = getSpeedDisplay(speedKmh, distanceKm)

    return (
        <Box
            sx={{
                position: 'absolute',
                top: 16,
                left: 0,
                width: '100%',
                display: 'flex',
                justifyContent: 'center',
                pointerEvents: 'none',
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    borderTopLeftRadius: '50%',
                    borderTopRightRadius: '50%',
                    borderBottomLeftRadius: '8px',
                    borderBottomRightRadius: '8px',
                    p: '8px 16px',
                    backgroundColor: '#BBDEFB20',
                    color: '#BBDEFB',
                }}
            >
                <Box sx={{ fontSize: '32px', fontStyle: 'italic' }}>{speed.value}</Box>
                <Box sx={{ fontSize: '11px', lineHeight: '0px' }}>{speed.unit}</Box>
            </Box>
        </Box>
    )
}
