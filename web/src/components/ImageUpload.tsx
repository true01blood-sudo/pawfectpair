"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useLocale } from "@/lib/i18n/useLocale";
import { getT } from "@/lib/i18n";

export default function ImageUpload({
  name,
  label,
  defaultValue = "",
}: {
  name: string;
  label?: string;
  defaultValue?: string;
}) {
  const supabase = createClient();
  const locale = useLocale();
  const t = getT(locale);
  const resolvedLabel = label ?? t.imageUploadApp.defaultLabel;
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string>(defaultValue);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setPreview(URL.createObjectURL(file));
    setUploading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError(t.imageUploadApp.mustBeLoggedIn);
      setUploading(false);
      return;
    }

    const ext = file.name.split(".").pop();
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("public-media")
      .upload(path, file, { upsert: false });

    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage.from("public-media").getPublicUrl(path);
    setUploadedUrl(data.publicUrl);
    setUploading(false);
  }

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label className="text-xs text-muted">{resolvedLabel}</label>
      <input type="hidden" name={name} value={uploadedUrl} />
      <div className="flex min-w-0 items-center gap-3">
        {(preview || uploadedUrl) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview || uploadedUrl} alt={t.imageUploadApp.previewAlt} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
        )}
        <input
          type="file"
          accept="image/*"
          onChange={handleFile}
          className="min-h-11 w-full min-w-0 rounded-xl border px-3 py-2 text-sm file:mr-3 file:rounded-full file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
        />
      </div>
      {uploading && <p className="text-xs text-muted">{t.imageUploadApp.uploading}</p>}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
