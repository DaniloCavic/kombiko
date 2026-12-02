"use client";

import { useState } from "react";
import { toast } from "sonner";

import { FormError } from "@/components/forms/form-field";
import { ImageUpload } from "@/components/forms/image-upload";
import { Button } from "@/components/ui/button";
import { saveCompanyGallery } from "@/server/actions/company";

export function GalleryForm({
  companyId,
  initial,
  limit,
}: {
  companyId: string;
  initial: string[];
  limit: number;
}) {
  const [keys, setKeys] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setSaving(true);
    setError(null);
    const result = await saveCompanyGallery(companyId, keys);
    setSaving(false);
    if (!result.ok) return setError(result.error);
    toast.success("Galerija je sačuvana.");
  }

  return (
    <div className="grid gap-4">
      <ImageUpload
        companyId={companyId}
        purpose="gallery"
        max={limit}
        value={keys}
        onChange={setKeys}
      />
      {limit < 30 ? (
        <p className="text-muted-foreground text-sm">
          Pro paket dozvoljava do 30 slika u galeriji.
        </p>
      ) : null}
      <FormError message={error} />
      <Button type="button" onClick={save} disabled={saving} className="w-fit">
        {saving ? "Čuvam…" : "Sačuvaj galeriju"}
      </Button>
    </div>
  );
}
