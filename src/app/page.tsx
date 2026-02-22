"use client";

import { useState, useEffect, useCallback } from "react";

interface PaletteColor {
  hex: string;
  locked: boolean;
}

function randomHex(): string {
  return "#" + Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0");
}

function hexToHSL(hex: string): { h: number; s: number; l: number } {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) / 6
      : max === g ? ((b - r) / d + 2) / 6
      : ((r - g) / d + 4) / 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function hexToRGB(hex: string): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

function isLight(hex: string): boolean {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 128;
}

const SAVED_KEY = "saved_palettes";
const getSaved = (): string[][] => JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
const savePalettes = (p: string[][]) => localStorage.setItem(SAVED_KEY, JSON.stringify(p));

export default function Home() {
  const [colors, setColors] = useState<PaletteColor[]>([]);
  const [saved, setSaved] = useState<string[][]>([]);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [showSaved, setShowSaved] = useState(false);

  const generate = useCallback(() => {
    setColors((prev) => {
      if (prev.length === 0) return Array.from({ length: 5 }, () => ({ hex: randomHex(), locked: false }));
      return prev.map((c) => c.locked ? c : { ...c, hex: randomHex() });
    });
  }, []);

  useEffect(() => {
    generate();
    setSaved(getSaved());
    const handler = (e: KeyboardEvent) => { if (e.code === "Space" && !e.target?.toString().includes("Input")) { e.preventDefault(); generate(); } };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [generate]);

  const toggleLock = (idx: number) => {
    setColors((prev) => prev.map((c, i) => i === idx ? { ...c, locked: !c.locked } : c));
  };

  const copy = (hex: string, idx: number) => {
    navigator.clipboard.writeText(hex);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  const savePalette = () => {
    const hexes = colors.map((c) => c.hex);
    const all = [hexes, ...getSaved().slice(0, 19)];
    savePalettes(all);
    setSaved(all);
  };

  const loadPalette = (hexes: string[]) => {
    setColors(hexes.map((hex) => ({ hex, locked: false })));
    setShowSaved(false);
  };

  const addColor = () => { if (colors.length < 8) setColors([...colors, { hex: randomHex(), locked: false }]); };
  const removeColor = (idx: number) => { if (colors.length > 3) setColors(colors.filter((_, i) => i !== idx)); };

  return (
    <main className="min-h-screen flex flex-col">
      {/* Toolbar */}
      <div className="bg-gray-900 border-b border-gray-800 px-6 py-3 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-4">
          <h1 className="font-bold text-lg">🎨 Color Palette</h1>
          <span className="text-xs text-gray-500">Press SPACE to generate</span>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowSaved(!showSaved)} className="px-3 py-1.5 bg-white/10 rounded-lg text-sm">
            ❤️ Saved ({saved.length})
          </button>
          <button onClick={savePalette} className="px-3 py-1.5 bg-white/10 rounded-lg text-sm">💾 Save</button>
          <button onClick={addColor} className="px-3 py-1.5 bg-white/10 rounded-lg text-sm">+ Add</button>
          <button onClick={generate} className="px-4 py-1.5 bg-blue-600 rounded-lg text-sm font-medium">Generate</button>
        </div>
      </div>

      {/* Palette */}
      <div className="flex-1 flex">
        {colors.map((color, idx) => {
          const light = isLight(color.hex);
          const textClass = light ? "text-gray-900" : "text-white";
          const hsl = hexToHSL(color.hex);
          return (
            <div key={idx} className="flex-1 flex flex-col items-center justify-center relative group cursor-pointer transition-all"
              style={{ background: color.hex }}
              onClick={() => copy(color.hex, idx)}>
              <div className={`space-y-2 text-center ${textClass}`}>
                <p className="text-3xl font-bold font-mono uppercase">{color.hex}</p>
                <p className="text-sm opacity-60">{hexToRGB(color.hex)}</p>
                <p className="text-sm opacity-60">HSL({hsl.h}, {hsl.s}%, {hsl.l}%)</p>
                {copiedIdx === idx && <p className="text-sm font-semibold">✓ Copied!</p>}
              </div>

              {/* Controls */}
              <div className="absolute bottom-6 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={(e) => { e.stopPropagation(); toggleLock(idx); }}
                  className={`px-3 py-1.5 rounded-lg text-sm ${light ? "bg-black/10" : "bg-white/10"} ${textClass}`}>
                  {color.locked ? "🔒" : "🔓"}
                </button>
                {colors.length > 3 && (
                  <button onClick={(e) => { e.stopPropagation(); removeColor(idx); }}
                    className={`px-3 py-1.5 rounded-lg text-sm ${light ? "bg-black/10" : "bg-white/10"} ${textClass}`}>
                    ✕
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Saved palettes panel */}
      {showSaved && (
        <div className="absolute right-0 top-14 w-80 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl p-4 m-4 z-50">
          <h3 className="font-bold mb-3">Saved Palettes</h3>
          {saved.length === 0 && <p className="text-sm text-gray-500">No saved palettes yet</p>}
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {saved.map((palette, i) => (
              <button key={i} onClick={() => loadPalette(palette)}
                className="w-full flex rounded-lg overflow-hidden h-10 hover:ring-2 ring-white/30">
                {palette.map((hex, j) => (
                  <div key={j} className="flex-1" style={{ background: hex }} />
                ))}
              </button>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
