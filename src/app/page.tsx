import React from "react";
import HeroCarousel from "@/components/HeroCarousel";
import GameCatalog from "@/components/GameCatalog";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <HeroCarousel />
      <GameCatalog />
    </div>
  );
}
