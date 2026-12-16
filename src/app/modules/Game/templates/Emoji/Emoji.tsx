import { Box } from '@mui/material'
import React, { useEffect, useState } from 'react'
import { EGameState, IGameResponse } from 'types/IGame'
import { request } from 'utils/request'

import { Game } from './components/Game'
import { Menu } from './components/Menu'
import { Results } from './components/Results'

export const Emoji: React.FC = () => {
    const [state, setState] = useState<EGameState>(EGameState.INIT)
    const [best, setBest] = useState<number | null>(null)

    useEffect(() => {
        request('games/emoji')
            .then((response: IGameResponse) => {
                setBest(response.data.best)
            })
            .catch(() => undefined)
    }, [])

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
            {state === EGameState.INIT && <Menu best={best} onChangeState={setState} />}
            {state === EGameState.GAME && <Game best={best} onChangeState={setState} onBestChange={setBest} />}
            {state === EGameState.RESULT && <Results onChangeState={setState} />}
        </Box>
    )
}
