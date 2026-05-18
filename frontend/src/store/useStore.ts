import { create } from 'zustand'
import { TranscriptItem } from '../types'

interface StreamingTranslation {
  original: string
  translated: string
}

interface TranslationStore {
  currentSessionId: string | null
  isRecording: boolean
  isConnected: boolean
  transcripts: TranscriptItem[]
  streamingTranslation: StreamingTranslation | null
  currentSpeaking: string
  summary: string | null
  isSummaryGenerating: boolean
  sourceLanguage: string
  targetLanguage: string
  sessionTitle: string

  setCurrentSessionId: (id: string | null) => void
  setIsRecording: (v: boolean) => void
  setIsConnected: (v: boolean) => void
  addTranscript: (t: TranscriptItem) => void
  setStreamingTranslation: (v: StreamingTranslation | null) => void
  appendStreamingChunk: (chunk: string) => void
  setCurrentSpeaking: (text: string) => void
  setSummary: (s: string | null) => void
  setIsSummaryGenerating: (v: boolean) => void
  setSourceLanguage: (lang: string) => void
  setTargetLanguage: (lang: string) => void
  setSessionTitle: (title: string) => void
  resetSession: () => void
}

export const useTranslationStore = create<TranslationStore>((set) => ({
  currentSessionId: null,
  isRecording: false,
  isConnected: false,
  transcripts: [],
  streamingTranslation: null,
  currentSpeaking: '',
  summary: null,
  isSummaryGenerating: false,
  sourceLanguage: 'ko',
  targetLanguage: 'en',
  sessionTitle: '',

  setCurrentSessionId: (id) => set({ currentSessionId: id }),
  setIsRecording: (v) => set({ isRecording: v }),
  setIsConnected: (v) => set({ isConnected: v }),
  addTranscript: (t) => set((state) => ({ transcripts: [...state.transcripts, t] })),
  setStreamingTranslation: (v) => set({ streamingTranslation: v }),
  appendStreamingChunk: (chunk) =>
    set((state) => ({
      streamingTranslation: state.streamingTranslation
        ? {
            ...state.streamingTranslation,
            translated: state.streamingTranslation.translated + chunk,
          }
        : null,
    })),
  setCurrentSpeaking: (text) => set({ currentSpeaking: text }),
  setSummary: (s) => set({ summary: s }),
  setIsSummaryGenerating: (v) => set({ isSummaryGenerating: v }),
  setSourceLanguage: (lang) => set({ sourceLanguage: lang }),
  setTargetLanguage: (lang) => set({ targetLanguage: lang }),
  setSessionTitle: (title) => set({ sessionTitle: title }),
  resetSession: () =>
    set({
      currentSessionId: null,
      isRecording: false,
      transcripts: [],
      streamingTranslation: null,
      currentSpeaking: '',
      summary: null,
      isSummaryGenerating: false,
    }),
}))
