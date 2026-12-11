import { Card } from "@/components/ui/card";
import { routineIds, routines } from "@/domain/routines";

export default function HomePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold leading-tight tracking-tight">지금 어떤 상태인가요?</h1>
      <ul className="space-y-2">
        {routineIds.map((id) => (
          <li key={id}>
            <Card className="flex min-h-14 items-center justify-between gap-3 px-4 py-3">
              <h2 className="font-semibold">{routines[id].state}</h2>
              <span className="shrink-0 text-sm text-muted-foreground">준비 중</span>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
