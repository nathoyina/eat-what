"use client";

import { FilterBar } from "@/components/FilterBar";
import { LandingHero } from "@/components/LandingHero";
import { Puffy } from "@/components/Puffy";
import { LocationPicker } from "@/components/LocationPicker";
import { ResultCard } from "@/components/ResultCard";
import {
  EmptySpotsPanel,
  SingleSpotPanel,
  TwoSpotHint,
} from "@/components/SpotCountRecovery";
import { SpinWheel } from "@/components/SpinWheel";
import { useSavedIdSet } from "@/lib/hooks";
import { areas, locationChipLabel, filterRestaurants, pickWheelCandidates } from "@/lib/restaurants";
import {
  originFromLocation,
  walkLabelFromOrigin,
} from "@/lib/result-card";
import {
  MIN_WHEEL_CANDIDATES,
  applyRecoveryAction,
  nextWiderReach,
  recoveryUi,
  type RecoveryAction,
} from "@/lib/shortlist";
import { pickSpinWinner } from "@/lib/spin-reel";
import { saveSpot } from "@/lib/storage";
import type { Filters, LocationMode, Restaurant } from "@/lib/types";
import { toCompleteFilters, withActivationDefaults } from "@/lib/types";
import { usePlaces, type SearchRequest } from "@/lib/usePlaces";
import { useCallback, useMemo, useState } from "react";

const defaultFilters: Filters = {
  kind: null,
  cuisines: null,
  price: null,
  reach: null,
  walkRadius: null,
};

