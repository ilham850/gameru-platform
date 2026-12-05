import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, Home } from "lucide-react";
import { GAMES, getGameBySlug, isGameLocked } from "@/data/games";
import SlotMachine from "@/components/SlotMachine";
import OlympusSlotMachine from "@/components/OlympusSlotMachine";
import LightningBlackjackGame from "@/components/LightningBlackjackGame";
import WildWestWondersSlot from "@/components/WildWestWondersSlot";
import DragonsFortuneSlot from "@/components/DragonsFortuneSlot";
import NeonTreasuresSlot from "@/components/NeonTreasuresSlot";
import FruitBlazeSlot from "@/components/FruitBlazeSlot";
import CosmicCubesSlot from "@/components/CosmicCubesSlot";
import AtlantisThunderSlot from "@/components/AtlantisThunderSlot";
import PharaohRichesSlot from "@/components/PharaohRichesSlot";
import CyberSpin2077Game from "@/components/CyberSpin2077Game";
import AztecEmeraldSlot from "@/components/AztecEmeraldSlot";
import LuckyClover777Slot from "@/components/LuckyClover777Slot";
import DiamondRushProSlot from "@/components/DiamondRushProSlot";
import VikingValhallaSlot from "@/components/VikingValhallaSlot";
import InfernoJokerSlot from "@/components/InfernoJokerSlot";
import StarlightGemsSlot from "@/components/StarlightGemsSlot";

export function generateStaticParams() {
  return GAMES.map((game) => ({ slug: game.slug }));
}

export default async function GamePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = getGameBySlug(slug);

  if (!game) {
    notFound();
  }

  if (isGameLocked(game)) {
    return (
      <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#070b14] px-4 text-center">
        <div className="w-full max-w-md rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#131d3b] via-[#0c1327] to-[#080d1b] p-7 shadow-[0_24px_75px_rgba(0,0,0,0.85)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-amber-400/50 bg-amber-400/15 text-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.25)]">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-black uppercase tracking-wider text-white">
            {game.title}
          </h1>
          <p className="mt-2 text-sm font-semibold text-amber-200">
            Игра временно недоступна
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            Эта игра находится в процессе графического обновления. Выберите другой слот в каталоге GAMERU.
          </p>
          <Link
            href="/"
            className="glow-gold mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-6 text-xs font-black uppercase tracking-widest text-slate-950 transition hover:brightness-110"
          >
            <Home className="h-4 w-4" />
            <span>Вернуться в каталог</span>
          </Link>
        </div>
      </div>
    );
  }

  if (game.slug === "golden-olympus") {
    return <OlympusSlotMachine game={game} />;
  }

  if (game.slug === "wild-west-wonders") {
    return <WildWestWondersSlot game={game} />;
  }

  if (game.slug === "dragons-fortune") {
    return <DragonsFortuneSlot game={game} />;
  }

  if (game.slug === "neon-treasures") {
    return <NeonTreasuresSlot game={game} />;
  }

  if (game.slug === "fruit-blaze-deluxe") {
    return <FruitBlazeSlot game={game} />;
  }

  if (game.slug === "cosmic-cubes") {
    return <CosmicCubesSlot game={game} />;
  }

  if (game.slug === "atlantis-slots") {
    return <AtlantisThunderSlot game={game} />;
  }

  if (game.slug === "lightning-blackjack") {
    return <LightningBlackjackGame game={game} />;
  }

  if (game.slug === "pharaohs-riches") {
    return <PharaohRichesSlot game={game} />;
  }

  if (game.slug === "cyber-spin-2077") {
    return <CyberSpin2077Game game={game} />;
  }

  if (game.slug === "aztec-emerald") {
    return <AztecEmeraldSlot game={game} />;
  }

  if (game.slug === "lucky-clover-777") {
    return <LuckyClover777Slot game={game} />;
  }

  if (game.slug === "diamond-rush-pro") {
    return <DiamondRushProSlot game={game} />;
  }

  if (game.slug === "viking-valhalla") {
    return <VikingValhallaSlot game={game} />;
  }

  if (game.slug === "inferno-joker") {
    return <InfernoJokerSlot game={game} />;
  }

  if (game.slug === "starlight-gems") {
    return <StarlightGemsSlot game={game} />;
  }

  return <SlotMachine game={game} />;
}
