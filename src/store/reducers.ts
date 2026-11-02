import { combineReducers, Reducer } from '@reduxjs/toolkit'
import { authReducer } from 'app/modules/Auth/slice'
import { profileReducer } from 'app/modules/Profile/slice'
import { rolesReducer } from 'app/modules/Role'
import { settingsReducer } from 'app/modules/Settings/slice'
import { InjectedReducersType } from 'utils/types/injector-typings'

export function createReducer(injectedReducers: InjectedReducersType = {}): Reducer {
    return combineReducers({
        ...injectedReducers,
        auth: authReducer,
        profile: profileReducer,
        settings: settingsReducer,
        roles: rolesReducer,
    })
}
