import { Mic, MicOff, ChevronDown } from 'lucide-react'
import { LANGUAGES } from '../../types'
import { useTranslationStore } from '../../store/useStore'

interface RecordingControlProps {
  onStart: () => void
  onStop: () => void
  disabled?: boolean
  error?: string | null
}

function LanguageSelect({
  value,
  onChange,
  excludeAuto,
  label,
}: {
  value: string
  onChange: (v: string) => void
  excludeAuto?: boolean
  label: string
}) {
  const options = Object.entries(LANGUAGES).filter(([k]) => !(excludeAuto && k === 'auto'))

  return (
    <div className="relative">
      <label className="block text-xs text-zinc-500 mb-1">{label}</label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="appearance-none bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 pr-8 text-sm text-white focus:outline-none focus:border-indigo-500 cursor-pointer w-full"
        >
          {options.map(([key, lang]) => (
            <option key={key} value={key}>
              {lang.flag} {lang.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
        />
      </div>
    </div>
  )
}

export default function RecordingControl({
  onStart,
  onStop,
  disabled,
  error,
}: RecordingControlProps) {
  const {
    isRecording,
    sourceLanguage,
    targetLanguage,
    sessionTitle,
    setSourceLanguage,
    setTargetLanguage,
    setSessionTitle,
  } = useTranslationStore()

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
      <div>
        <label className="block text-xs text-zinc-500 mb-1">세션 제목 (선택)</label>
        <input
          type="text"
          value={sessionTitle}
          onChange={(e) => setSessionTitle(e.target.value)}
          placeholder="예: 팀 회의, 인터뷰..."
          disabled={isRecording}
          className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <LanguageSelect
          label="원본 언어"
          value={sourceLanguage}
          onChange={setSourceLanguage}
        />
        <LanguageSelect
          label="번역 언어"
          value={targetLanguage}
          onChange={setTargetLanguage}
          excludeAuto
        />
      </div>

      {error && (
        <div className="bg-red-950/50 border border-red-800 rounded-lg px-3 py-2 text-sm text-red-400">
          {error}
        </div>
      )}

      <button
        onClick={isRecording ? onStop : onStart}
        disabled={disabled}
        className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-medium text-sm transition-all ${
          isRecording
            ? 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-500/20'
            : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed'
        }`}
      >
        {isRecording ? (
          <>
            <MicOff size={16} />
            녹음 중지
          </>
        ) : (
          <>
            <Mic size={16} />
            녹음 시작
          </>
        )}
      </button>
    </div>
  )
}
