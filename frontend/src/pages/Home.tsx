import { useCallback, useState } from 'react'
import { useTranslationStore } from '../store/useStore'
import { useWebSocket } from '../hooks/useWebSocket'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'
import { useAudioRecorder } from '../hooks/useAudioRecorder'
import { uploadAudio } from '../services/api'
import RecordingControl from '../components/recording/RecordingControl'
import AudioVisualizer from '../components/recording/AudioVisualizer'
import TranslationPanel from '../components/translation/TranslationPanel'
import { TranscriptItem } from '../types'
import { Loader2, Sparkles } from 'lucide-react'

export default function Home() {
  const {
    isRecording,
    currentSessionId,
    currentSpeaking,
    summary,
    isSummaryGenerating,
    sourceLanguage,
    targetLanguage,
    sessionTitle,
    setCurrentSessionId,
    setIsRecording,
    setIsConnected,
    addTranscript,
    setStreamingTranslation,
    appendStreamingChunk,
    setCurrentSpeaking,
    setSummary,
    setIsSummaryGenerating,
    resetSession,
  } = useTranslationStore()

  const [error, setError] = useState<string | null>(null)
  const sessionIdRef = { current: currentSessionId }

  const handleMessage = useCallback(
    (data: Record<string, unknown>) => {
      const type = data.type as string
      const payload = data.data as Record<string, unknown>

      switch (type) {
        case 'session_started':
          setCurrentSessionId(payload.session_id as string)
          sessionIdRef.current = payload.session_id as string
          break
        case 'translation_start':
          setStreamingTranslation({ original: payload.original as string, translated: '' })
          setCurrentSpeaking('')
          break
        case 'translation_chunk':
          appendStreamingChunk(payload.chunk as string)
          break
        case 'translation_complete':
          addTranscript(payload as unknown as TranscriptItem)
          setStreamingTranslation(null)
          break
        case 'summary_generating':
          setIsSummaryGenerating(true)
          break
        case 'summary':
          setSummary(payload.summary as string | null)
          setIsSummaryGenerating(false)
          break
        case 'error':
          setError(payload.message as string)
          break
      }
    },
    [
      setCurrentSessionId,
      setStreamingTranslation,
      appendStreamingChunk,
      addTranscript,
      setCurrentSpeaking,
      setSummary,
      setIsSummaryGenerating,
    ]
  )

  const { connect, disconnect, sendMessage } = useWebSocket({
    onMessage: handleMessage,
    onConnect: () => setIsConnected(true),
    onDisconnect: () => setIsConnected(false),
  })

  const { start: startAudio, stop: stopAudio } = useAudioRecorder()

  const handleFinalResult = useCallback(
    (text: string) => {
      if (sessionIdRef.current) {
        sendMessage('transcript', {
          session_id: sessionIdRef.current,
          text,
        })
      }
    },
    [sendMessage]
  )

  const { start: startSpeech, stop: stopSpeech, isSupported } = useSpeechRecognition({
    language: sourceLanguage,
    onInterimResult: setCurrentSpeaking,
    onFinalResult: handleFinalResult,
    onError: (err) => setError(err),
  })

  const handleStart = async () => {
    if (!isSupported) {
      setError('음성 인식이 지원되지 않습니다. Chrome 브라우저를 사용해주세요.')
      return
    }

    setError(null)
    resetSession()
    connect()

    await new Promise((r) => setTimeout(r, 600))

    sendMessage('start_session', {
      title: sessionTitle || `번역 ${new Date().toLocaleDateString('ko-KR')}`,
      source_lang: sourceLanguage,
      target_lang: targetLanguage,
    })

    startSpeech()

    try {
      await startAudio()
    } catch {
      console.warn('Audio recording failed - continuing without recording')
    }

    setIsRecording(true)
  }

  const handleStop = async () => {
    setIsRecording(false)
    stopSpeech()

    let audioBlob: Blob | null = null
    try {
      audioBlob = await stopAudio()
    } catch {
      console.warn('Failed to stop audio recording')
    }

    if (audioBlob && currentSessionId) {
      try {
        await uploadAudio(currentSessionId, audioBlob)
      } catch {
        console.warn('Failed to upload audio')
      }
    }

    if (currentSessionId) {
      sendMessage('end_session', { session_id: currentSessionId })
    }

    setTimeout(() => disconnect(), 5000)
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col gap-4 h-[calc(100vh-3.5rem)]">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-shrink-0">
        <div className="lg:col-span-2">
          <RecordingControl onStart={handleStart} onStop={handleStop} error={error} />
        </div>
        <div className="flex flex-col items-center justify-center bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
          <AudioVisualizer isRecording={isRecording} isSpeaking={!!currentSpeaking} />
          <p className="text-xs text-zinc-500 mt-2 text-center">
            {isRecording
              ? currentSpeaking
                ? '음성 인식 중...'
                : '대기 중...'
              : '마이크 대기'}
          </p>
        </div>
      </div>

      <TranslationPanel />

      {(isSummaryGenerating || summary) && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex-shrink-0">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles size={14} className="text-purple-400" />
            <h3 className="text-sm font-medium text-purple-300">AI 요약</h3>
          </div>
          {isSummaryGenerating ? (
            <div className="flex items-center gap-2 text-zinc-500 text-sm">
              <Loader2 size={14} className="animate-spin" />
              요약 생성 중...
            </div>
          ) : (
            <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{summary}</p>
          )}
        </div>
      )}
    </div>
  )
}
