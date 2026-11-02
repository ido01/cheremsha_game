import { Box } from '@mui/material'
import React from 'react'

interface Props {
    status?: string
    size: number
    color: number
    index: number
    onClick: (index: number) => void
}

const Colors = [
    '#B0BEC5',
    '#F44336',
    '#4CAF50',
    '#03A9F4',
    '#673AB7',
    '#E91E63',
    '#3F51B5',
    '#009688',
    '#00BCD4',
    '#CDDC39',
    '#8BC34A',
    '#FF9800',
    '#FFEB3B',
]

export const ButtonKey: React.FC<Props> = ({ status, size, color, index, onClick }) => {
    const handleClick = () => {
        onClick(index)
    }
    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
                justifyContent: 'center',
                alignItems: 'center',
            }}
        >
            <Box
                sx={{
                    width: `${size}px`,
                    height: `${size}px`,
                    borderRadius: '8px',
                    backgroundColor: Colors[color % Colors.length],
                    boxShadow: `0 0 10px ${Colors[color % Colors.length]}30, 0 0 10px ${
                        Colors[color % Colors.length]
                    }30, 0 0 10px ${Colors[color % Colors.length]}60, 0 0 10px ${Colors[color % Colors.length]}60`,
                    position: 'relative',
                    overflow: 'hidden',
                    transition: '0.3s',
                    cursor: 'pointer',
                    ':before': {
                        content: '""',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        backgroundImage: 'radial-gradient(transparent, #000)',
                        overflow: 'hidden',
                        opacity: 0.1,
                    },
                    ':after': {
                        content: '""',
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        // backgroundImage: 'radial-gradient(#fff9, transparent)',
                        overflow: 'hidden',
                        opacity: 0.2,
                        background:
                            'radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.9) 0%, rgba(255, 222, 0, 0.6) 40%, rgba(255, 170, 0, 0.8) 85%, rgba(150, 50, 0, 0.9) 100%)',
                    },
                    ':active': {
                        boxShadow: `0 0 2px ${Colors[color % Colors.length]}30, 0 0 2px ${
                            Colors[color % Colors.length]
                        }30, 0 0 2px ${Colors[color % Colors.length]}30, 0 0 2px ${Colors[color % Colors.length]}30`,

                        ':after': {
                            backgroundImage: 'radial-gradient(#fff, transparent)',
                        },
                        ':before': {
                            backgroundImage: 'radial-gradient(transparent, #000)',
                            opacity: 0.2,
                        },
                    },
                }}
                onClick={handleClick}
            ></Box>

            {status && (
                <Box
                    sx={{
                        borderRadius: '50%',
                        width: '8px',
                        height: '8px',
                        backgroundColor:
                            status === 'o'
                                ? '#B0BEC5'
                                : status === 'e'
                                ? '#F44336'
                                : status === 's'
                                ? '#4CAF50'
                                : status === 'w'
                                ? '#FFA000'
                                : '#B0BEC5',
                    }}
                ></Box>
            )}
        </Box>
    )
}
