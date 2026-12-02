import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <p className="text-muted-foreground text-sm font-medium">404</p>
      <h1 className="text-2xl font-semibold">Stranica nije pronađena</h1>
      <p className="text-muted-foreground">Stranica koju tražite ne postoji ili je premeštena.</p>
      <Button asChild>
        <Link href="/">Na početnu</Link>
      </Button>
    </main>
  );
}
