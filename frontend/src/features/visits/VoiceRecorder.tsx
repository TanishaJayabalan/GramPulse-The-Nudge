import { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Mic, Pause, Play, Square, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface VoiceRecorderProps {
  onRecordingComplete: (blob: Blob, duration: number) => void
  onTranscript?: (transcript: string) => void
  disabled?: boolean
}

type RecordingState = 'idle' | 'recording' | 'paused' | 'processing'

export function VoiceRecorder({ onRecordingComplete, disabled }: VoiceRecorderProps) {
  const [state, setState] = useState<RecordingState>('idle')
  const [duration, setDuration] = useState(0)
  const [waveform, setWaveform] = useState<number[]>(Array(40).fill(0.1))
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<number>()
  const analyserRef = useRef<AnalyserNode | null>(null)
  const animFrameRef = useRef<number>()

  const updateWaveform = useCallback(() => {
    if (!analyserRef.current) return
    const data = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteFrequencyData(data)
    const bars = Array.from({ length: 40 }, (_, i) => {
      const idx = Math.floor((i / 40) * data.length)
      return Math.max(0.08, data[idx] / 255)
    })
    setWaveform(bars)
    animFrameRef.current = requestAnimationFrame(updateWaveform)
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    }
  }, [])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const audioContext = new AudioContext()
      const source = audioContext.createMediaStreamSource(stream)
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      analyserRef.current = analyser

      const recorder = new MediaRecorder(stream)
      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
      }
      mediaRecorderRef.current = recorder
      recorder.start(250)
      setState('recording')
      setDuration(0)
      updateWaveform()
      timerRef.current = window.setInterval(() => setDuration((d) => d + 1), 1000)
    } catch {
      alert('Microphone access denied. Please enable microphone permissions.')
    }
  }

  const pauseRecording = () => {
    mediaRecorderRef.current?.pause()
    setState('paused')
    if (timerRef.current) clearInterval(timerRef.current)
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
  }

  const resumeRecording = () => {
    mediaRecorderRef.current?.resume()
    setState('recording')
    updateWaveform()
    timerRef.current = window.setInterval(() => setDuration((d) => d + 1), 1000)
  }

  const stopRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    setState('processing')
    const recorder = mediaRecorderRef.current
    if (!recorder) return

    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
      onRecordingComplete(blob, duration)
      setState('idle')
      setWaveform(Array(40).fill(0.1))
    }
    recorder.stop()
  }

  const formatTime = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-center gap-[2px] h-16 px-4 bg-muted/50 rounded-lg">
        {waveform.map((h, i) => (
          <div
            key={i}
            className={cn(
              'w-1.5 rounded-full transition-all duration-75',
              state === 'recording' ? 'bg-primary' : 'bg-muted-foreground/30'
            )}
            style={{ height: `${h * 100}%` }}
          />
        ))}
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm font-mono text-muted-foreground">
          {state !== 'idle' ? formatTime(duration) : '00:00'}
        </span>
        <div className="flex gap-2">
          {state === 'idle' && (
            <Button onClick={startRecording} disabled={disabled} className="gap-2">
              <Mic className="h-4 w-4" />
              Start Recording
            </Button>
          )}
          {state === 'recording' && (
            <>
              <Button variant="outline" onClick={pauseRecording} className="gap-2">
                <Pause className="h-4 w-4" />
                Pause
              </Button>
              <Button variant="destructive" onClick={stopRecording} className="gap-2">
                <Square className="h-4 w-4" />
                Stop
              </Button>
            </>
          )}
          {state === 'paused' && (
            <>
              <Button onClick={resumeRecording} className="gap-2">
                <Play className="h-4 w-4" />
                Resume
              </Button>
              <Button variant="destructive" onClick={stopRecording} className="gap-2">
                <Square className="h-4 w-4" />
                Stop
              </Button>
            </>
          )}
          {state === 'processing' && (
            <Button disabled className="gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing...
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
