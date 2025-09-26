import { useEffect, useRef, useState } from "react";
import { useHologram } from "@/hooks/use-hologram";

interface TTSPlayerProps {
  text: string;
  messageId: string;
  onStart?: () => void;
  onEnd?: () => void;
  autoPlay?: boolean;
}

export default function TTSPlayer({ 
  text, 
  messageId, 
  onStart, 
  onEnd, 
  autoPlay = true 
}: TTSPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const { setStreamingState } = useHologram();

  // Генерация TTS аудио
  const generateTTS = async () => {
    if (!text || isLoading) return;

    setIsLoading(true);
    console.log("🎤 Запрос TTS для сообщения:", messageId);

    try {
      const response = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          text,
          messageId,
          languageCode: 'ru-RU',
          prompt: 'Говори профессионально и дружелюбно, как менеджер оптового отдела'
        })
      });

      if (!response.ok) {
        throw new Error(`TTS API error: ${response.status}`);
      }

      // Получаем аудио как blob
      const audioBlob = await response.blob();
      const url = URL.createObjectURL(audioBlob);
      setAudioUrl(url);
      
      console.log("✅ TTS аудио получено, размер:", audioBlob.size, "байт");

    } catch (error) {
      console.error("❌ Ошибка генерации TTS:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Воспроизведение аудио
  const playAudio = async () => {
    if (!audioRef.current || !audioUrl) return;

    try {
      setIsPlaying(true);
      setStreamingState(true); // Запускаем анимацию голограммы
      onStart?.();
      
      await audioRef.current.play();
      console.log("🔊 Начато воспроизведение TTS");
      
    } catch (error) {
      console.error("❌ Ошибка воспроизведения TTS:", error);
      setIsPlaying(false);
      setStreamingState(false);
      onEnd?.();
    }
  };

  // Обработка окончания воспроизведения
  const handleAudioEnd = () => {
    setIsPlaying(false);
    setStreamingState(false); // Останавливаем анимацию голограммы
    onEnd?.();
    console.log("✅ Воспроизведение TTS завершено");
  };

  // Обработка ошибки воспроизведения
  const handleAudioError = (error: any) => {
    console.error("❌ Ошибка аудио:", error);
    setIsPlaying(false);
    setStreamingState(false);
    onEnd?.();
  };

  // Автоматическая генерация и воспроизведение
  useEffect(() => {
    if (text && autoPlay) {
      generateTTS();
    }
  }, [text, messageId, autoPlay]);

  // Автоматическое воспроизведение после генерации
  useEffect(() => {
    if (audioUrl && autoPlay && !isLoading) {
      // Небольшая задержка для загрузки аудио
      setTimeout(() => {
        playAudio();
      }, 100);
    }
  }, [audioUrl, autoPlay, isLoading]);

  // Очистка URL при размонтировании
  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  return (
    <>
      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onEnded={handleAudioEnd}
          onError={handleAudioError}
          preload="auto"
          style={{ display: 'none' }}
          data-testid={`tts-audio-${messageId}`}
        />
      )}
      
      {/* Индикатор загрузки TTS (опционально) */}
      {isLoading && (
        <div 
          className="inline-flex items-center text-xs text-orange-400/70 ml-2"
          data-testid={`tts-loading-${messageId}`}
        >
          <div className="w-3 h-3 border border-orange-400/30 border-t-orange-400 rounded-full animate-spin mr-1"></div>
          Генерирую речь...
        </div>
      )}
      
      {/* Индикатор воспроизведения */}
      {isPlaying && (
        <div 
          className="inline-flex items-center text-xs text-orange-400 ml-2"
          data-testid={`tts-playing-${messageId}`}
        >
          <div className="flex space-x-1">
            <div className="w-1 h-3 bg-orange-400 animate-pulse"></div>
            <div className="w-1 h-3 bg-orange-400 animate-pulse animation-delay-75"></div>
            <div className="w-1 h-3 bg-orange-400 animate-pulse animation-delay-150"></div>
          </div>
          <span className="ml-1">Говорю...</span>
        </div>
      )}
    </>
  );
}