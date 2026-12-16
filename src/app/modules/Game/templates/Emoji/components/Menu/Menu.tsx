import CurrencyRubleIcon from '@mui/icons-material/CurrencyRuble'
import {
    Box,
    Button,
    Dialog,
    DialogContent,
    DialogTitle,
    Step,
    StepContent,
    StepLabel,
    Stepper,
    Typography,
} from '@mui/material'
import React, { useState } from 'react'
import { EGameState } from 'types/IGame'

interface MenuProps {
    onChangeState: (state: EGameState) => void
}

export const Menu: React.FC<MenuProps> = ({ onChangeState }) => {
    const [activeStep, setActiveStep] = useState(0)
    const [openHelp, setOpenHelp] = useState<boolean>(false)

    const handleNext = () => {
        setActiveStep((prevActiveStep) => prevActiveStep + 1)
    }

    const handleBack = () => {
        setActiveStep((prevActiveStep) => prevActiveStep - 1)
    }

    const handleRules = () => {
        setActiveStep(0)
        setOpenHelp(true)
    }

    return (
        <>
            <Box
                sx={{
                    flex: '1 0 auto',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: 2,
                    px: 4,
                    pt: 11,
                }}
            >
                <Typography
                    variant="h2"
                    color="#263238"
                    fontWeight={100}
                    sx={{
                        letterSpacing: -8,
                    }}
                >
                    Emoji
                </Typography>
                <Button
                    fullWidth
                    color="success"
                    variant="outlined"
                    size="large"
                    onClick={() => onChangeState(EGameState.GAME)}
                >
                    Играть
                </Button>
                <Button
                    fullWidth
                    color="warning"
                    variant="outlined"
                    size="large"
                    onClick={() => onChangeState(EGameState.RESULT)}
                >
                    Результаты
                </Button>
                <Button fullWidth color="primary" variant="outlined" size="large" onClick={handleRules}>
                    Правила игры
                </Button>
                <Button
                    fullWidth
                    startIcon={<CurrencyRubleIcon fontSize="small" />}
                    color="info"
                    variant="outlined"
                    size="large"
                    onClick={() => {
                        location.href = 'https://pay.cloudtips.ru/p/c6eafce9'
                    }}
                >
                    Поддержать автора
                </Button>
                <Button
                    fullWidth
                    color="error"
                    variant="outlined"
                    size="large"
                    onClick={() => (location.href = '/games')}
                >
                    Выйти с игры
                </Button>
            </Box>
            <Dialog fullWidth open={openHelp} onClose={() => setOpenHelp(false)} aria-labelledby="alert-dialog-title">
                <DialogTitle>Как играть</DialogTitle>

                <DialogContent>
                    <Stepper activeStep={activeStep} orientation="vertical">
                        <Step key={0}>
                            <StepLabel>Шаг 1</StepLabel>
                            <StepContent>
                                <Typography>Игра Emoji находится в разработке.</Typography>

                                <Box sx={{ mb: 2 }}>
                                    <div>
                                        <Button variant="contained" onClick={handleNext} sx={{ mt: 1, mr: 1 }}>
                                            Далее
                                        </Button>
                                        <Button disabled onClick={handleBack} sx={{ mt: 1, mr: 1 }}>
                                            Назад
                                        </Button>
                                    </div>
                                </Box>
                            </StepContent>
                        </Step>

                        <Step key={1}>
                            <StepLabel>Шаг 2</StepLabel>
                            <StepContent>
                                <Typography>Правила игры появятся позже.</Typography>
                                <Typography>Удачи!</Typography>

                                <Box sx={{ mb: 2 }}>
                                    <div>
                                        <Button
                                            variant="contained"
                                            onClick={() => setOpenHelp(false)}
                                            sx={{ mt: 1, mr: 1 }}
                                        >
                                            Играть
                                        </Button>
                                        <Button onClick={handleBack} sx={{ mt: 1, mr: 1 }}>
                                            Назад
                                        </Button>
                                    </div>
                                </Box>
                            </StepContent>
                        </Step>
                    </Stepper>
                </DialogContent>
            </Dialog>
        </>
    )
}
