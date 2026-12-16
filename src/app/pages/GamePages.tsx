import { DoWhite } from 'app/modules/Game/templates/DoWhite'
import { Emoji } from 'app/modules/Game/templates/Emoji'
import { Escape } from 'app/modules/Game/templates/Escape'
import { FindColor } from 'app/modules/Game/templates/FindColor'
import { Game2048 } from 'app/modules/Game/templates/Game2048'
import { GameList } from 'app/modules/Game/templates/GameList'
import { Key } from 'app/modules/Game/templates/Key/Key'
import { Moon } from 'app/modules/Game/templates/Moon'
import { Space } from 'app/modules/Game/templates/Space'
import { Game } from 'app/modules/Layout/templates/Game'
import React from 'react'
import { Route, Routes } from 'react-router-dom'

import { MainPage } from './MainPage'

export const GamePage: React.FC = () => (
    <Game>
        <Routes>
            <Route path={'/find_color'} element={<FindColor />} />
            <Route path={'/2048'} element={<Game2048 />} />
            <Route path={'/do_white'} element={<DoWhite />} />
            <Route path={'/space'} element={<Space />} />
            <Route path={'/escape'} element={<Escape />} />
            <Route path={'/key'} element={<Key />} />
            <Route path={'/emoji'} element={<Emoji />} />
            <Route path={'/moon'} element={<Moon />} />
            <Route path={'/'} element={<GameList />} />
            <Route path={'/*'} element={<MainPage />} />
        </Routes>
    </Game>
)
