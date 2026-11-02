import { Box } from '@mui/material'
import React, { useEffect, useState } from 'react'

import { ButtonKey } from './ButtonKey'

interface Props {
    max: number
    initialValue: string
    statusValue: string
    status?: 'success' | 'error'
    onClick?: (value: string) => void
}

export const Line: React.FC<Props> = ({ max, initialValue, statusValue, status, onClick }) => {
    const [value, setValue] = useState(initialValue.split('').map((v) => parseInt(v)))
    const statuses = statusValue.split('')

    const handleClick = (index: number) => {
        const newValue = [...value]
        newValue[index] = (newValue[index] % max) + 1
        setValue(newValue)
    }

    useEffect(() => {
        onClick?.(value.join(''))
    }, [value])

    return (
        <Box
            sx={{
                display: 'flex',
                width: '100%',
                gap: 1,
                justifyContent: 'space-between',
            }}
        >
            {value.map((v, i) => (
                <ButtonKey status={status && statuses[i]} key={i} index={i} size={34} color={v} onClick={handleClick} />
            ))}
        </Box>
    )
}
