import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'

/** Error tiruan seperti yang dikirim axios saat server membalas `{ message }` dengan status gagal. */
export function errorApi(status: number, message: string): AxiosError {
  const response = {
    status,
    statusText: '',
    data: { message },
    headers: {},
    config: { headers: new AxiosHeaders() },
  } as AxiosResponse
  return new AxiosError(message, String(status), undefined, undefined, response)
}
