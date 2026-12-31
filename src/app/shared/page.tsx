"use client";

import { Puffy } from "@/components/Puffy";
import { SpotTile } from "@/components/SpotTile";
import { useSavedIdSet } from "@/lib/hooks";
import { googleMapsUrl } from "@/lib/restaurants";
import {
  decodeShareList,
  shareListFromHash,
  sharedSpotToSaved,
  type SharedList,
} from "@/lib/share-spots";
import { loadSpotDetails } from "@/lib/spot-details";
import { importSpots } from "@/lib/storage";
import type { Restaurant } from "@/lib/types";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function SharedPage() {
  const [list, setList] = useState<SharedList | null | undefined>(undefined);
  const [details, setDetails] = useState<Record<string, Restaurant | null>>({});
  const [imported, setImported] = useState<number | null>(null);
  const savedIds = useSavedIdSet();

  useEffect(() => {
    const read = () => {
      const decoded = decodeShareList(shareListFromHash(window.location.hash));
      setList(decoded);
      if (decoded) {
        loadSpotDetails(decoded.spots.map((s) => s.placeId)).then(setDetails);
      }
    };
    queueMicrotask(read);
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  if (list === undefined) {
    return <p className="px-4 pt-10 text-center text-sm font-semibold text-ink-muted">Opening list…</p>;
  }

  if (!list) {
    return (
      <div className="px-4 pt-10 text-center">
        <Puffy mood="sad" className="mx-auto h-28 w-28" />
        <p className="mt-3 text-lg font-extrabold">This share link didn’t open</p>
        <p className="mt-1 text-sm text-ink-muted">Ask your friend to send it again.</p>
        <Link href="/spots" className="mt-5 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-extrabold text-white">
          My spots
        </Link>
      </div>
    );
  }

  const fresh = list.spots.filter((spot) => !savedIds.has(spot.placeId));

  const saveAll = () => {
    const added = importSpots(
      list.spots.map((spot) => {
        const live = details[spot.placeId];
        return sharedSpotToSaved(spot, live ?? undefined);
      }),
    );
    setImported(added);
  };

  return (
    <div className="space-y-5 px-4 pt-5">
      <header>
        <p className="text-sm font-bold text-chilli">A friend shared</p>
        <h1 className="mt-1 font-display text-4xl leading-none text-ink">{list.title}</h1>
        <p className="mt-1.5 text-sm font-semibold text-ink-muted">
          {list.spots.length} hidden spot{list.spots.length === 1 ? "" : "s"}
        </p>
      </header>

      <ul className="space-y-2">
        {list.spots.map((spot) => {
          const live = details[spot.placeId];
          const maps = googleMapsUrl({
            placeId: spot.placeId,
            name: live?.name ?? spot.name,
            googleMapsUri: live?.googleMapsUri,
            googleMapsQuery: `${spot.name} ${spot.address ?? "Singapore"}`,
          });
          return (
            <li key={spot.placeId}>
              <SpotTile
                name={live?.name ?? spot.name}
                subtitle={live?.address ?? spot.address}
                dishes={spot.dishes}
                note={spot.note}
                photoName={live?.photoName}
                rating={live?.rating}
                onOpen={() => window.open(maps, "_blank", "noopener,noreferrer")}
                action={
                  savedIds.has(spot.placeId) ? (
                    <span className="rounded-full bg-pandan px-2.5 py-1 text-xs font-extrabold">Saved</span>
                  ) : null
                }
              />
            </li>
          );
        })}
      </ul>

      {imported === null ? (
        <button
          type="button"
          onClick={saveAll}
          disabled={fresh.length === 0}
          className="w-full rounded-2xl bg-chilli px-5 py-4 text-base font-extrabold text-white shadow-[0_4px_0_#b91c1c] disabled:opacity-40 disabled:shadow-none"
        >
          {fresh.length === 0
            ? "Already in your spots"
            : `Save ${fresh.length} spot${fresh.length === 1 ? "" : "s"} to mine`}
        </button>
      ) : (
        <div className="rounded-3xl bg-white px-5 py-5 text-center ring-1 ring-border">
          <p className="font-extrabold">
            {imported > 0 ? `Saved ${imported} spot${imported === 1 ? "" : "s"}` : "Nothing new to save"}
          </p>
          <Link href="/spots" className="mt-3 inline-block text-sm font-bold text-chilli">
            See my spots →
          </Link>
        </div>
      )}
    </div>
  );
}
