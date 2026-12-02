import React from "react";
import { notFound } from "next/navigation";
import { GAMES, getGameBySlug } from "@/data/games";
import SlotMachine from "@/components/SlotMachine";
import OlympusSlotMachine from "@/components/OlympusSlotMachine";
import LightningBlackjackGame from "@/components/LightningBlackjackGame";
import WildWestWondersSlot from "@/components/WildWestWondersSlot";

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

  if (game.slug === "golden-olympus") {
    return <OlympusSlotMachine game={game} />;
  }

  if (game.slug === "wild-west-wonders") {
    return <WildWestWondersSlot game={game} />;
  }

  if (game.slug === "lightning-blackjack") {
    return <LightningBlackjackGame game={game} />;
  }

  return <SlotMachine game={game} />;
}
