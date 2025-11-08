import { IAuthState } from 'app/modules/Auth/slice/types'
import { IProfileState } from 'app/modules/Profile/slice/types'
import { ISettingsState } from 'app/modules/Settings/slice/types'

export interface RootState {
    auth: IAuthState
    profile: IProfileState
    settings: ISettingsState
}
