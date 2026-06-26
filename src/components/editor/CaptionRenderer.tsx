"use client";

import type { Caption, CaptionSettings } from "@/types/editor";

interface Props {
  captions: Caption[];
  currentTime: number;
  settings: CaptionSettings;
}

const POSITION_CLASS: Record<string, string> = {
  bottom: "bottom-6",
  top: "top-6",
  middle: "top-1/2 -translate-y-1/2",
};

export default function CaptionRenderer({ captions, currentTime, settings }: Props) {
  const active = captions.find(
    (c) => currentTime >= c.startTime && currentTime <= c.endTime
  );
  if (!active) return null;

  const posClass = POSITION_CLASS[settings.position] ?? "bottom-6";

  const baseStyle: React.CSSProperties = {
    color: settings.color,
    fontSize: settings.fontSize,
    fontWeight: settings.bold ? "bold" : "normal",
    maxWidth: "90%",
    textAlign: "center",
    lineHeight: 1.3,
  };

  const renderWords = () => {
    if (!active.words || settings.animation === "none") {
      return <span>{active.text}</span>;
    }

    return (
      <span>
        {active.words.map((w, i) => {
          const isActive = currentTime >= w.start && currentTime <= w.end;
          const isPast = currentTime > w.end;

          if (settings.animation === "karaoke") {
            return (
              <span
                key={i}
                style={{
                  color: isActive || isPast ? "#FCD34D" : settings.color,
                  transition: "color 0.1s",
                }}
              >
                {w.word}{" "}
              </span>
            );
          }

          // word-pop
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                transform: isActive ? "scale(1.15)" : "scale(1)",
                color: isActive ? "#FCD34D" : settings.color,
                transition: "transform 0.08s, color 0.08s",
                transformOrigin: "center bottom",
              }}
            >
              {w.word}{" "}
            </span>
          );
        })}
      </span>
    );
  };

  const getContainerStyle = (): React.CSSProperties => {
    switch (settings.style) {
      case "boxed":
        return {
          ...baseStyle,
          background: settings.bgColor,
          borderRadius: 6,
          padding: "4px 12px",
        };
      case "outline":
        return {
          ...baseStyle,
          textShadow: `
            -2px -2px 0 #000,
             2px -2px 0 #000,
            -2px  2px 0 #000,
             2px  2px 0 #000
          `,
        };
      case "neon":
        return {
          ...baseStyle,
          textShadow: `0 0 8px ${settings.color}, 0 0 20px ${settings.color}`,
        };
      case "highlight":
        return {
          ...baseStyle,
          background: `linear-gradient(135deg, #7C3AED, #EC4899)`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          filter: "drop-shadow(0 1px 4px rgba(0,0,0,0.6))",
        };
      default:
        return {
          ...baseStyle,
          textShadow: "0 1px 6px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.8)",
        };
    }
  };

  return (
    <div className={`absolute left-0 right-0 ${posClass} flex justify-center px-4 pointer-events-none z-20`}>
      <div style={getContainerStyle()}>
        {renderWords()}
      </div>
    </div>
  );
}
