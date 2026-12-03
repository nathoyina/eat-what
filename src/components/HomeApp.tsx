"use client";

import { CardTable } from "@/components/CardTable";
import { SpotSheet } from "@/components/SpotSheet";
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
import { quietChipIdle } from "@/lib/quiet-ui";
import {
  MIN_WHEEL_CANDIDATES,
  SINGLE_SPOT_HEADING,
  WIDEN_REACH_LABEL,
  applyRecoveryAction,
  nextWiderReach,
  recoveryUi,
  type RecoveryAction,
} from "@/lib/shortlist";
import { trackSpinStarted } from "@/lib/analytics";
import { discardDrawCard, pickSpinDraw, SPIN_DRAW_COUNT } from "@/lib/spin-draw";
import { pickSpinWinner } from "@/lib/spin-reel";
import { isCardSpin } from "@/lib/spin-version";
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
  const [handKey, setHandKey] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "spinning" | "revealed">("idle");
  const [visible, setVisible] = useState<Restaurant[]>([]);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [lastShownIds, setLastShownIds] = useState<string[]>([]);
  const savedIds = useSavedIdSet();
  const cardsMode = isCardSpin();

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

  if (cardsMode && handKey !== poolKey) {
    setHandKey(poolKey);
    setOpenedId(null);
    setSpinning(false);
    if (pool.length > 0 && pool.length < SPIN_DRAW_COUNT) {
      setPhase("revealed");
      setVisible(pool);
      setLastShownIds(pool.map((spot) => spot.id));
    } else {
      setPhase("idle");
      setVisible([]);
      setLastShownIds([]);
    }
  }

  const poolRecovery = useMemo(() => {
    if (!searchRequest) return null;
    return recoveryUi({ count: pool.length, filters: searchRequest.filters });
  }, [searchRequest, pool.length]);

  const resetHand = () => {
    setHandKey(null);
    setOpenedId(null);
    setPhase("idle");
    setVisible([]);
    setLastShownIds([]);
  };

  const clearResults = () => {
    setSearchRequest(null);
    setWinner(null);
    setTargetIndex(null);
    setSpinning(false);
    setReshuffle((n) => n + 1);
    resetHand();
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
    resetHand();
  };

  const handleFindSpots = () => {
    searchWithFilters(filters);
  };

  const handleTakeOnlySpot = () => {
    if (pool.length !== 1 || spinning) return;
    const only = pool[0];
    if (!only) return;
    setWinner(only);
    setTargetIndex(null);
    setSpinning(false);
    if (cardsMode) {
      setVisible([only]);
      setOpenedId(only.id);
      setPhase("revealed");
    }
  };

  const handleRecovery = (action: RecoveryAction) => {
    if (!searchRequest || spinning) return;
    const next = applyRecoveryAction(filters, action);
    if (next === filters) return;
    searchWithFilters(next);
  };

  const handleSpinRequest = () => {
    if (spinning) return;
    if (cardsMode) {
      if (pool.length < 1) return;
      const next = pickSpinDraw(pool, { excludeIds: lastShownIds });
      if (next.length === 0) return;
      trackSpinStarted("cards_v2");
      setVisible(next);
      setOpenedId(null);
      setLastShownIds(next.map((spot) => spot.id));
      setWinner(null);
      setSpinId((id) => id + 1);
      setPhase("spinning");
      setSpinning(true);
      return;
    }
    if (candidates.length < MIN_WHEEL_CANDIDATES) return;
    const pick = pickSpinWinner(candidates, { excludeId: winner?.id ?? null });
    if (!pick) return;
    trackSpinStarted("wheel_v1");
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

  const handleCardsReveal = useCallback(() => {
    setSpinning(false);
    setPhase("revealed");
  }, []);

  const handleDiscard = (id: string) => {
    setVisible((current) => discardDrawCard(current, id));
    setOpenedId((current) => (current === id ? null : current));
  };

  const detail = cardsMode
    ? (visible.find((spot) => spot.id === openedId) ?? null)
    : winner;

  const handleSave = () => {
    if (!detail) return;
    saveSpot({
      id: detail.id,
      placeId: detail.placeId,
      name: detail.name,
      cuisine: detail.cuisine,
      priceLevel: detail.priceLevel,
      priceRangeText: detail.priceRangeText,
      address: detail.address,
      googleMapsQuery: detail.googleMapsQuery,
      googleMapsUri: detail.googleMapsUri,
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
                    <h2 className="text-lg font-semibold text-ink">
                      {cardsMode ? "Let the puff pick" : "Spin it"}
                    </h2>
                    <p className="mt-1 text-sm text-ink-muted">
                      {cardsMode
                        ? "Checking Google Maps. The names stay hidden until the shuffle."
                        : "Full names on a vertical reel — open any winner in Google Maps."}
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
              ) : cardsMode && pool.length >= 1 ? (
                <>
                  <CardTable
                    phase={phase}
                    poolCount={pool.length}
                    cards={visible}
                    walkById={Object.fromEntries(
                      visible.map((spot) => [
                        spot.id,
                        walkLabelFromOrigin(
                          originFromLocation(location, areas),
                          spot,
                        ),
                      ]),
                    )}
                    openedId={openedId}
                    spinId={spinId}
                    canWiden={
                      searchRequest != null &&
                      nextWiderReach(searchRequest.filters) !== null
                    }
                    onSpin={handleSpinRequest}
                    onReveal={handleCardsReveal}
                    onOpen={setOpenedId}
                    onDiscard={handleDiscard}
                    onWidenReach={() => handleRecovery("widen-reach")}
                  />
                  {visible.length > 0 && pool.length === 2 && searchRequest ? (
                    <TwoSpotHint
                      canWidenReach={
                        !spinning &&
                        nextWiderReach(searchRequest.filters) !== null
                      }
                      onWidenReach={() => handleRecovery("widen-reach")}
                    />
                  ) : null}
                  {visible.length > 0 && pool.length === 1 && searchRequest ? (
                    <div className="flex flex-col items-center gap-3 pt-1 text-center">
                      <p className="text-sm text-ink-muted">{SINGLE_SPOT_HEADING}</p>
                      <button
                        type="button"
                        onClick={() => handleRecovery("widen-reach")}
                        disabled={nextWiderReach(searchRequest.filters) === null}
                        className={`${quietChipIdle} disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        {WIDEN_REACH_LABEL}
                      </button>
                    </div>
                  ) : null}
                </>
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

          {cardsMode && detail && phase === "revealed" ? (
            <SpotSheet
              restaurant={detail}
              walkLabel={walkLabelFromOrigin(
                originFromLocation(location, areas),
                detail,
              )}
              saved={savedIds.has(detail.id)}
              onSave={handleSave}
              onClose={() => setOpenedId(null)}
            />
          ) : null}

          {!cardsMode && detail ? (
            <ResultCard
              restaurant={detail}
              walkLabel={walkLabelFromOrigin(
                originFromLocation(location, areas),
                detail,
              )}
              saved={savedIds.has(detail.id)}
              onSave={handleSave}
              onSpinAgain={pool.length >= 2 ? handleSpinRequest : undefined}
            />
          ) : null}
        </>
      )}

    </div>
  );
}
