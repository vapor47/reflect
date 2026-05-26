"use client";

import { useCallback, useRef, useState } from "react";
import { VoiceOrb } from "@/components/voice/VoiceOrb";
import { apiFetch } from "@/lib/api";

type VoiceState = "idle" | "listening" | "speaking" | "connecting";

export default function VoicePage() {
  const [state, setState] = useState<VoiceState>("idle");
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);

  const disconnect = useCallback(() => {
    dataChannelRef.current?.close();
    pcRef.current?.close();
    pcRef.current = null;
    dataChannelRef.current = null;
    setState("idle");
  }, []);

  const connect = useCallback(async () => {
    setState("connecting");

    try {
      const { clientSecret, config } = await apiFetch<{
        clientSecret: string;
        config: { model: string; voice: string };
      }>("/v1/voice/session", {
        method: "POST",
        body: JSON.stringify({}),
      });

      const pc = new RTCPeerConnection();
      pcRef.current = pc;

      const audioEl = document.createElement("audio");
      audioEl.autoplay = true;
      pc.ontrack = (e) => {
        audioEl.srcObject = e.streams[0] ?? null;
      };

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const dc = pc.createDataChannel("oai-events");
      dataChannelRef.current = dc;

      dc.onopen = () => setState("listening");
      dc.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as { type?: string };
          if (msg.type === "response.audio.delta") {
            setState("speaking");
          }
          if (msg.type === "input_audio_buffer.speech_started") {
            setState("listening");
            dc.send(JSON.stringify({ type: "response.cancel" }));
          }
        } catch {
          /* ignore */
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const model = config?.model ?? "gpt-4o-realtime-preview";
      const sdpResponse = await fetch(
        `https://api.openai.com/v1/realtime?model=${model}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${clientSecret}`,
            "Content-Type": "application/sdp",
          },
          body: offer.sdp,
        }
      );

      if (!sdpResponse.ok) {
        throw new Error("WebRTC connection failed");
      }

      const answerSdp = await sdpResponse.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });
    } catch (err) {
      console.error(err);
      disconnect();
    }
  }, [disconnect]);

  const handleToggle = () => {
    if (state === "idle") {
      connect();
    } else {
      disconnect();
    }
  };

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-gradient-to-b from-sage-50 to-stone-50">
      <h1 className="font-serif text-2xl text-sage-800 mb-2">Voice</h1>
      <p className="text-sm text-stone-500 mb-12 max-w-sm text-center">
        Speak naturally. Pause when you need to. Reflect listens.
      </p>
      <VoiceOrb state={state} onToggle={handleToggle} />
    </div>
  );
}
