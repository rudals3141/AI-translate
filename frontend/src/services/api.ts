import axios from 'axios'
import { Room } from '../types'

export const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
export const WS_URL = BASE_URL.replace(/^http/, 'ws')

const api = axios.create({ baseURL: BASE_URL })

export async function createRoom(title: string, source_lang: string): Promise<{
  id: string
  title: string
  source_lang: string
  host_token: string
}> {
  const { data } = await api.post('/api/rooms', { title, source_lang })
  return data
}

export async function fetchRoom(roomId: string): Promise<Room> {
  const { data } = await api.get(`/api/rooms/${roomId}`)
  return data
}
