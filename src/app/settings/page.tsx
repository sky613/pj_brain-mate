import { Card } from "@/components/ui/card";

const features = ["화면 모드", "데이터 내보내기", "데이터 삭제", "로그인", "동기화", "구독", "알림"];

export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">설정</h1>
      <Card className="px-4">
        <ul className="divide-y divide-border">
          {features.map((feature) => (
            <li key={feature} className="flex min-h-12 items-center justify-between gap-3">
              <span>{feature}</span>
              <span className="shrink-0 text-sm text-muted-foreground">준비 중</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
