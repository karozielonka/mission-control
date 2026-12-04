import { useCallback, useEffect, useState } from "react";
import { useContextStore } from "@/stores/context-store";
import { WATCHED_REPOS } from "@dashboard/shared";
import { AUTO_REFRESH_MS, REFOCUS_REFRESH_MS } from "@/lib/constants";
import { Header } from "./sections/header";
import { LiveAlerts } from "./sections/live-alerts";
import { NextActions } from "./sections/next-actions";
import { SuggestionsPanel } from "./sections/suggestions-panel";
import { NowWorkingOn } from "./sections/now-working-on";
import { PullRequestsPanel } from "./sections/pull-requests-panel";
import { ReviewsPanel } from "./sections/reviews-panel";
import { TestingPanel } from "./sections/testing-panel";

export function HomeView() {
  const fetchAll = useContextStore(({fetchAll}) => fetchAll);
  const [lastRefresh, setLastRefresh] = useState<Date>(() => new Date());
  const [refreshing, setRefreshing] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    fetchAll([...WATCHED_REPOS]);
  }, [fetchAll]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAll([...WATCHED_REPOS]);
    setLastRefresh(new Date());
    setRefreshing(false);
  }, [fetchAll]);

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void handleRefresh();
    }, AUTO_REFRESH_MS);
    return () => clearInterval(id);
  }, [handleRefresh]);

  useEffect(() => {
    const onVisible = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastRefresh.getTime() > REFOCUS_REFRESH_MS
      ) {
        void handleRefresh();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [handleRefresh, lastRefresh]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden h-screen bg-background text-foreground">
      <div className="flex-1 flex flex-col px-8 py-4 gap-3 max-w-[1600px] mx-auto w-full min-h-0">
        <Header
          lastRefresh={lastRefresh}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onSuggestNext={() => setShowSuggestions(true)}
        />

        <LiveAlerts />

        <NextActions />

        {showSuggestions && <SuggestionsPanel onClose={() => setShowSuggestions(false)} />}

        <NowWorkingOn />

        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 flex-1 min-h-0">
          <PullRequestsPanel />
          <ReviewsPanel />
          <TestingPanel />
        </div>
      </div>
    </div>
  );
}
