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
    best: number | null
    onChangeState: (state: EGameState) => void
}

export const Menu: React.FC<MenuProps> = ({ best, onChangeState }) => {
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

    const handlePlay = () => {
        setOpenHelp(false)
        onChangeState(EGameState.GAME)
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
                <Typography color="#546E7A" fontWeight={500}>
                    Лучший результат: {best ?? '—'}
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
                            <StepLabel>Раунд</StepLabel>
                            <StepContent>
                                <Typography sx={{ mb: 1 }}>
                                    На экране появится эмодзи, скрытый под пиксельной мозаикой.
                                </Typography>
                                <Typography sx={{ mb: 1 }}>
                                    Сначала виден только один средний цвет. Затем картинка постепенно раскрывается
                                    сеткой 2×2, 3×3, 4×4 и так далее.
                                </Typography>
                                <Typography>Угадайте эмодзи, пока не закончилось время раунда.</Typography>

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
                            <StepLabel>Ответы и очки</StepLabel>
                            <StepContent>
                                <Typography sx={{ mb: 1 }}>
                                    Под картинкой будет четыре варианта ответа. Выберите эмодзи, который изображён на
                                    экране.
                                </Typography>
                                <Typography sx={{ mb: 1 }}>
                                    Чем раньше вы угадаете эмодзи, тем больше очков получите: на первом этапе —
                                    максимум, на полностью открытой сетке — 1 очко.
                                </Typography>
                                <Typography>
                                    Правильный ответ запускает новый раунд. Неправильный ответ или окончание времени
                                    завершают игру.
                                </Typography>

                                <Box sx={{ mb: 2 }}>
                                    <div>
                                        <Button variant="contained" onClick={handleNext} sx={{ mt: 1, mr: 1 }}>
                                            Далее
                                        </Button>
                                        <Button onClick={handleBack} sx={{ mt: 1, mr: 1 }}>
                                            Назад
                                        </Button>
                                    </div>
                                </Box>
                            </StepContent>
                        </Step>

                        <Step key={2}>
                            <StepLabel>Сложность и рекорд</StepLabel>
                            <StepContent>
                                <Typography sx={{ mb: 1 }}>
                                    После каждого правильного ответа раунды становятся быстрее: сокращается время
                                    раскрытия картинки и финальная пауза.
                                </Typography>
                                <Typography sx={{ mb: 1 }}>
                                    Очки за все угаданные эмодзи суммируются. Лучший результат сохраняется и
                                    отображается в меню и на игровом экране.
                                </Typography>
                                <Typography>Игра продолжается до первой ошибки или окончания времени.</Typography>

                                <Box sx={{ mb: 2 }}>
                                    <div>
                                        <Button variant="contained" onClick={handlePlay} sx={{ mt: 1, mr: 1 }}>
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
