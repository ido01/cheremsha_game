export type TPointStatus = 'empty' | 'error' | 'success' | 'warning'

export interface ITry {
    id: string
    kid: string
    value: string
    result: string
    status: 'success' | 'error'
}

export interface IKey {
    id: string
    gid: string
    max: number
    status: 'success' | 'error' | 'init' | 'close'
    try: number
    game: number
    length: number
    trys: ITry[]
}

export interface KeyResponse {
    data: IKey
}
