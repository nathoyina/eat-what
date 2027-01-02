"use client";

import { FavouriteSheet } from "@/components/FavouriteSheet";
import { FilterBar } from "@/components/FilterBar";
import { LocationPicker } from "@/components/LocationPicker";
import { Puffy } from "@/components/Puffy";
import { SpotSheet } from "@/components/SpotSheet";
import {
  EmptySpotsPanel,
  SingleSpotPanel,
  TwoSpotHint,
} from "@/components/SpotCountRecovery";
import { SpinWheel } from "@/components/SpinWheel";
import { useSavedSpot } from "@/lib/hooks";
import { trackSpinStarted } from "@/lib/analytics";
import {
  areas,
  filterRestaurants,
  locationChipLabel,
  pickWheelCandidates,
} from "@/lib/restaurants";
import { originFromLocation, walkLabelFromOrigin } from "@/lib/result-card";
import {
  MIN_WHEEL_CANDIDATES,
  applyRecoveryAction,
  nextWiderReach,
  recoveryUi,
  type RecoveryAction,
} from "@/lib/shortlist";
import { removeSaved } from "@/lib/storage";
import type { Filters, LocationMode, Restaurant } from "@/lib/types";
import { toCompleteFilters, withActivationDefaults } from "@/lib/types";
import { usePlaces, type SearchRequest } from "@/lib/usePlaces";
import { pickWheelWinner, WHEEL_MAX_SLICES } from "@/lib/wheel";
import { useCallback, useMemo, useState } from "react";

function filterSummary(filters: Filters): string {
  const kind =
    filters.kind === "snack" ? "Snacks" : filters.kind === "drinks" ? "Drinks" : "Meals";
  const reach =
    filters.reach === "walk"
      ? `Walk ${filters.walkRadius === "1000" ? "1 km" : filters.walkRadius === "1500" ? "1.5 km" : "500 m"}`
      : filters.reach === "short"
        ? "Short ride"
        : "Anywhere";
  const price = filters.price && filters.price !== "any" ? "$".repeat(Number(filters.price)) : "Any price";
  const cuisine =
    filters.kind === "meal" && filters.cuisines && !filters.cuisines.includes("any")
      ? filters.cuisines.join(", ")
      : null;
  return [kind, reach, price, cuisine].filter(Boolean).join(" · ");
}

const defaultFilters: Filters = {
  kind: null,
  cuisines: null,
  price: null,
  reach: null,
  walkRadius: null,
};

