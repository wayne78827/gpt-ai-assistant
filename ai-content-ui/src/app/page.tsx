import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="container py-10">
      <h1 className="text-3xl font-bold tracking-tight">AI Content UI</h1>
      <p className="text-muted-foreground mt-2">Next.js + Tailwind + shadcn/ui</p>
      <div className="mt-6 flex gap-3">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
      </div>
    </main>
  );
}

