import { useEffect } from 'react'

/** Prevents the surrounding page from scrolling while a fullscreen game is open. */
export function usePageScrollLock() {
    useEffect(() => {
        const body = document.body
        const html = document.documentElement
        const previousBodyOverflow = body.style.overflow
        const previousHtmlOverflow = html.style.overflow
        const previousBodyOverscrollBehavior = body.style.overscrollBehavior
        const previousHtmlOverscrollBehavior = html.style.overscrollBehavior

        body.style.overflow = 'hidden'
        html.style.overflow = 'hidden'
        body.style.overscrollBehavior = 'none'
        html.style.overscrollBehavior = 'none'

        return () => {
            body.style.overflow = previousBodyOverflow
            html.style.overflow = previousHtmlOverflow
            body.style.overscrollBehavior = previousBodyOverscrollBehavior
            html.style.overscrollBehavior = previousHtmlOverscrollBehavior
        }
    }, [])
}
