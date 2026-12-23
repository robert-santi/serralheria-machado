"use client";

// Imprimir em A4, 80mm, 58mm ou 54mm (térmica de cupom). A última
// escolha fica guardada neste computador e vale para OS, orçamento,
// nota/recibo e recibo de funcionário.
import { useEffect, useState } from "react";

const STORAGE_KEY = "serralheria-print-format";
type Format = "a4" | "80" | "58" | "54";

export function PrintFormatButton({
  href,
  label = "Imprimir",
}: {
  href: string;
  label?: string;
}) {
  const [format, setFormat] = useState<Format>("a4");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "80" || saved === "58" || saved === "54" || saved === "a4") setFormat(saved);
    } catch {
      /* sem localStorage: fica A4 */
    }
  }, []);

  const choose = (value: Format) => {
    setFormat(value);
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      /* vale só nesta sessão */
    }
  };

  return (
    <span className="inline-flex items-center gap-1.5">
      <select
        aria-label="Formato de impressão"
        title="Formato: folha A4 ou cupom térmico 80/58/54mm"
        value={format}
        onChange={(e) => choose(e.target.value as Format)}
        className="h-10 rounded-xl border border-line bg-card px-2 text-sm text-ink"
      >
        <option value="a4">A4</option>
        <option value="80">80mm</option>
        <option value="58">58mm</option>
        <option value="54">54mm</option>
      </select>
      <a
        href={`${href}?format=${format}`}
        className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-medium text-ink-2"
      >
        {label}
      </a>
    </span>
  );
}
