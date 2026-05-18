interface AudioVisualizerProps {
  isRecording: boolean
  isSpeaking: boolean
}

export default function AudioVisualizer({ isRecording, isSpeaking }: AudioVisualizerProps) {
  if (!isRecording) {
    return (
      <div className="flex items-center justify-center h-16">
        <div className="w-12 h-12 rounded-full border-2 border-zinc-700 flex items-center justify-center">
          <div className="w-4 h-4 rounded-full bg-zinc-600" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center h-16 gap-1">
      {isSpeaking ? (
        <>
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="wave-bar w-1 rounded-full bg-gradient-to-t from-indigo-500 to-purple-400"
              style={{ height: '100%', animationDelay: `${i * 0.08}s` }}
            />
          ))}
        </>
      ) : (
        <div className="relative flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-red-500/20 animate-ping-slow absolute" />
          <div className="w-6 h-6 rounded-full bg-red-500/40 animate-pulse absolute" />
          <div className="w-3 h-3 rounded-full bg-red-400" />
        </div>
      )}
    </div>
  )
}
