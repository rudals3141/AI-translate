import { create } from 'zustand'
import { TranscriptItem, StreamingItem } from '../types'

// ── Host store ────────────────────────────────────────────────
interface HostStore {
  roomId: string | null
  roomTitle: string
  sourceLang: string
  hostToken: string | null
  transcripts: { id: number; text: string; sequence: number }[]
  guestCount: number
  isConnected: boolean
  isRecording: boolean
  interimText: string

  setRoom: (roomId: string, title: string, sourceLang: string, token: string) => void
  addTranscript: (t: { id: number; text: string; sequence: number }) => void
  setGuestCount: (n: number) => void
  setIsConnected: (v: boolean) => void
  setIsRecording: (v: boolean) => void
  setInterimText: (t: string) => void
  reset: () => void
}

export const useHostStore = create<HostStore>((set) => ({
  roomId: null,
  roomTitle: '',
  sourceLang: 'ko',
  hostToken: null,
  transcripts: [],
  guestCount: 0,
  isConnected: false,
  isRecording: false,
  interimText: '',

  setRoom: (roomId, roomTitle, sourceLang, hostToken) =>
    set({ roomId, roomTitle, sourceLang, hostToken }),
  addTranscript: (t) => set((s) => ({ transcripts: [...s.transcripts, t] })),
  setGuestCount: (n) => set({ guestCount: n }),
  setIsConnected: (v) => set({ isConnected: v }),
  setIsRecording: (v) => set({ isRecording: v }),
  setInterimText: (t) => set({ interimText: t }),
  reset: () =>
    set({
      roomId: null,
      roomTitle: '',
      sourceLang: 'ko',
      hostToken: null,
      transcripts: [],
      guestCount: 0,
      isConnected: false,
      isRecording: false,
      interimText: '',
    }),
}))

// ── Guest store ────────────────────────────────────────────────
interface GuestStore {
  roomId: string | null
  roomTitle: string
  sourceLang: string
  targetLang: string
  translations: TranscriptItem[]
  streaming: StreamingItem | null
  historyLoaded: boolean
  isConnected: boolean
  hostConnected: boolean

  setRoom: (roomId: string, title: string, sourceLang: string) => void
  setTargetLang: (lang: string) => void
  addHistoryItem: (item: TranscriptItem) => void
  setHistoryLoaded: (v: boolean) => void
  startStreaming: (transcript_id: number, original: string) => void
  appendChunk: (transcript_id: number, chunk: string) => void
  completeStreaming: (transcript_id: number, translated: string) => void
  setIsConnected: (v: boolean) => void
  setHostConnected: (v: boolean) => void
  reset: () => void
}

export const useGuestStore = create<GuestStore>((set) => ({
  roomId: null,
  roomTitle: '',
  sourceLang: '',
  targetLang: 'en',
  translations: [],
  streaming: null,
  historyLoaded: false,
  isConnected: false,
  hostConnected: false,

  setRoom: (roomId, roomTitle, sourceLang) => set({ roomId, roomTitle, sourceLang }),
  setTargetLang: (lang) => set({ targetLang: lang }),
  addHistoryItem: (item) => set((s) => ({ translations: [...s.translations, item] })),
  setHistoryLoaded: (v) => set({ historyLoaded: v }),
  startStreaming: (transcript_id, original) =>
    set({ streaming: { transcript_id, original, translated: '' } }),
  appendChunk: (transcript_id, chunk) =>
    set((s) =>
      s.streaming?.transcript_id === transcript_id
        ? { streaming: { ...s.streaming, translated: s.streaming.translated + chunk } }
        : {}
    ),
  completeStreaming: (transcript_id, translated) =>
    set((s) => {
      const item = s.streaming
      if (!item || item.transcript_id !== transcript_id) return { streaming: null }
      return {
        streaming: null,
        translations: [
          ...s.translations,
          { id: transcript_id, original: item.original, translated, sequence: s.translations.length },
        ],
      }
    }),
  setIsConnected: (v) => set({ isConnected: v }),
  setHostConnected: (v) => set({ hostConnected: v }),
  reset: () =>
    set({
      roomId: null,
      roomTitle: '',
      sourceLang: '',
      translations: [],
      streaming: null,
      historyLoaded: false,
      isConnected: false,
      hostConnected: false,
    }),
}))
