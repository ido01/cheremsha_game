import { CheckCircleOutline as CheckCircleOutlineIcon, HighlightOff as HighlightOffIcon } from '@mui/icons-material'
import LogoutIcon from '@mui/icons-material/Logout'
import TimerOutlinedIcon from '@mui/icons-material/TimerOutlined'
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    IconButton,
    LinearProgress,
    Typography,
} from '@mui/material'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { EGameState, IGameResponse } from 'types/IGame'
import { request } from 'utils/request'

/** 50 популярных эмодзи. Цветовые и skin-tone варианты не дублируются. */
export const POPULAR_EMOJIS: string[] = [
    '😂',
    '❤️',
    '🤣',
    '👍',
    '😭',
    '🙏',
    '😘',
    '🥰',
    '😍',
    '😊',
    '🎉',
    '😁',
    '💕',
    '🥳',
    '😎',
    '🤔',
    '💔',
    '😢',
    '🤗',
    '😅',
    '😉',
    '🙌',
    '🤩',
    '🥺',
    '😔',
    '👏',
    '💪',
    '😋',
    '😀',
    '😃',
    '😄',
    '😆',
    '😇',
    '🙂',
    '🙃',
    '😌',
    '😜',
    '🤪',
    '😝',
    '🤑',
    '🤭',
    '🤫',
    '😏',
    '🙄',
    '😬',
    '😐',
    '😑',
    '😶',
    '😴',
    '🤤',
]

const OPTION_COUNT = 4
const MAX_CANVAS_SIZE = 560
const INITIAL_FULL_EMOJI_VIEW_MS = 5_000
const MIN_FULL_EMOJI_VIEW_MS = 500
const FULL_EMOJI_VIEW_DECREASE_MS = 100
const INITIAL_ROUND_DURATION_MS = 15_000
const MIN_REVEAL_STEP_MS = 50
const REVEAL_STEP_DECREASE_MS = 12
const TIMER_TICK_MS = 100
const LOW_TIME_RATIO = 0.3
const NEXT_ROUND_DELAY_MS = 350
const EMOJI_REFERENCE_FONT_SIZE = 16
const MIN_GRID_SIZE = 8
const MIN_ALPHA = 16
const MIN_BLOCK_COVERAGE = 0.015
const EMOJI_FONT = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'

const getMinEmojiGridSize = (): number => {
    if (typeof document === 'undefined') return EMOJI_REFERENCE_FONT_SIZE

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) return EMOJI_REFERENCE_FONT_SIZE

    context.font = `${EMOJI_REFERENCE_FONT_SIZE}px ${EMOJI_FONT}`

    const sizes = POPULAR_EMOJIS.map((emoji) => {
        const metrics = context.measureText(emoji)
        const width = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight || metrics.width
        const height = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent || EMOJI_REFERENCE_FONT_SIZE

        return Math.min(width, height)
    })

    return Math.max(MIN_GRID_SIZE, Math.floor(Math.min(...sizes)))
}

const MAX_GRID_SIZE = getMinEmojiGridSize()
const REVEAL_STEP_COUNT = Math.max(1, MAX_GRID_SIZE - 1)
const INITIAL_REVEAL_STEP_MS = Math.max(
    MIN_REVEAL_STEP_MS,
    Math.floor((INITIAL_ROUND_DURATION_MS - INITIAL_FULL_EMOJI_VIEW_MS) / REVEAL_STEP_COUNT)
)

const getRevealStepMs = (completedRounds: number): number =>
    Math.max(MIN_REVEAL_STEP_MS, INITIAL_REVEAL_STEP_MS - completedRounds * REVEAL_STEP_DECREASE_MS)

const getFullEmojiViewMs = (completedRounds: number): number =>
    Math.max(MIN_FULL_EMOJI_VIEW_MS, INITIAL_FULL_EMOJI_VIEW_MS - completedRounds * FULL_EMOJI_VIEW_DECREASE_MS)

const getRoundDurationMs = (revealStepMs: number, fullEmojiViewMs: number): number =>
    REVEAL_STEP_COUNT * revealStepMs + fullEmojiViewMs

const getAnswerPoints = (revealGridSize: number): number =>
    Math.max(1, MAX_GRID_SIZE - Math.min(revealGridSize, MAX_GRID_SIZE) + 1)

const EMOJI_SOURCE_SIZE = Math.max(64, MAX_GRID_SIZE * 8)
const MIN_SOURCE_COMPONENT_AREA = Math.max(2, Math.round(EMOJI_SOURCE_SIZE / 32))

interface IBlockAverage {
    r: number
    g: number
    b: number
    alpha: number
}

