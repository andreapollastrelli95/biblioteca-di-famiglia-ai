import { useEffect, useRef, useState } from "react";
import {
  Car,
  Download,
  Pause,
  Play,
  SkipForward,
  X,
  Timer,
} from "lucide-react";
import { file } from "@/lib/client";
import { mmss } from "@/lib/reading";
import type { Book, Session } from "@/lib/schema";
export default function Player({
  b,
  s,
  close,
  next,
  record,
}: {
  b: Book;
  s: Session;
  close: () => void;
  next: () => void;
  record: (t: number, n: number) => void;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false),
    [time, setTime] = useState(0),
    [speed, setSpeed] = useState(1),
    [car, setCar] = useState(false),
    [timer, setTimer] = useState(0),
    [duration, setDuration] = useState(b.duration || 0),
    [error, setError] = useState("");
  const ticks = useRef(0),
    last = useRef(0);
  function seek(n: number) {
    const a = ref.current!;
    a.currentTime = Math.max(0, Math.min(a.duration || duration, n));
    setTime(a.currentTime);
  }
  function persist() {
    const a = ref.current;
    if (a && a.readyState > 0) {
      record(a.ended ? 0 : a.currentTime, ticks.current);
      ticks.current = 0;
    }
  }
  function play() {
    setError("");
    ref.current?.play().catch(() => setError("Premi Riproduci per iniziare."));
  }
  useEffect(() => {
    if (!timer) return;
    const id = setTimeout(() => {
      ref.current?.pause();
      setTimer(0);
    }, timer * 60000);
    return () => clearTimeout(id);
  }, [timer]);
  useEffect(() => {
    if ("mediaSession" in navigator) {
      const m = navigator.mediaSession;
      m.metadata = new MediaMetadata({
        title: b.title,
        artist: b.author,
        artwork: [
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      });
      m.setActionHandler("play", () => void ref.current?.play());
      m.setActionHandler("pause", () => ref.current?.pause());
      m.setActionHandler("seekbackward", () => {
        if (ref.current) ref.current.currentTime -= 15;
      });
      m.setActionHandler("seekforward", () => {
        if (ref.current) ref.current.currentTime += 30;
      });
      return () => {
        m.metadata = null;
        for (const k of [
          "play",
          "pause",
          "seekbackward",
          "seekforward",
        ] as const)
          m.setActionHandler(k, null);
      };
    }
  }, [b.author, b.title]);
  return (
    <aside aria-label="Lettore" className={"player " + (car ? "car" : "")}>
      <audio
        ref={ref}
        src={file(b.audio!, "mp3")}
        autoPlay
        preload="auto"
        onError={() =>
          setError("Traccia non disponibile. Riprova quando sei connesso.")
        }
        onLoadedMetadata={(e) => {
          const a = e.currentTarget;
          setDuration(a.duration);
          const n =
            (b.audio === b.podcast
              ? s.me.states[b.id]?.podcastTime
              : s.me.states[b.id]?.time) || 0;
          if (n > 0 && n < a.duration - 1) a.currentTime = n;
        }}
        onPlay={() => {
          setPlaying(true);
          setError("");
        }}
        onPause={() => {
          setPlaying(false);
          persist();
        }}
        onEnded={next}
        onTimeUpdate={(e) => {
          const a = e.currentTarget;
          const diff = a.currentTime - last.current;
          if (diff > 0 && diff < 2) ticks.current += diff / a.playbackRate;
          last.current = a.currentTime;
          setTime(a.currentTime);
          if (ticks.current > 180) persist();
        }}
      />
      <div className="track">
        {b.cover && <img src={file(b.cover)} alt="" />}
        <div>
          <strong>{b.title}</strong>
          <small>{error || b.author || "Lettura italiana"}</small>
        </div>
      </div>
      <div className="row controls">
        <button
          aria-label="Indietro di 15 secondi"
          onClick={() => seek(time - 15)}
        >
          −15
        </button>
        <button
          className="round"
          aria-label={playing ? "Pausa" : "Riproduci"}
          onClick={() => (playing ? ref.current?.pause() : play())}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <button
          aria-label="Avanti di 30 secondi"
          onClick={() => seek(time + 30)}
        >
          +30
        </button>
        <button aria-label="Successivo" onClick={next}>
          <SkipForward />
        </button>
      </div>
      <div className="row scrub">
        <small>{mmss(time)}</small>
        <input
          type="range"
          min={0}
          step={0.1}
          max={duration}
          value={time}
          aria-label="Posizione"
          onChange={(e) => seek(+e.target.value)}
        />
        <small>−{mmss(Math.max(0, duration - time))}</small>
      </div>
      <div className="row extras">
        <select
          aria-label="Velocità"
          value={speed}
          onChange={(e) => {
            setSpeed(+e.target.value);
            ref.current!.playbackRate = +e.target.value;
          }}
        >
          {[0.5, 0.75, 1, 1.25, 1.5, 2, 2.5].map((x) => (
            <option key={x} value={x}>
              {x}×
            </option>
          ))}
        </select>
        <Timer size={17} />
        <select
          aria-label="Spegnimento"
          value={timer}
          onChange={(e) => setTimer(+e.target.value)}
        >
          {[0, 5, 10, 15, 30, 60].map((x) => (
            <option key={x} value={x}>
              {x ? x + " min" : "No"}
            </option>
          ))}
        </select>
        <button
          title="Modalità automobile"
          aria-label="Modalità automobile"
          onClick={() => setCar(!car)}
        >
          <Car />
        </button>
        <a
          aria-label="Scarica MP3"
          download={b.title + ".mp3"}
          href={file(b.audio!, "mp3")}
        >
          <Download />
        </a>
      </div>
      <button
        aria-label="Chiudi lettore"
        onClick={() => {
          persist();
          close();
        }}
      >
        <X />
      </button>
    </aside>
  );
}
