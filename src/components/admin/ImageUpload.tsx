"use client";
import { useRef, useState } from "react";
import { useAdmin } from "./AdminContext";

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const MAX = 8 * 1024 * 1024;

/** Uploads to /api/admin/upload (server validates bytes, strips metadata, converts to WebP). */
export default function ImageUpload({
  purpose = "product",
  onUploaded,
  label = "Upload image",
  multiple = false,
  compact = false,
}: {
  purpose?: "product" | "hero" | "brand";
  onUploaded: (url: string) => void;
  label?: string;
  multiple?: boolean;
  compact?: boolean;
}) {
  const { api, toast } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [drag, setDrag] = useState(false);

  const upload = async (files: FileList | File[]) => {
    const list = Array.from(files).slice(0, multiple ? 12 : 1);
    for (const f of list) {
      if (!ACCEPT.split(",").includes(f.type)) {
        toast(`${f.name}: only JPEG, PNG, WebP or AVIF`, "err");
        continue;
      }
      if (f.size > MAX) {
        toast(`${f.name}: larger than 8 MB`, "err");
        continue;
      }
      setBusy((b) => b + 1);
      try {
        const fd = new FormData();
        fd.append("file", f);
        const r = await api<{ url: string; hasAlpha: boolean }>(`/api/admin/upload?purpose=${purpose}`, { form: fd });
        if (purpose === "hero" && !r.hasAlpha) toast("Tip: hero garments look best as transparent PNG/WebP cut-outs", "err");
        onUploaded(r.url);
      } catch (e) {
        toast(e instanceof Error ? e.message : "Upload failed", "err");
      } finally {
        setBusy((b) => b - 1);
      }
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
      }}
      className={`flex items-center justify-center rounded-xl border border-dashed text-center transition ${drag ? "border-ink bg-ink/5" : "border-line bg-paper"} ${compact ? "h-full min-h-24 p-3" : "p-6"}`}
    >
      <input ref={input} type="file" accept={ACCEPT} multiple={multiple} className="hidden" onChange={(e) => e.target.files && upload(e.target.files)} />
      <button type="button" onClick={() => input.current?.click()} disabled={busy > 0} className="text-[12px]">
        {busy > 0 ? (
          "Uploading & optimising…"
        ) : (
          <>
            <span className="block font-medium">{label}</span>
            {!compact && <span className="mt-1 block text-mute">Drag & drop or click · JPEG, PNG, WebP, AVIF · max 8 MB</span>}
          </>
        )}
      </button>
    </div>
  );
}