export function SpinApp() {
  const [location, setLocation] = useState<LocationMode>({ type: "none" });
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [searchRequest, setSearchRequest] = useState<SearchRequest | null>(null);
  const [reshuffle, setReshuffle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinId, setSpinId] = useState(0);
  const [targetIndex, setTargetIndex] = useState<number | null>(null);
  const [winner, setWinner] = useState<Restaurant | null>(null);
  const [lastWinnerId, setLastWinnerId] = useState<string | null>(null);
  const [editingLocation, setEditingLocation] = useState(false);
  const [favOpen, setFavOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const savedWinner = useSavedSpot(winner?.id);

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
    return pickWheelCandidates(pool, WHEEL_MAX_SLICES);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poolKey, reshuffle]);

  const poolRecovery = useMemo(() => {
    if (!searchRequest) return null;
    return recoveryUi({ count: pool.length, filters: searchRequest.filters });
  }, [searchRequest, pool.length]);

  const clearResults = () => {
    setSearchRequest(null);
    setWinner(null);
    setLastWinnerId(null);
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
    setFiltersOpen(true);
    clearResults();
  };

  const handleFiltersChange = (next: Filters) => {
    setFilters(next);
    setFiltersOpen(true);
    clearResults();
  };

  const searchWithFilters = (next: Filters) => {
    setFilters(next);
    if (location.type === "none") return;
    const complete = toCompleteFilters(next);
    if (!complete) return;
    setSearchRequest({ location, filters: complete, token: Date.now() });
    setWinner(null);
    setLastWinnerId(null);
    setTargetIndex(null);
    setSpinning(false);
    setReshuffle((n) => n + 1);
    setFiltersOpen(false);
  };

  const handleTakeOnlySpot = () => {
    if (pool.length !== 1 || spinning) return;
    const only = pool[0];
    if (!only) return;
    setWinner(only);
    setLastWinnerId(only.id);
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
    if (spinning || candidates.length < MIN_WHEEL_CANDIDATES) return;
    const pick = pickWheelWinner(candidates, {
      excludeId: lastWinnerId ?? winner?.id ?? null,
    });
    if (!pick) return;
    trackSpinStarted(candidates.length);
    setSpinId((id) => id + 1);
    setWinner(null);
    setTargetIndex(pick.index);
    setSpinning(true);
  };

  const handleSpinEnd = useCallback((rest: Restaurant) => {
    setSpinning(false);
    setWinner(rest);
    setLastWinnerId(rest.id);
  }, []);

  const handleSpinAgain = () => {
    setFavOpen(false);
    handleSpinRequest();
  };

  const showToast = (text: string) => {
    setToast(text);
    window.setTimeout(() => setToast(null), 2200);
  };

  const hasSearched = searchRequest !== null;
  const showLocationPicker = location.type === "none" || editingLocation;
  const walkLabel = winner
    ? walkLabelFromOrigin(originFromLocation(location, areas), winner)
    : null;

  return (
    <div className="space-y-6 px-4 pt-5">
      {showLocationPicker ? (
        <LocationPicker location={location} onChange={handleLocationChange} />
      ) : (
        <>
          <header className="flex items-center justify-between gap-3">
            <div>
              <p className="font-display text-3xl leading-none text-ink">Eat What?</p>
              <p className="mt-1 text-xs font-bold text-ink-muted">Spin to decide</p>
            </div>
            <button
              type="button"
              onClick={() => setEditingLocation(true)}
              className="inline-flex max-w-[55%] items-center gap-1.5 truncate rounded-full bg-white px-3.5 py-2 text-sm font-extrabold text-ink shadow-sm ring-1 ring-border"
            >
              <span aria-hidden>📍</span>
              <span className="truncate">{locationChipLabel(location)}</span>
            </button>
          </header>

          {filtersOpen || !hasSearched ? (
            <FilterBar
              filters={filters}
              onChange={handleFiltersChange}
              loading={placesState.status === "loading"}
              canSearch
              onSearch={() => searchWithFilters(filters)}
            />
          ) : (
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-left text-sm font-bold text-ink ring-1 ring-border"
            >
              <span className="truncate">{filterSummary(filters)}</span>
              <span className="shrink-0 text-chilli">Change</span>
            </button>
          )}

          {hasSearched ? (
            <section className="space-y-4">
              {placesState.status === "loading" ? (
                <div className="flex flex-col items-center gap-2 rounded-3xl bg-white px-4 py-8 text-center ring-1 ring-border">
                  <div className="puff-wobble">
                    <Puffy mood="happy" className="h-24 w-24" />
                  </div>
                  <p className="font-extrabold text-ink-muted">Scouting nearby spots…</p>
                </div>
              ) : placesState.status === "error" ? (
                <div className="flex flex-col items-center gap-2 rounded-3xl bg-white px-4 py-8 text-center ring-1 ring-border">
                  <Puffy mood="sad" className="h-24 w-24" />
                  <p className="font-extrabold text-ink">
                    {placesState.message ?? "Couldn’t load spots. Try again."}
                  </p>
                </div>
              ) : placesState.source === "none" ? (
                <div className="flex flex-col items-center gap-2 rounded-3xl bg-white px-4 py-8 text-center ring-1 ring-border">
                  <Puffy mood="sad" className="h-24 w-24" />
                  <p className="font-extrabold text-ink">
                    {placesState.message ?? "Spot search is taking a break. Try again later."}
                  </p>
                </div>
              ) : poolRecovery?.variant === "empty" ? (
                <div className="space-y-3">
                  <Puffy mood="sad" className="h-24 w-24" />
                  <EmptySpotsPanel
                    ui={poolRecovery}
                    onWidenReach={() => handleRecovery("widen-reach")}
                    onAnyCuisine={() => handleRecovery("any-cuisine")}
                  />
                </div>
              ) : poolRecovery?.variant === "single" && !winner ? (
                <SingleSpotPanel
                  ui={poolRecovery}
                  onTakeSpot={handleTakeOnlySpot}
                  onWidenReach={() => handleRecovery("widen-reach")}
                />
              ) : candidates.length >= MIN_WHEEL_CANDIDATES ? (
                <>
                  <p className="text-center text-sm font-bold text-ink-muted">
                    {pool.length} spots nearby · {candidates.length} on the wheel
                  </p>
                  <SpinWheel
                    candidates={candidates}
                    spinning={spinning}
                    spinId={spinId}
                    targetIndex={targetIndex}
                    onSpinRequest={handleSpinRequest}
                    onSpinEnd={handleSpinEnd}
                  />
                  {pool.length === 2 && searchRequest ? (
                    <TwoSpotHint
                      canWidenReach={!spinning && nextWiderReach(searchRequest.filters) !== null}
                      onWidenReach={() => handleRecovery("widen-reach")}
                    />
                  ) : null}
                </>
              ) : null}
            </section>
          ) : (
            <p className="text-center text-sm font-semibold text-ink-muted">
              Tap <span className="text-ink">Find spots</span>, then spin.
            </p>
          )}
        </>
      )}

      {winner ? (
        <SpotSheet
          restaurant={winner}
          walkLabel={walkLabel}
          saved={savedWinner}
          onSave={() => setFavOpen(true)}
          onSpinAgain={handleSpinAgain}
          onClose={() => setWinner(null)}
        />
      ) : null}

      {winner && favOpen ? (
        <FavouriteSheet
          spot={winner}
          existing={savedWinner}
          onClose={() => setFavOpen(false)}
          onDone={() => {
            setFavOpen(false);
            showToast(savedWinner ? "Updated" : "Saved to your spots");
          }}
          onRemove={
            savedWinner
              ? () => {
                  removeSaved(savedWinner.id);
                  setFavOpen(false);
                  showToast("Removed from your spots");
                }
              : undefined
          }
        />
      ) : null}

      {toast ? (
        <p
          role="status"
          className="fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-white shadow-lg"
        >
          {toast}
        </p>
      ) : null}
    </div>
  );
}
