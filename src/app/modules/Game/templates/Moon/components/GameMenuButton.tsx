import CurrencyRubleIcon from '@mui/icons-material/CurrencyRuble'
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents'
import ExitToAppIcon from '@mui/icons-material/ExitToApp'
import MenuIcon from '@mui/icons-material/Menu'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import { IconButton, ListItemIcon, ListItemText, Menu, MenuItem } from '@mui/material'
import React, { useState } from 'react'

interface GameMenuButtonProps {
    onOpenLeaderboard: () => void
    onExit: () => void
}

export const GameMenuButton: React.FC<GameMenuButtonProps> = ({ onOpenLeaderboard, onExit }) => {
    const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
    const open = Boolean(anchorEl)

    const handleClose = () => setAnchorEl(null)

    return (
        <>
            <IconButton
                size="large"
                aria-label="Открыть меню"
                aria-controls={open ? 'moon-menu' : undefined}
                aria-haspopup="true"
                aria-expanded={open}
                onClick={(event) => setAnchorEl(event.currentTarget)}
                sx={{ color: '#e79b49', position: 'absolute', zIndex: 2, bottom: 16, right: 16 }}
            >
                <MenuIcon />
            </IconButton>
            <Menu
                id="moon-menu"
                anchorEl={anchorEl}
                open={open}
                onClose={handleClose}
                anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
                transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            >
                <MenuItem onClick={handleClose}>
                    <ListItemIcon>
                        <PlayArrowIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Продолжить</ListItemText>
                </MenuItem>
                <MenuItem
                    onClick={() => {
                        handleClose()
                        onOpenLeaderboard()
                    }}
                >
                    <ListItemIcon>
                        <EmojiEventsIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Таблица лидеров</ListItemText>
                </MenuItem>
                <MenuItem
                    onClick={() => {
                        handleClose()
                        location.href = 'https://pay.cloudtips.ru/p/c6eafce9'
                    }}
                >
                    <ListItemIcon>
                        <CurrencyRubleIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>Поддержать автора</ListItemText>
                </MenuItem>

                <MenuItem
                    onClick={() => {
                        handleClose()
                        onExit()
                    }}
                >
                    <ListItemIcon>
                        <ExitToAppIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText>В список игр</ListItemText>
                </MenuItem>
            </Menu>
        </>
    )
}
