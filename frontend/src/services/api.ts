import axios from 'axios'
import { SessionSummary, SessionDetail } from '../types'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({ baseURL: BASE_URL })

export async function fetchSessions(): Promise<SessionSummary[]> {
  const { data } = await api.get('/sessions')
  return data
}

export async function fetchSession(sessionId: string): Promise<SessionDetail> {
  const { data } = await api.get(`/sessions/${sessionId}`)
  return data
}

export async function deleteSession(sessionId: string): Promise<void> {
  await api.delete(`/sessions/${sessionId}`)
}

export async function uploadAudio(sessionId: string, audioBlob: Blob): Promise<void> {
  const formData = new FormData()
  formData.append('audio', audioBlob, `${sessionId}.webm`)
  await api.post(`/sessions/${sessionId}/audio`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export function getAudioUrl(sessionId: string): string {
  return `${BASE_URL}/sessions/${sessionId}/audio`
}
