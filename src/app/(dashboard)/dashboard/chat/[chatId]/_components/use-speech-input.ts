"use client";

import * as React from "react";

/** The browser's speech recognition API is not in TypeScript's DOM types yet. */
interface SpeechRecognitionResultLike {
  readonly 0: { readonly transcript: string };
}

interface SpeechRecognitionEventLike {
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  readonly error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onspeechstart: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const speechWindow = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return (
    speechWindow.SpeechRecognition ??
    speechWindow.webkitSpeechRecognition ??
    null
  );
}

const subscribeNothing = () => () => {};
const getSupportedOnClient = () => getRecognitionConstructor() !== null;
const getSupportedOnServer = () => false;

const SPEECH_LANGUAGE = "en-IN";

function errorMessage(code: string): string | null {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access is blocked. Allow it in your browser settings and try again.";
    case "audio-capture":
      return "No microphone was found.";
    case "network":
      return "Voice input needs an internet connection.";
    default:
      // "no-speech" and "aborted" are normal and need no message.
      return null;
  }
}

interface UseSpeechInputOptions {
  /** Called with the full text (existing text + what was spoken so far). */
  onText: (text: string) => void;
  onError: (message: string) => void;
}

/**
 * Voice input using the browser's built-in speech recognition (no library, no
 * API key). `isSupported` is false where the browser has no such API.
 */
export function useSpeechInput({ onText, onError }: UseSpeechInputOptions) {
  const isSupported = React.useSyncExternalStore(
    subscribeNothing,
    getSupportedOnClient,
    getSupportedOnServer,
  );
  const [isListening, setIsListening] = React.useState<boolean>(false);
  const recognitionRef = React.useRef<SpeechRecognitionLike | null>(null);
  /** When speech was last heard (performance.now), used to animate the waveform. */
  const activityRef = React.useRef<number>(0);

  const stop = React.useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const start = React.useCallback(
    (existingText: string) => {
      const Recognition = getRecognitionConstructor();
      if (!Recognition || recognitionRef.current) return;

      const recognition = new Recognition();
      recognition.lang = SPEECH_LANGUAGE;
      recognition.continuous = true;
      recognition.interimResults = true;

      const base = existingText.trimEnd();

      recognition.onspeechstart = () => {
        activityRef.current = performance.now();
      };

      recognition.onresult = (event) => {
        activityRef.current = performance.now();
        let spoken = "";
        for (let index = 0; index < event.results.length; index += 1) {
          spoken += event.results[index][0].transcript;
        }
        spoken = spoken.trim();
        onText(base && spoken ? `${base} ${spoken}` : base || spoken);
      };

      recognition.onerror = (event) => {
        const message = errorMessage(event.error);
        if (message) onError(message);
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
        setIsListening(true);
      } catch {
        recognitionRef.current = null;
        setIsListening(false);
        onError("Could not start voice input. Please try again.");
      }
    },
    [onText, onError],
  );

  // Switch the microphone off when the chat screen closes.
  React.useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;
      if (recognition) {
        recognition.onresult = null;
        recognition.onspeechstart = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
        recognitionRef.current = null;
      }
    };
  }, []);

  return { isSupported, isListening, start, stop, activityRef };
}
