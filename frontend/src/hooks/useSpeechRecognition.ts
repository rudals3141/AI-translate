import { useRef, useCallback } from 'react'
import { LANGUAGES } from '../types'

interface ISpeechRecognitionResult {
  readonly isFinal: boolean
  readonly length: number
  [index: number]: { readonly transcript: string; readonly confidence: number }
}

interface ISpeechRecognitionResultList {
  readonly length: number
  item(index: number): ISpeechRecognitionResult
  [index: number]: ISpeechRecognitionResult
}

interface ISpeechRecognitionEvent {
  readonly resultIndex: number
  readonly results: ISpeechRecognitionResultList
}

interface ISpeechRecognitionErrorEvent {
  readonly error: string
}

interface ISpeechRecognition {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: ISpeechRecognitionEvent) => void) | null
  onerror: ((event: ISpeechRecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

interface ISpeechRecognitionCtor {
  new (): ISpeechRecognition
}

type SpeechWindow = typeof window & {
  SpeechRecognition?: ISpeechRecognitionCtor
  webkitSpeechRecognition?: ISpeechRecognitionCtor
}

interface UseSpeechRecognitionProps {
  language: string
  onInterimResult: (text: string) => void
  onFinalResult: (text: string) => void
  onError?: (error: string) => void
  onEnd?: () => void
}

export function useSpeechRecognition({
  language,
  onInterimResult,
  onFinalResult,
  onError,
  onEnd,
}: UseSpeechRecognitionProps) {
  const recognitionRef = useRef<ISpeechRecognition | null>(null)
  const shouldRestartRef = useRef(false)

  const win = window as SpeechWindow

  const isSupported =
    typeof window !== 'undefined' && !!(win.SpeechRecognition || win.webkitSpeechRecognition)

  const createRecognition = useCallback(() => {
    const SpeechRecognitionClass = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRecognitionClass) return null

    const recognition = new SpeechRecognitionClass()
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = LANGUAGES[language]?.bcp47 || ''

    recognition.onresult = (event: ISpeechRecognitionEvent) => {
      let interimTranscript = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) {
          const finalText = result[0].transcript.trim()
          if (finalText) onFinalResult(finalText)
        } else {
          interimTranscript += result[0].transcript
        }
      }
      if (interimTranscript) onInterimResult(interimTranscript)
    }

    recognition.onerror = (event: ISpeechRecognitionErrorEvent) => {
      if (event.error !== 'aborted' && event.error !== 'no-speech') {
        onError?.(`Recognition error: ${event.error}`)
      }
    }

    recognition.onend = () => {
      if (shouldRestartRef.current) {
        recognition.start()
      } else {
        onEnd?.()
      }
    }

    return recognition
  }, [language, onInterimResult, onFinalResult, onError, onEnd])

  const start = useCallback(() => {
    if (!isSupported) {
      onError?.('Speech recognition is not supported in this browser. Please use Chrome.')
      return
    }
    shouldRestartRef.current = true
    const recognition = createRecognition()
    if (recognition) {
      recognition.start()
      recognitionRef.current = recognition
    }
  }, [isSupported, createRecognition, onError])

  const stop = useCallback(() => {
    shouldRestartRef.current = false
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
  }, [])

  return { start, stop, isSupported }
}
