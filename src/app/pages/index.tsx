import { GameList } from 'app/modules/Game/templates/GameList'
import React from 'react'
import { Route, Routes } from 'react-router-dom'

import { AuthPages } from './AuthPages'
import { GamePage } from './GamePages'

export const Pages: React.FC = () => (
    <Routes>
        <Route path="/auth/*" element={<AuthPages />} />

        <Route path={'/game/*'} element={<GamePage />} />
        <Route path={'/games'} element={<GameList />} />
        <Route path={'/*'} element={<GamePage />} />
    </Routes>
)
