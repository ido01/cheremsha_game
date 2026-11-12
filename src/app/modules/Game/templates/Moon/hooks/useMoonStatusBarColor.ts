import { useEffect } from 'react'

import { MOON_SKY_TOP_COLOR } from '../utils/scene'

const THEME_COLOR_SELECTOR = 'meta[name="theme-color"]'

/** Tints the iOS browser chrome and the page background to match the Moon sky. */
export function useMoonStatusBarColor() {
    useEffect(() => {
        const html = document.documentElement
        const body = document.body
        const themeColor = document.querySelector<HTMLMetaElement>(THEME_COLOR_SELECTOR)
        const previousThemeColor = themeColor?.getAttribute('content') ?? null
        const previousHtmlBackground = html.style.backgroundColor
        const previousBodyBackground = body.style.backgroundColor

        let createdThemeColor: HTMLMetaElement | null = null
        if (themeColor) {
            themeColor.setAttribute('content', MOON_SKY_TOP_COLOR)
        } else {
            createdThemeColor = document.createElement('meta')
            createdThemeColor.name = 'theme-color'
            createdThemeColor.content = MOON_SKY_TOP_COLOR
            document.head.appendChild(createdThemeColor)
        }
        html.style.backgroundColor = MOON_SKY_TOP_COLOR
        body.style.backgroundColor = MOON_SKY_TOP_COLOR

        return () => {
            if (createdThemeColor) {
                createdThemeColor.remove()
            } else if (themeColor) {
                if (previousThemeColor === null) {
                    themeColor.removeAttribute('content')
                } else {
                    themeColor.setAttribute('content', previousThemeColor)
                }
            }
            html.style.backgroundColor = previousHtmlBackground
            body.style.backgroundColor = previousBodyBackground
        }
    }, [])
}
