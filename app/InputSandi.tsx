"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function InputSandi({ placeholder, value, ubah }:
  { placeholder: string; value: string; ubah: (v: string) => void }) {
  const [lihat, setLihat] = useState(false);
  return (
    <div className="flex items-center rounded-lg border">
      <input className="min-w-0 flex-1 p-3" type={lihat ? "text" : "password"} placeholder={placeholder}
        autoCapitalize="none" autoCorrect="off" spellCheck={false}
        value={value} onChange={(e) => ubah(e.target.value)} />
      <button type="button" className="p-3" onClick={() => setLihat(!lihat)}
        aria-label={lihat ? "Sembunyikan password" : "Lihat password"}>
        {lihat ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </div>
  );
}
