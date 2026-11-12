import { Box } from '@mui/material'
import React, { useMemo } from 'react'

import { moonAsset } from '../utils/assets'
import { getFlightProgress } from '../utils/progress'

interface FlightProgressProps {
    distanceKm: number
}

export const FlightProgress: React.FC<FlightProgressProps> = ({ distanceKm }) => {
    const { destination, legProgress, goalImage, destinationDistanceLabel, travelledDistanceLabel } = useMemo(
        () => getFlightProgress(distanceKm),
        [distanceKm]
    )

    return (
        <Box
            role="progressbar"
            aria-label={`Прогресс до ${destination.name}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(legProgress * 100)}
            sx={{
                position: 'absolute',
                top: 16,
                right: 16,
                bottom: 72,
                width: 16,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                zIndex: 2,
                pointerEvents: 'none',
            }}
        >
            <Box
                sx={{
                    position: 'absolute',
                    top: 0,
                    right: 'calc(100% + 8px)',
                    height: 16,
                    display: 'flex',
                    alignItems: 'center',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 600,
                    lineHeight: 1,
                    whiteSpace: 'nowrap',
                    fontVariantNumeric: 'tabular-nums',
                    textShadow: '0 1px 3px rgba(0, 0, 0, 0.9)',
                }}
            >
                {destinationDistanceLabel}
            </Box>
            {goalImage ? (
                <Box
                    component="img"
                    src={moonAsset(goalImage)}
                    alt={destination.name}
                    sx={{ display: 'block', width: 16, height: 16, objectFit: 'contain' }}
                />
            ) : (
                <Box
                    title={destination.name}
                    sx={{
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        background: 'radial-gradient(circle, #fff6c0 0%, #ffb300 55%, #ff6f00 100%)',
                        boxShadow: '0 0 6px rgba(255, 193, 7, 0.9)',
                    }}
                />
            )}
            <Box
                sx={{
                    position: 'relative',
                    width: '1px',
                    flex: 1,
                    my: '6px',
                    bgcolor: 'rgba(255, 255, 255, 0.28)',
                    borderRadius: '1px',
                }}
            >
                <Box
                    sx={{
                        position: 'absolute',
                        left: 0,
                        bottom: 0,
                        width: '100%',
                        bgcolor: '#4fc3f7',
                        borderRadius: '1px',
                        transition: 'height 100ms linear',
                        willChange: 'height',
                    }}
                    style={{ height: `${legProgress * 100}%` }}
                />
                <Box
                    sx={{
                        position: 'absolute',
                        left: '50%',
                        width: 0,
                        height: 0,
                        borderTop: '5px solid transparent',
                        borderBottom: '5px solid transparent',
                        borderLeft: '9px solid #03a9f4',
                        transform: 'translate(-100%, 50%)',
                        filter: 'drop-shadow(0 0 3px rgba(3, 169, 244, 0.9))',
                        transition: 'bottom 100ms linear',
                        willChange: 'bottom',
                    }}
                    style={{ bottom: `${legProgress * 100}%` }}
                />
                <Box
                    sx={{
                        position: 'absolute',
                        right: 16,
                        transform: 'translateY(50%)',
                        color: '#fff',
                        fontSize: '11px',
                        fontWeight: 600,
                        lineHeight: 1,
                        whiteSpace: 'nowrap',
                        fontVariantNumeric: 'tabular-nums',
                        textShadow: '0 1px 3px rgba(0, 0, 0, 0.9)',
                        transition: 'bottom 100ms linear',
                        willChange: 'bottom',
                    }}
                    style={{ bottom: `${legProgress * 100}%` }}
                >
                    {travelledDistanceLabel}
                </Box>
            </Box>
            <Box
                component="img"
                src={moonAsset('earth.png')}
                alt="Земля"
                sx={{ display: 'block', width: 16, height: 16, objectFit: 'contain' }}
            />
        </Box>
    )
}
