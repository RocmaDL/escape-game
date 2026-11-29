import { GameClient } from "@/client/GameClient";

export default async function GamePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <GameClient code={code} />;
}
