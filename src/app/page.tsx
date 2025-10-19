'use client';

import { useState, useRef, useEffect, useCallback, useTransition } from 'react';
import { Camera, Loader2, Music, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import TapVisualizer from '@/components/tap-visualizer';
import SongMatchesDisplay from '@/components/song-matches-display';
import { getSongSuggestions } from '@/app/actions';

const CANVAS_WIDTH = 10;
const CANVAS_HEIGHT = 10;
const TAP_BRIGHTNESS_THRESHOLD = 0.8; // relative to baseline
const TAP_COOLDOWN_MS = 250;
const INACTIVITY_TIMEOUT_MS = 6000;

export default function Home() {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tapIntervals, setTapIntervals] = useState<number[]>([]);
  const [visualTaps, setVisualTaps] = useState<number[]>([]);
  const [songMatches, setSongMatches] = useState<string[]>([]);
  const [reasoning, setReasoning] = useState<string | undefined>(undefined);
  const [isPending, startTransition] = useTransition();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameId = useRef<number>();
  const lastTapTime = useRef<number | null>(null);
  const tapCooldownTimeout = useRef<NodeJS.Timeout | null>(null);
  const isTapOnCooldown = useRef(false);
  const brightnessHistory = useRef<number[]>([]);
  const inactivityTimeout = useRef<NodeJS.Timeout | null>(null);

  const stopListening = useCallback(async (analyze = true) => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (inactivityTimeout.current) {
      clearTimeout(inactivityTimeout.current);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsListening(false);
    lastTapTime.current = null;
    brightnessHistory.current = [];

    if (analyze && tapIntervals.length > 0) {
      startTransition(async () => {
        try {
          const result = await getSongSuggestions(
            tapIntervals.map(Math.round).join(', ')
          );
          setSongMatches(result.songMatches);
          setReasoning(result.reasoning);
        } catch (e) {
          setError('Could not get song suggestions. Please try again.');
          console.error(e);
        }
      });
    }
  }, [tapIntervals]);

  const resetInactivityTimeout = useCallback(() => {
    if (inactivityTimeout.current) {
      clearTimeout(inactivityTimeout.current);
    }
    inactivityTimeout.current = setTimeout(() => {
      stopListening(true);
    }, INACTIVITY_TIMEOUT_MS);
  }, [stopListening]);

  const processFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < video.HAVE_METADATA) {
      animationFrameId.current = requestAnimationFrame(processFrame);
      return;
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    const imageData = ctx.getImageData(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    const data = imageData.data;
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) {
      sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
    }
    const avgBrightness = sum / (data.length / 4);

    if (brightnessHistory.current.length > 10) {
      brightnessHistory.current.shift();
    }
    brightnessHistory.current.push(avgBrightness);

    const baseline = brightnessHistory.current.reduce((a, b) => a + b, 0) / brightnessHistory.current.length;

    if (avgBrightness < baseline * TAP_BRIGHTNESS_THRESHOLD && !isTapOnCooldown.current) {
      isTapOnCooldown.current = true;
      const now = performance.now();
      
      setVisualTaps(prev => [...prev, Date.now()]);
      
      if (lastTapTime.current) {
        const interval = now - lastTapTime.current;
        setTapIntervals(prev => [...prev, interval]);
      }
      lastTapTime.current = now;
      resetInactivityTimeout();

      if (tapCooldownTimeout.current) clearTimeout(tapCooldownTimeout.current);
      tapCooldownTimeout.current = setTimeout(() => {
        isTapOnCooldown.current = false;
      }, TAP_COOLDOWN_MS);
    }

    animationFrameId.current = requestAnimationFrame(processFrame);
  }, [resetInactivityTimeout]);

  const startListening = useCallback(async () => {
    setError(null);
    setSongMatches([]);
    setReasoning(undefined);
    setTapIntervals([]);
    setVisualTaps([]);
    
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.onplaying = () => {
          setIsListening(true);
          animationFrameId.current = requestAnimationFrame(processFrame);
          resetInactivityTimeout();
        }
        await videoRef.current.play();
      }
    } catch (err) {
      console.error(err);
      setError('Camera access was denied. Please enable camera permissions in your browser settings.');
      setIsListening(false);
    }
  }, [processFrame, resetInactivityTimeout]);
  
  useEffect(() => {
    return () => {
      stopListening(false);
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      if (inactivityTimeout.current) clearTimeout(inactivityTimeout.current);
      if (tapCooldownTimeout.current) clearTimeout(tapCooldownTimeout.current);
    };
  }, [stopListening]);

  const handleToggleListening = () => {
    if (isListening) {
      stopListening(true);
    } else {
      startListening();
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-screen text-center p-4 sm:p-8">
      <div className="flex items-center gap-3 mb-2">
        <Music className="text-primary w-8 h-8" />
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
          TapTune
        </h1>
      </div>
      <p className="max-w-md mx-auto text-muted-foreground mb-6">
        {isListening
          ? "Tap rhythmically on your phone's back camera. We'll stop automatically after 6 seconds of inactivity."
          : "Tap a song's rhythm on your camera to identify it."}
      </p>

      <div className="w-full max-w-sm mx-auto h-24 flex items-center justify-center">
        {isListening ? (
          <TapVisualizer taps={visualTaps} />
        ) : isPending ? (
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
        ) : (
          songMatches.length > 0 ?
          <SongMatchesDisplay matches={songMatches} reasoning={reasoning} />
          :
          <div className="text-muted-foreground">Results will appear here</div>
        )}
      </div>

      <Button
        onClick={handleToggleListening}
        disabled={isPending}
        size="lg"
        className="rounded-full w-48 h-16 text-lg font-bold shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-shadow duration-300"
      >
        {isPending ? (
          <Loader2 className="animate-spin" />
        ) : isListening ? (
          'Stop & Analyze'
        ) : (
          <>
            <Camera className="mr-2" />
            Start Tapping
          </>
        )}
      </Button>

      {error && (
        <Alert variant="destructive" className="mt-8 max-w-sm">
          <X className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <video ref={videoRef} className="hidden" playsInline />
      <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="hidden" />
    </main>
  );
}