const getBlockAverage = (
    data: Uint8ClampedArray,
    sourceSize: number,
    startX: number,
    startY: number,
    endX: number,
    endY: number
): IBlockAverage | null => {
    let red = 0
    let green = 0
    let blue = 0
    let alphaSum = 0
    let totalAlpha = 0

    for (let y = startY; y < endY; y += 1) {
        for (let x = startX; x < endX; x += 1) {
            const offset = (y * sourceSize + x) * 4
            const alpha = data[offset + 3]
            totalAlpha += alpha
            if (alpha < MIN_ALPHA) continue

            red += data[offset] * alpha
            green += data[offset + 1] * alpha
            blue += data[offset + 2] * alpha
            alphaSum += alpha
        }
    }

    if (!alphaSum) return null

    const blockArea = (endX - startX) * (endY - startY)
    const coverage = totalAlpha / (255 * blockArea)

    if (coverage < MIN_BLOCK_COVERAGE) return null

    return {
        r: Math.round(red / alphaSum),
        g: Math.round(green / alphaSum),
        b: Math.round(blue / alphaSum),
        alpha: coverage,
    }
}

const removeSmallSourceComponents = (imageData: ImageData): void => {
    const { data, width, height } = imageData
    const visited = new Uint8Array(width * height)
    const queue: number[] = []
    const component: number[] = []

    for (let y = 0; y < height; y += 1) {
        for (let x = 0; x < width; x += 1) {
            const startIndex = y * width + x
            if (visited[startIndex] || data[startIndex * 4 + 3] < MIN_ALPHA) continue

            let head = 0
            queue.length = 0
            component.length = 0
            visited[startIndex] = 1
            queue.push(startIndex)

            while (head < queue.length) {
                const index = queue[head]
                head += 1
                component.push(index)

                const currentX = index % width
                const currentY = Math.floor(index / width)

                for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
                    for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
                        if (!offsetX && !offsetY) continue

                        const nextX = currentX + offsetX
                        const nextY = currentY + offsetY
                        if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height) continue

                        const nextIndex = nextY * width + nextX
                        if (visited[nextIndex] || data[nextIndex * 4 + 3] < MIN_ALPHA) continue

                        visited[nextIndex] = 1
                        queue.push(nextIndex)
                    }
                }
            }

            if (component.length >= MIN_SOURCE_COMPONENT_AREA) continue

            for (let index = 0; index < component.length; index += 1) {
                const offset = component[index] * 4
                data[offset] = 0
                data[offset + 1] = 0
                data[offset + 2] = 0
                data[offset + 3] = 0
            }
        }
    }
}

const createEmojiSourceData = (emoji: string): ImageData | null => {
    if (typeof document === 'undefined') return null

    const canvas = document.createElement('canvas')
    canvas.width = EMOJI_SOURCE_SIZE
    canvas.height = EMOJI_SOURCE_SIZE

    const context = canvas.getContext('2d')
    if (!context) return null

    const fontSize = EMOJI_SOURCE_SIZE * 0.82
    context.clearRect(0, 0, EMOJI_SOURCE_SIZE, EMOJI_SOURCE_SIZE)
    context.font = `${fontSize}px ${EMOJI_FONT}`
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(emoji, EMOJI_SOURCE_SIZE / 2, EMOJI_SOURCE_SIZE / 2)

    const imageData = context.getImageData(0, 0, EMOJI_SOURCE_SIZE, EMOJI_SOURCE_SIZE)
    removeSmallSourceComponents(imageData)

    return imageData
}

const pickRandomEmoji = () => POPULAR_EMOJIS[Math.floor(Math.random() * POPULAR_EMOJIS.length)]

const shuffle = (items: string[]): string[] => {
    const result = [...items]

    for (let index = result.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1))
        ;[result[index], result[randomIndex]] = [result[randomIndex], result[index]]
    }

    return result
}

const createRound = () => {
    const correct = pickRandomEmoji()
    const wrong = shuffle(POPULAR_EMOJIS.filter((emoji) => emoji !== correct)).slice(0, OPTION_COUNT - 1)

    return {
        correct,
        options: shuffle([correct, ...wrong]),
    }
}

interface GameProps {
    best: number | null
    onChangeState: (state: EGameState) => void
    onBestChange: (best: number) => void
}

