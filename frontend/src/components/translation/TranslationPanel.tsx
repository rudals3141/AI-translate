import { useEffect, useRef } from 'react'
import { LANGUAGES, TranscriptItem } from '../../types'
import { useTranslationStore } from '../../store/useStore'

interface TranscriptRowProps {
  original: string
  translated: string
  isStreaming?: boolean
}

function TranscriptRow({ original, translated, isStreaming }: TranscriptRowProps) {
  return (
    <div
      className={`grid grid-cols-2 gap-4 py-3 border-b border-zinc-800/50 last:border-0 ${
        isStreaming ? 'opacity-80' : ''
      }`}
    >
      <p className="text-sm text-zinc-300 leading-relaxed">{original}</p>
      <p className={`text-sm leading-relaxed ${isStreaming ? 'text-indigo-300' : 'text-white'}`}>
        {translated}
        {isStreaming && (
          <span className="inline-block w-0.5 h-3.5 bg-indigo-400 ml-0.5 animate-pulse" />
        )}
      </p>
    </div>
  )
}

export default function TranslationPanel() {
  const {
    transcripts,
    streamingTranslation,
    currentSpeaking,
    sourceLanguage,
    targetLanguage,
    isRecording,
  } = useTranslationStore()

  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [transcripts, streamingTranslation, currentSpeaking])

  const isEmpty = transcripts.length === 0 && !streamingTranslation && !currentSpeaking

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col flex-1 min-h-0 overflow-hidden">
      <div className="grid grid-cols-2 gap-4 px-4 py-2.5 border-b border-zinc-800 bg-zinc-900/50">
        <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
          <span>{LANGUAGES[sourceLanguage]?.flag}</span>
          <span>{LANGUAGES[sourceLanguage]?.label ?? sourceLanguage}</span>
          <span className="text-zinc-600">(원본)</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-400">
          <span>{LANGUAGES[targetLanguage]?.flag}</span>
          <span>{LANGUAGES[targetLanguage]?.label ?? targetLanguage}</span>
          <span className="text-zinc-600">(번역)</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4">
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center gap-2 text-zinc-600 py-12">
            <div className="w-12 h-12 rounded-full border-2 border-zinc-800 flex items-center justify-center text-xl">
              🎙️
            </div>
            <p className="text-sm">
              {isRecording ? '말씀해 주세요...' : '녹음을 시작하면 여기에 번역이 표시됩니다'}
            </p>
          </div>
        ) : (
          <div className="py-2">
            {transcripts.map((t: TranscriptItem) => (
              <TranscriptRow
                key={t.id}
                original={t.original}
                translated={t.translated}
              />
            ))}
            {streamingTranslation && (
              <TranscriptRow
                original={streamingTranslation.original}
                translated={streamingTranslation.translated}
                isStreaming
              />
            )}
            {currentSpeaking && !streamingTranslation && (
              <div className="py-3">
                <p className="text-sm text-zinc-500 italic">
                  <span className="text-zinc-600 text-xs mr-1.5">인식 중...</span>
                  {currentSpeaking}
                </p>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>
    </div>
  )
}