export function HomeApp() {
  const [started, setStarted] = useState(false);
  const [location, setLocation] = useState<LocationMode>({ type: "none" });
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [searchRequest, setSearchRequest] = useState<SearchRequest | null>(
    null,
  );
  const [reshuffle, setReshuffle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinId, setSpinId] = useState(0);
  const [targetIndex, setTargetIndex] = useState<number | null>(null);
  const [winner, setWinner] = useState<Restaurant | null>(null);
  const [editingLocation, setEditingLocation] = useState(false);
  const savedIds = useSavedIdSet();

  const placesState = usePlaces(searchRequest);

  const pool = useMemo(
    () =>
      !searchRequest
        ? []
        : filterRestaurants(
            searchRequest.location,
            searchRequest.filters,
            placesState.catalog,
          ),
    [searchRequest, placesState.catalog],
  );

  const poolKey = useMemo(() => pool.map((r) => r.id).join("|"), [pool]);

  const candidates = useMemo(() => {
    if (pool.length < MIN_WHEEL_CANDIDATES) return [];
    return pickWheelCandidates(pool, 10);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poolKey, reshuffle]);

  const poolRecovery = useMemo(() => {
    if (!searchRequest) return null;
    return recoveryUi({ count: pool.length, filters: searchRequest.filters });
  }, [searchRequest, pool.length]);

  const clearResults = () => {
    setSearchRequest(null);
    setWinner(null);
    setTargetIndex(null);
    setSpinning(false);
    setReshuffle((n) => n + 1);
  };

  const handleLocationChange = (loc: LocationMode) => {
    setLocation(loc);
    if (loc.type !== "none") {
      setFilters((current) => withActivationDefaults(current));
      setEditingLocation(false);
    }
    // Defaults only — do not search, spin, or fetch Places here.
    clearResults();
  };

  const handleFiltersChange = (next: Filters) => {
    setFilters(next);
    clearResults();
  };

  const searchWithFilters = (next: Filters) => {
    setFilters(next);
    if (location.type === "none") return;
    const complete = toCompleteFilters(next);
    if (!complete) return;
    setSearchRequest({
      location,
      filters: complete,
      token: Date.now(),
    });
    setWinner(null);
    setTargetIndex(null);
    setSpinning(false);
    setReshuffle((n) => n + 1);
  };

  const handleFindSpots = () => {
    searchWithFilters(filters);
  };

  const handleTakeOnlySpot = () => {
    if (pool.length !== 1 || spinning) return;
    const only = pool[0];
    setWinner(only);
    setTargetIndex(null);
    setSpinning(false);
  };

  const handleRecovery = (action: RecoveryAction) => {
    if (!searchRequest || spinning) return;
    const next = applyRecoveryAction(filters, action);
    if (next === filters) return;
    searchWithFilters(next);
  };

  const handleSpinRequest = () => {
    if (candidates.length < MIN_WHEEL_CANDIDATES || spinning) return;
    const pick = pickSpinWinner(candidates, { excludeId: winner?.id ?? null });
    if (!pick) return;
    setSpinId((id) => id + 1);
    setWinner(null);
    setTargetIndex(pick.index);
    setSpinning(true);
  };

  const handleSpinEnd = useCallback(
    (rest: Restaurant) => {
      setSpinning(false);
      setWinner(rest);
    },
    [],
  );

  const handleSave = () => {
    if (!winner) return;
    saveSpot({
      id: winner.id,
      placeId: winner.placeId,
      name: winner.name,
      cuisine: winner.cuisine,
      priceLevel: winner.priceLevel,
      priceRangeText: winner.priceRangeText,
      address: winner.address,
      googleMapsQuery: winner.googleMapsQuery,
      googleMapsUri: winner.googleMapsUri,
      savedAt: new Date().toISOString(),
    });
  };

  if (!started) {
    return <LandingHero onStart={() => setStarted(true)} />;
  }

  const hasSearched = searchRequest !== null;
  const canSearch = location.type !== "none";
  const showLocationPicker = location.type === "none" || editingLocation;

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-4 py-8 pb-24">
      {showLocationPicker && (
        <LocationPicker location={location} onChange={handleLocationChange} />
      )}

      {location.type !== "none" && (
        <>
          {hasSearched &&
            (placesState.status === "loading" ||
              (placesState.status === "ready" && pool.length > 0) ||
              (placesState.status === "error" && placesState.message)) && (
            <p className="text-sm text-ink-muted">
              {placesState.status === "loading" && (
                <span>Loading real places from Google Maps…</span>
              )}
              {placesState.status === "ready" && pool.length > 0 && (
                <span>
                  {pool.length} Google Maps place{pool.length === 1 ? "" : "s"}
                  {placesState.source === "cache" ? " (cached)" : ""}
                </span>
              )}
              {placesState.status === "error" && placesState.message && (
                <span>{placesState.message}</span>
              )}
            </p>
          )}

          <FilterBar
            filters={filters}
            onChange={handleFiltersChange}
            loading={placesState.status === "loading"}
            canSearch={canSearch}
            onSearch={handleFindSpots}
            areaLabel={locationChipLabel(location)}
            onChangeArea={() => setEditingLocation((open) => !open)}
          />

          {hasSearched && (
            <section className="space-y-4">
              {placesState.status === "loading" ? (
                <>
                  <div>
                    <h2 className="text-lg font-semibold text-ink">Spin it</h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      Full names on a vertical reel — open any winner in Google Maps.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border bg-white px-4 py-6 text-center">
                    <Puffy mood="happy" className="mx-auto h-24 w-24" />
                    <p className="mt-2 font-semibold text-ink-muted">Fetching places…</p>
                  </div>
                </>
              ) : placesState.status === "error" ? (
                <div className="rounded-2xl border border-border bg-white px-4 py-6 text-center">
                  <Puffy mood="sad" className="mx-auto h-24 w-24" />
                  <p className="mt-2 font-semibold text-ink">
                    {placesState.message ?? "Couldn’t load spots. Try again."}
                  </p>
                </div>
              ) : poolRecovery?.variant === "empty" ? (
                <div className="space-y-3">
                  <Puffy mood="sad" className="h-28 w-28" />
                  <EmptySpotsPanel
                    ui={poolRecovery}
                    onWidenReach={() => handleRecovery("widen-reach")}
                    onAnyCuisine={() => handleRecovery("any-cuisine")}
                  />
                </div>
              ) : poolRecovery?.variant === "single" ? (
                <SingleSpotPanel
                  ui={poolRecovery}
                  onTakeSpot={handleTakeOnlySpot}
                  onWidenReach={() => handleRecovery("widen-reach")}
                />
              ) : (
                <>
                  <div>
                    <h2 className="text-lg font-semibold text-ink">Spin it</h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      Full names on a vertical reel — open any winner in Google Maps.
                    </p>
                  </div>
                  <SpinWheel
                    candidates={candidates}
                    winner={winner}
                    spinning={spinning}
                    spinId={spinId}
                    targetIndex={targetIndex}
                    onSpinRequest={handleSpinRequest}
                    onSpinEnd={handleSpinEnd}
                  />
                  {pool.length === 2 && searchRequest ? (
                    <TwoSpotHint
                      canWidenReach={
                        !spinning &&
                        nextWiderReach(searchRequest.filters) !== null
                      }
                      onWidenReach={() => handleRecovery("widen-reach")}
                    />
                  ) : null}
                </>
              )}
            </section>
          )}

          {winner && (
            <ResultCard
              restaurant={winner}
              walkLabel={walkLabelFromOrigin(
                originFromLocation(location, areas),
                winner,
              )}
              saved={savedIds.has(winner.id)}
              onSave={handleSave}
              onSpinAgain={pool.length >= 2 ? handleSpinRequest : undefined}
            />
          )}
        </>
      )}

    </div>
  );
}
