import { Link, useLocation } from 'react-router-dom'
import { Mic, History, Zap } from 'lucide-react'
import { useTranslationStore } from '../../store/useStore'

export default function Header() {
  const location = useLocation()
  const isConnected = useTranslationStore((s) => s.isConnected)
  const isRecording = useTranslationStore((s) => s.isRecording)

  return (
    <header className="border-b border-zinc-800 bg-zinc-900/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <Zap size={14} className="text-white" />
          </div>
          <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            AI Translate
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          <Link
            to="/"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors ${
              location.pathname === '/'
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
            }`}
          >
            <Mic size={14} />
            녹음
          </Link>
          <Link
            to="/history"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors ${
              location.pathname.startsWith('/history')
                ? 'bg-zinc-800 text-white'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/50'
            }`}
          >
            <History size={14} />
            기록
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {isRecording && (
            <div className="flex items-center gap-1.5 text-xs text-red-400">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
              REC
            </div>
          )}
          <div
            className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-full border ${
              isConnected
                ? 'border-emerald-800 text-emerald-400 bg-emerald-950/50'
                : 'border-zinc-700 text-zinc-500 bg-zinc-900'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-400' : 'bg-zinc-500'}`}
            />
            {isConnected ? 'Connected' : 'Disconnected'}
          </div>
        </div>
      </div>
    </header>
  )
}
