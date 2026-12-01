import React from "react";
import { notFound } from "next/navigation";
import { GAMES, getGameBySlug } from "@/data/games";
import SlotMachine from "@/components/SlotMachine";
import GameCard from "@/components/GameCard";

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

  const relatedGames = GAMES.filter((g) => g.slug !== game.slug).slice(0, 6);

  return (
    <div className="space-y-10">
      <SlotMachine game={game} />

      <section className="space-y-4">
        <h2 className="text-base font-black tracking-tight text-white">
          Digər Populyar Oyunlar
        </h2>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {relatedGames.map((item) => (
            <GameCard key={item.slug} game={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