export const Game: React.FC<GameProps> = ({ best, onChangeState, onBestChange }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const canvasAreaRef = useRef<HTMLDivElement>(null)
    const emojiSourceDataRef = useRef<ImageData | null>(null)
    const emojiSourceKeyRef = useRef('')
    const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const roundLockedRef = useRef(false)
    const scoreRef = useRef(0)
    const completedRoundsRef = useRef(0)

    const [canvasSize, setCanvasSize] = useState(0)
    const [revealGridSize, setRevealGridSize] = useState(1)
    const [currentEmoji, setCurrentEmoji] = useState('')
    const [options, setOptions] = useState<string[]>([])
    const [correctOption, setCorrectOption] = useState<string | null>(null)
    const [score, setScore] = useState(0)
    const [completedRounds, setCompletedRounds] = useState(0)
    const [isNewRecord, setIsNewRecord] = useState(false)
    const [revealStepMs, setRevealStepMs] = useState(INITIAL_REVEAL_STEP_MS)
    const [fullEmojiViewMs, setFullEmojiViewMs] = useState(INITIAL_FULL_EMOJI_VIEW_MS)
    const [timeLeft, setTimeLeft] = useState(() =>
        getRoundDurationMs(INITIAL_REVEAL_STEP_MS, INITIAL_FULL_EMOJI_VIEW_MS)
    )
    const [isGameOver, setIsGameOver] = useState(false)
    const roundDurationMs = getRoundDurationMs(revealStepMs, fullEmojiViewMs)

    const startNewRound = useCallback(() => {
        if (transitionTimerRef.current) {
            clearTimeout(transitionTimerRef.current)
            transitionTimerRef.current = null
        }

        const nextRevealStepMs = getRevealStepMs(completedRoundsRef.current)
        const nextFullEmojiViewMs = getFullEmojiViewMs(completedRoundsRef.current)

        roundLockedRef.current = false
        setIsGameOver(false)
        setIsNewRecord(false)
        setRevealStepMs(nextRevealStepMs)
        setFullEmojiViewMs(nextFullEmojiViewMs)
        setTimeLeft(getRoundDurationMs(nextRevealStepMs, nextFullEmojiViewMs))
        setRevealGridSize(1)

        const round = createRound()
        setCurrentEmoji(round.correct)
        setOptions(round.options)
        setCorrectOption(null)
    }, [])

    const endGame = useCallback(() => {
        if (roundLockedRef.current) return

        roundLockedRef.current = true
        setIsGameOver(true)
        setIsNewRecord(scoreRef.current > (best ?? 0))

        request('games/emoji', {
            method: 'POST',
            data: {
                points: scoreRef.current,
            },
        })
            .then((response: IGameResponse) => {
                onBestChange(response.data.best)
            })
            .catch(() => undefined)
    }, [best, onBestChange])

    useEffect(() => {
        startNewRound()

        return () => {
            if (transitionTimerRef.current) {
                clearTimeout(transitionTimerRef.current)
            }
        }
    }, [startNewRound])

    const drawMosaic = useCallback(() => {
        const canvas = canvasRef.current
        if (!canvas || !currentEmoji) return

        const context = canvas.getContext('2d')
        if (!context) return

        const { width, height } = canvas.getBoundingClientRect()
        if (!width || !height) return

        const pixelRatio = window.devicePixelRatio || 1
        canvas.width = Math.round(width * pixelRatio)
        canvas.height = Math.round(height * pixelRatio)

        context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
        context.imageSmoothingEnabled = false
        context.clearRect(0, 0, width, height)

        if (emojiSourceKeyRef.current !== currentEmoji) {
            emojiSourceDataRef.current = createEmojiSourceData(currentEmoji)
            emojiSourceKeyRef.current = currentEmoji
        }

        const sourceData = emojiSourceDataRef.current
        if (!sourceData) return

        const gridSize = Math.min(revealGridSize, MAX_GRID_SIZE)
        if (gridSize <= 0) return

        for (let row = 0; row < gridSize; row += 1) {
            const sourceStartY = Math.floor((row / gridSize) * EMOJI_SOURCE_SIZE)
            const sourceEndY = Math.floor(((row + 1) / gridSize) * EMOJI_SOURCE_SIZE)
            const top = Math.round((row * height) / gridSize)
            const bottom = Math.round(((row + 1) * height) / gridSize)

            for (let column = 0; column < gridSize; column += 1) {
                const sourceStartX = Math.floor((column / gridSize) * EMOJI_SOURCE_SIZE)
                const sourceEndX = Math.floor(((column + 1) / gridSize) * EMOJI_SOURCE_SIZE)
                const left = Math.round((column * width) / gridSize)
                const right = Math.round(((column + 1) * width) / gridSize)
                const average = getBlockAverage(
                    sourceData.data,
                    EMOJI_SOURCE_SIZE,
                    sourceStartX,
                    sourceStartY,
                    sourceEndX,
                    sourceEndY
                )

                if (!average) continue

                context.fillStyle = `rgba(${average.r}, ${average.g}, ${average.b}, ${average.alpha.toFixed(3)})`
                context.fillRect(left, top, right - left, bottom - top)
            }
        }
    }, [currentEmoji, revealGridSize])

    useEffect(() => {
        drawMosaic()
    }, [canvasSize, drawMosaic])

    useEffect(() => {
        const area = canvasAreaRef.current
        if (!area) return

        const updateCanvasSize = () => {
            const { width, height } = area.getBoundingClientRect()
            setCanvasSize(Math.floor(Math.max(0, Math.min(width, height, MAX_CANVAS_SIZE))))
        }

        updateCanvasSize()

        const observer = new ResizeObserver(updateCanvasSize)
        observer.observe(area)

        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        if (isGameOver || !currentEmoji || correctOption !== null) return

        setRevealGridSize(1)
        if (MAX_GRID_SIZE <= 1) return

        const revealTimer = window.setInterval(() => {
            setRevealGridSize((previous) => {
                if (previous >= MAX_GRID_SIZE) {
                    window.clearInterval(revealTimer)
                    return previous
                }

                return previous + 1
            })
        }, revealStepMs)

        return () => window.clearInterval(revealTimer)
    }, [correctOption, currentEmoji, isGameOver, revealStepMs])

    useEffect(() => {
        if (isGameOver || !currentEmoji || correctOption !== null) return

        const startedAt = performance.now()
        setTimeLeft(roundDurationMs)

        const timer = window.setInterval(() => {
            const remaining = Math.max(0, roundDurationMs - (performance.now() - startedAt))
            setTimeLeft(remaining)

            if (remaining <= 0) {
                window.clearInterval(timer)
                endGame()
            }
        }, TIMER_TICK_MS)

        return () => window.clearInterval(timer)
    }, [correctOption, currentEmoji, endGame, isGameOver, roundDurationMs])

    const handleAnswer = (answer: string) => {
        if (roundLockedRef.current || isGameOver) return

        if (answer !== currentEmoji) {
            endGame()
            return
        }

        roundLockedRef.current = true
        scoreRef.current += getAnswerPoints(revealGridSize)
        completedRoundsRef.current += 1
        setScore(scoreRef.current)
        setCompletedRounds(completedRoundsRef.current)
        setCorrectOption(answer)
        transitionTimerRef.current = setTimeout(startNewRound, NEXT_ROUND_DELAY_MS)
    }

    const restartGame = () => {
        scoreRef.current = 0
        completedRoundsRef.current = 0
        setScore(0)
        setCompletedRounds(0)
        startNewRound()
    }

    const goToMenu = () => onChangeState(EGameState.INIT)

    const timerProgress = Math.max(0, Math.min(100, (timeLeft / roundDurationMs) * 100))
    const secondsLeft = Math.ceil(timeLeft / 1000)
    const isLowTime = timeLeft < roundDurationMs * LOW_TIME_RATIO

    return (
        <Box
            sx={{
                width: '100%',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
            }}
        >
            <Box
                sx={{
                    px: { xs: 2, md: 2, lg: 4 },
                    height: { xs: '56px', sm: '72px' },
                    flex: '0 0 auto',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.5 }}>
                    <Typography variant="h5" color="#263238" fontWeight={500}>
                        Emoji
                    </Typography>
                    <Typography color="#546E7A" fontWeight={500}>
                        Очки: {score}
                    </Typography>
                    <Typography color="#546E7A" fontWeight={500}>
                        Лучший: {best ?? '—'}
                    </Typography>
                </Box>

                <IconButton aria-label="Выйти в меню" onClick={goToMenu}>
                    <LogoutIcon />
                </IconButton>
            </Box>

            <Box
                sx={{
                    flex: '1 1 auto',
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: { xs: 1.5, sm: 2 },
                    px: { xs: 2, md: 2, lg: 4 },
                    pb: { xs: 4, sm: 2 },
                }}
            >
                <Box
                    sx={{
                        width: '100%',
                        maxWidth: 560,
                        mx: 'auto',
                        flex: '0 0 auto',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                    }}
                >
                    <TimerOutlinedIcon color={isLowTime ? 'error' : 'primary'} />
                    <LinearProgress
                        variant="determinate"
                        value={timerProgress}
                        aria-label="Оставшееся время"
                        sx={{
                            flex: 1,
                            height: 10,
                            borderRadius: 5,
                            backgroundColor: 'rgba(38, 50, 56, 0.12)',
                            '& .MuiLinearProgress-bar': {
                                borderRadius: 5,
                                backgroundColor: isLowTime ? 'error.main' : 'primary.main',
                                transition: 'transform 0.1s linear',
                            },
                        }}
                    />
                    <Typography
                        variant="body2"
                        sx={{
                            minWidth: 32,
                            textAlign: 'right',
                            fontWeight: 600,
                            color: isLowTime ? 'error.main' : '#546E7A',
                        }}
                    >
                        {secondsLeft}с
                    </Typography>
                </Box>

                <Box
                    ref={canvasAreaRef}
                    sx={{
                        flex: '1 1 0',
                        minHeight: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                    }}
                >
                    <Box
                        sx={{
                            flex: '0 0 auto',
                            width: canvasSize,
                            height: canvasSize,
                            position: 'relative',
                            overflow: 'hidden',
                            borderRadius: 3,
                            backgroundColor: 'rgba(255, 255, 255, 0.6)',
                            boxShadow: 'inset 0 0 0 1px rgba(38, 50, 56, 0.08)',
                        }}
                    >
                        <canvas
                            ref={canvasRef}
                            role="img"
                            aria-label="Загаданный эмодзи"
                            style={{ display: 'block', width: '100%', height: '100%', borderRadius: 'inherit' }}
                        />
                    </Box>
                </Box>

                <Box
                    sx={{
                        width: '100%',
                        maxWidth: 560,
                        mx: 'auto',
                        flex: '0 0 auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: { xs: 1, sm: 1.5 },
                    }}
                >
                    <Typography color="#263238" sx={{ textAlign: 'center', fontWeight: 500 }}>
                        Какой эмодзи изображён?
                    </Typography>

                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                            gap: { xs: 1, sm: 1.5 },
                        }}
                    >
                        {options.map((option) => {
                            const isCorrect = correctOption === option

                            return (
                                <Button
                                    key={option}
                                    disabled={correctOption !== null || isGameOver}
                                    onClick={() => handleAnswer(option)}
                                    variant={isCorrect ? 'contained' : 'outlined'}
                                    color={isCorrect ? 'success' : 'primary'}
                                    sx={{
                                        minHeight: { xs: 68, sm: 92 },
                                        borderRadius: 3,
                                        borderWidth: 2,
                                        ...(isCorrect && {
                                            backgroundColor: 'success.main',
                                            borderColor: 'success.main',
                                            color: 'success.contrastText',
                                            '&.Mui-disabled': {
                                                backgroundColor: 'success.main',
                                                color: 'success.contrastText',
                                                opacity: 1,
                                            },
                                        }),
                                    }}
                                >
                                    <Box
                                        component="span"
                                        sx={{
                                            fontSize: { xs: 36, sm: 44 },
                                            lineHeight: 1,
                                        }}
                                    >
                                        {option}
                                    </Box>
                                </Button>
                            )
                        })}
                    </Box>
                </Box>
            </Box>

            <Dialog open={isGameOver} fullWidth maxWidth="xs">
                <DialogContent>
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            textAlign: 'center',
                            mb: 2,
                        }}
                    >
                        {isNewRecord ? (
                            <CheckCircleOutlineIcon color="success" sx={{ fontSize: 80, mb: 2 }} />
                        ) : (
                            <HighlightOffIcon color="error" sx={{ fontSize: 80, mb: 2 }} />
                        )}

                        <Typography variant="h5" sx={{ fontWeight: 600 }}>
                            Набрано очков: {score}
                        </Typography>

                        <Typography variant="caption" color="text.secondary">
                            Пройдено этапов: {completedRounds}
                        </Typography>

                        {isNewRecord ? (
                            <Typography variant="h6" color="success.main" sx={{ mt: 1, fontWeight: 600 }}>
                                Вы лучший!
                            </Typography>
                        ) : (
                            <Typography color="text.secondary" sx={{ mt: 1 }}>
                                Лучший результат: {best ?? '—'}
                            </Typography>
                        )}
                    </Box>

                    <Typography sx={{ textAlign: 'center' }}>
                        {isNewRecord
                            ? 'Отличная игра! Вы установили новый рекорд.'
                            : 'Не получилось побить рекорд, но это не повод сдаваться. Следующая попытка может стать рекордной!'}
                    </Typography>
                </DialogContent>
                <DialogActions
                    sx={{
                        px: 3,
                        pb: 2,
                        gap: 1,
                        flexDirection: { xs: 'column', sm: 'row' },
                        '& > :not(style) ~ :not(style)': { marginLeft: 0 },
                    }}
                >
                    <Button fullWidth variant="outlined" color="primary" onClick={goToMenu}>
                        Меню
                    </Button>
                    <Button fullWidth variant="contained" color="success" onClick={restartGame}>
                        Новая игра
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    )
}
