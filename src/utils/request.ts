import axios, { AxiosRequestConfig, AxiosResponse } from 'axios'
import { stringify } from 'qs'
import { toast } from 'react-toastify'

function parseJSON(response: AxiosResponse) {
    if (response.status === 204 || response.status === 205) {
        return null
    }

    return response.data
}

async function checkStatus(response: AxiosResponse, notifyOnError: boolean) {
    if (response.status >= 200 && response.status < 300) {
        return response
    }

    if (notifyOnError) {
        toast.error(response.data.message || response.data.error || 'Что-то пошло не так', {
            type: 'error',
        })
    }

    throw response
}

export interface RequestConfig extends AxiosRequestConfig {
    /** Не показывать общую нотификацию об ошибке для этого запроса. */
    skipErrorNotification?: boolean
}

export async function request(url: string, config?: RequestConfig) {
    const { skipErrorNotification = false, ...axiosConfig } = config ?? {}
    const host = process.env.REACT_APP_API_HOST
    return axios(`${host}${url}`, {
        ...axiosConfig,
        headers: {
            ...axiosConfig.headers,
            Authorization: `Bearer ${localStorage.getItem('corp_token')}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...axiosConfig.headers,
        },
        paramsSerializer: (params) => {
            return stringify(params, { arrayFormat: 'brackets' })
        },
    })
        .then(async (data) => {
            const response: any = await checkStatus(data, !skipErrorNotification)

            return parseJSON(response)
        })
        .catch(async (data) => {
            const response: any = await checkStatus(data.response, !skipErrorNotification)

            return parseJSON(response)
        })
}
