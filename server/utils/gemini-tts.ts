import { GoogleGenAI, Modality } from "@google/genai";

// DON'T DELETE THIS COMMENT - using Gemini integration
// Инициализация Gemini TTS с правильной библиотекой
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface TTSOptions {
  text: string;
  languageCode?: string;
  prompt?: string;
  voice?: string;
}

/**
 * Генерирует аудио из текста с помощью Gemini TTS API
 */
export async function generateSpeech(options: TTSOptions): Promise<Buffer> {
  const { text, languageCode = "ru-RU", prompt, voice = "Kore" } = options;

  try {
    console.log("🎤 Генерация TTS для текста:", text.substring(0, 50) + "...");

    // Настройка промпта для русского профессионального голоса
    const ttsPrompt = prompt || "Говори профессионально и дружелюбно, как менеджер оптового отдела. Используй деловой тон.";
    
    // Объединяем промпт и текст для TTS
    const fullPrompt = `${ttsPrompt}\n\nСкажи на русском языке: ${text}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ 
        parts: [{ text: fullPrompt }] 
      }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: voice // Можно использовать: Kore, Puck, Charon, Callirhoe, Orus
            }
          }
        }
      }
    });

    // Извлекаем аудио данные из ответа
    const candidate = response.candidates?.[0];
    const audioPart = candidate?.content?.parts?.[0];
    
    if (audioPart?.inlineData?.data) {
      const audioBuffer = Buffer.from(audioPart.inlineData.data, 'base64');
      console.log("✅ TTS аудио сгенерировано успешно, размер:", audioBuffer.length, "байт");
      return audioBuffer;
    } else {
      throw new Error("Нет аудио данных в ответе от Gemini TTS");
    }

  } catch (error) {
    console.error("❌ Ошибка генерации TTS:", error);
    
    // Fallback: пробуем с более простым промптом
    try {
      console.log("🔄 Пробуем упрощенный TTS...");
      
      const fallbackResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ 
          parts: [{ text: `Скажи дружелюбно по-русски: ${text}` }] 
        }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: "Puck" // Женский голос как fallback
              }
            }
          }
        }
      });

      const fallbackCandidate = fallbackResponse.candidates?.[0];
      const fallbackAudioPart = fallbackCandidate?.content?.parts?.[0];
      
      if (fallbackAudioPart?.inlineData?.data) {
        const audioBuffer = Buffer.from(fallbackAudioPart.inlineData.data, 'base64');
        console.log("✅ Fallback TTS успешно, размер:", audioBuffer.length, "байт");
        return audioBuffer;
      }
    } catch (fallbackError) {
      console.error("❌ Fallback TTS тоже не сработал:", fallbackError);
    }
    
    throw new Error(`Не удалось сгенерировать речь: ${error}`);
  }
}

/**
 * Проверяет, поддерживает ли Gemini TTS
 */
export function isTTSAvailable(): boolean {
  return !!process.env.GEMINI_API_KEY;
}

// Алиас для функции generateSpeech для совместимости
export const generateTTS = (text: string, languageCode: string = "ru-RU"): Promise<Buffer> => {
  return generateSpeech({ text, languageCode });
};