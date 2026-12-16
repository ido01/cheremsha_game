import { Box } from '@mui/material'
import React, { useState } from 'react'
import { EGameState } from 'types/IGame'

import { Game } from './components/Game'
import { Menu } from './components/Menu'
import { Results } from './components/Results'

export const Emoji: React.FC = () => {
    const [state, setState] = useState<EGameState>(EGameState.INIT)

    return (
        <Box
            sx={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                backgroundColor: '#CFD8DC',
            }}
        >
            {state === EGameState.INIT && <Menu onChangeState={setState} />}
            {state === EGameState.GAME && <Game onChangeState={setState} />}
            {state === EGameState.RESULT && <Results onChangeState={setState} />}
        </Box>
    )
}
