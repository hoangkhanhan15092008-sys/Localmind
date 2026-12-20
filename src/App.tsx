import { useCallback, useEffect, useState } from 'react';
import { FeedbackView } from './components/FeedbackView';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { MapView } from './components/MapView';
import { PlaceModal } from './components/PlaceModal';
import { PlacesView } from './components/PlacesView';
import { PlannerView } from './components/PlannerView';
import { SavedView } from './components/SavedView';
import { HUE_PLACES, QUICK_PROMPT_CHIPS } from './data/places';
import type {
  BudgetLevel,
  ItineraryStop,
  NavTab,
  ParsedIntent,
  Place,
  PlaceCategory,
  PlaceReview,
  ReviewMediaItem,
  SavedItinerary,
  SiteFeedback,
  SiteFeedbackTopic,
} from './types';
import { deleteReviewMediaBlobs } from './utils/mediaStorage';
import {
  estimatePlaceCostVnd,
  generateItinerary,
  parseVietnameseIntent,
} from './utils/planner';
import {
  buildPlaceReviewRecord,
  buildSiteFeedbackRecord,
} from './utils/reviews';
import {
  loadFavorites,
  loadSavedItineraries,
  loadSiteFeedbacks,
  loadUserReviews,
  saveFavorites,
  saveItineraries,
  saveSiteFeedbacks,
  saveUserReviews,
} from './utils/storage';

const DEFAULT_QUERY = QUICK_PROMPT_CHIPS[0];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavorites());
  const [userReviews, setUserReviews] = useState<PlaceReview[]>(() => loadUserReviews());
  const [siteFeedbacks, setSiteFeedbacks] = useState<SiteFeedback[]>(() => loadSiteFeedbacks());
  const [savedItineraries, setSavedItineraries] = useState<SavedItinerary[]>(() =>
    loadSavedItineraries().map((item) => ({
      ...item,
      intent: {
        ...item.intent,
        days: item.intent?.days ?? 1,
        nights:
          item.intent?.nights ??
          ((item.stops ?? []).some((s) => s.place.category === 'stay') ? 1 : 0),
        budgetVnd: item.intent?.budgetVnd ?? null,
        budgetLevel: item.intent?.budgetLevel ?? 'any',
        budgetLabel: item.intent?.budgetLabel ?? 'Linh hoạt',
      },
      stops: (item.stops ?? []).map((s) => ({
        ...s,
        estimatedCostVnd:
          typeof s.estimatedCostVnd === 'number'
            ? s.estimatedCostVnd
            : estimatePlaceCostVnd(s.place),
      })),
    }))
  );

  // Places view filters
  const [selectedCategory, setSelectedCategory] = useState<'all' | PlaceCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal & map focus
  const [modalPlace, setModalPlace] = useState<Place | null>(null);
  const [focusedMapPlace, setFocusedMapPlace] = useState<Place | null>(null);

  // AI Planner state
  const [plannerQuery, setPlannerQuery] = useState(DEFAULT_QUERY);
  const [variationSeed, setVariationSeed] = useState(0);
  const [intent, setIntent] = useState<ParsedIntent>(() =>
    parseVietnameseIntent(DEFAULT_QUERY)
  );
  const [itineraryStops, setItineraryStops] = useState<ItineraryStop[]>(() =>
    generateItinerary(HUE_PLACES, parseVietnameseIntent(DEFAULT_QUERY), 0)
  );
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  // Persist user data to localStorage
  useEffect(() => {
    saveFavorites(favoriteIds);
  }, [favoriteIds]);

  useEffect(() => {
    saveItineraries(savedItineraries);
  }, [savedItineraries]);

  useEffect(() => {
    saveUserReviews(userReviews);
  }, [userReviews]);

  useEffect(() => {
    saveSiteFeedbacks(siteFeedbacks);
  }, [siteFeedbacks]);

  // Clear save notice after a moment
  useEffect(() => {
    if (!saveMessage) return;
    const timer = window.setTimeout(() => setSaveMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [saveMessage]);

  const navigate = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleFavorite = useCallback((placeId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(placeId) ? prev.filter((id) => id !== placeId) : [...prev, placeId]
    );
  }, []);

  const handleGenerateItinerary = useCallback((rawQuery: string) => {
    const clean = rawQuery.trim() || DEFAULT_QUERY;
    setPlannerQuery(clean);
    setVariationSeed(0);
    const nextIntent = parseVietnameseIntent(clean);
    setIntent(nextIntent);
    setItineraryStops(generateItinerary(HUE_PLACES, nextIntent, 0));
    setSaveMessage(null);
  }, []);

  const handlePromptFromHome = useCallback(
    (rawQuery: string) => {
      handleGenerateItinerary(rawQuery);
      navigate('planner');
    },
    [handleGenerateItinerary, navigate]
  );

  const handleSwapSuggestions = useCallback(() => {
    setVariationSeed((prevSeed) => {
      const nextSeed = prevSeed + 1;
      setItineraryStops(generateItinerary(HUE_PLACES, intent, nextSeed));
      return nextSeed;
    });
  }, [intent]);

  const handleUpdateCounts = useCallback(
    (next: { foodCount?: number; tourismCount?: number; stayCount?: number }) => {
      const nextStayCount = next.stayCount ?? intent.stayCount;
      const nextNights =
        next.stayCount !== undefined
          ? nextStayCount === 0
            ? 0
            : Math.max(1, intent.nights)
          : intent.nights;
      const updatedIntent = parseVietnameseIntent(plannerQuery, {
        days: intent.days,
        nights: nextNights,
        foodCount: next.foodCount ?? intent.foodCount,
        tourismCount: next.tourismCount ?? intent.tourismCount,
        stayCount: nextStayCount,
        budgetVnd: intent.budgetVnd,
        budgetLevel: intent.budgetLevel,
      });
      setIntent(updatedIntent);
      setItineraryStops(generateItinerary(HUE_PLACES, updatedIntent, variationSeed));
    },
    [
      plannerQuery,
      intent.days,
      intent.nights,
      intent.foodCount,
      intent.tourismCount,
      intent.stayCount,
      intent.budgetVnd,
      intent.budgetLevel,
      variationSeed,
    ]
  );

  const handleUpdateDuration = useCallback(
    (next: { days: number; nights: number }) => {
      const nextDays = Math.max(1, Math.min(7, next.days));
      const nextNights = Math.max(0, Math.min(6, next.nights));
      const nextStayCount = nextNights === 0 ? 0 : Math.max(1, intent.stayCount);
      const updatedIntent = parseVietnameseIntent(plannerQuery, {
        days: nextDays,
        nights: nextNights,
        foodCount: intent.foodCount,
        tourismCount: intent.tourismCount,
        stayCount: nextStayCount,
        budgetVnd: intent.budgetVnd,
        budgetLevel: intent.budgetLevel,
      });
      setIntent(updatedIntent);
      setItineraryStops(generateItinerary(HUE_PLACES, updatedIntent, variationSeed));
    },
    [
      plannerQuery,
      intent.foodCount,
      intent.tourismCount,
      intent.stayCount,
      intent.budgetVnd,
      intent.budgetLevel,
      variationSeed,
    ]
  );

  const handleUpdateBudget = useCallback(
    (next: { budgetVnd: number | null; budgetLevel: BudgetLevel }) => {
      const updatedIntent = parseVietnameseIntent(plannerQuery, {
        days: intent.days,
        nights: intent.nights,
        foodCount: intent.foodCount,
        tourismCount: intent.tourismCount,
        stayCount: intent.stayCount,
        budgetVnd: next.budgetVnd,
        budgetLevel: next.budgetLevel,
      });
      setIntent(updatedIntent);
      setItineraryStops(generateItinerary(HUE_PLACES, updatedIntent, variationSeed));
    },
    [
      plannerQuery,
      intent.days,
      intent.nights,
      intent.foodCount,
      intent.tourismCount,
      intent.stayCount,
      variationSeed,
    ]
  );

  const handleSaveItinerary = useCallback(() => {
    if (itineraryStops.length === 0) return;
    const now = new Date();
    const formattedDate = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;
    const durationPrefix =
      intent.nights > 0 ? `${intent.days}N${intent.nights}Đ` : `${intent.days} ngày`;
    const baseQuery = plannerQuery.replace(/^\d+\s*ngày(?:\s*\d+\s*đêm)?\s*/i, '').trim() || plannerQuery;
    const rawTitle = `${durationPrefix} · ${baseQuery}`;
    const shortTitle =
      rawTitle.length > 56 ? `${rawTitle.slice(0, 56).trim()}...` : rawTitle;

    const record: SavedItinerary = {
      id: `itinerary-${Date.now()}`,
      title: shortTitle,
      query: plannerQuery,
      createdAt: formattedDate,
      intent,
      stops: itineraryStops,
    };
    setSavedItineraries((prev) => [record, ...prev]);
    setSaveMessage('Đã lưu lịch trình vào trình duyệt (xem tại mục Đã lưu).');
  }, [plannerQuery, intent, itineraryStops]);

  const handleLoadItinerary = useCallback(
    (item: SavedItinerary) => {
      setPlannerQuery(item.query);
      setIntent(item.intent);
      setItineraryStops(item.stops);
      navigate('planner');
    },
    [navigate]
  );

  const handleDeleteItinerary = useCallback((id: string) => {
    setSavedItineraries((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleBrowseCategory = useCallback(
    (cat: PlaceCategory) => {
      setSelectedCategory(cat);
      setSearchQuery('');
      navigate('places');
    },
    [navigate]
  );

  const handleSearchFromHome = useCallback(
    (cat: 'all' | PlaceCategory, query: string) => {
      setSelectedCategory(cat);
      setSearchQuery(query);
      navigate('places');
    },
    [navigate]
  );

  const handleViewOnMap = useCallback(
    (place: Place) => {
      setFocusedMapPlace(place);
      navigate('map');
    },
    [navigate]
  );

  const handlePlanWithPlace = useCallback(
    (place: Place) => {
      const nextQuery = `1 ngày ghé ${place.name} và khám phá ẩm thực, di sản Huế gần trung tâm`;
      handleGenerateItinerary(nextQuery);
      navigate('planner');
    },
    [handleGenerateItinerary, navigate]
  );

  const handleAddReview = useCallback(
    (
      placeId: string,
      author: string,
      rating: number,
      comment: string,
      media?: ReviewMediaItem[]
    ) => {
      const nextReview = buildPlaceReviewRecord(
        placeId,
        author,
        rating,
        comment,
        new Date(),
        media
      );
      setUserReviews((prev) => [nextReview, ...prev]);
    },
    []
  );

  const handleDeleteReview = useCallback((reviewId: string) => {
    setUserReviews((prev) => {
      const target = prev.find((item) => item.id === reviewId);
      if (target?.media && target.media.length > 0) {
        void deleteReviewMediaBlobs(target.media.map((m) => m.id));
      }
      return prev.filter((item) => item.id !== reviewId);
    });
  }, []);

  const handleSubmitFeedback = useCallback(
    (input: { topic: SiteFeedbackTopic; rating: number; author: string; message: string }) => {
      const record = buildSiteFeedbackRecord(
        input.topic,
        input.rating,
        input.author,
        input.message
      );
      setSiteFeedbacks((prev) => [record, ...prev]);
    },
    []
  );

  const handleDeleteFeedback = useCallback((id: string) => {
    setSiteFeedbacks((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const totalSavedCount = favoriteIds.length + savedItineraries.length;

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F3EB] text-[#252320]">
      <Header activeTab={activeTab} savedCount={totalSavedCount} onNavigate={navigate} />

      <main id="main-content" className="flex-1">
        {activeTab === 'home' && (
          <HomeView
            favoriteIds={favoriteIds}
            userReviews={userReviews}
            onSubmitPrompt={handlePromptFromHome}
            onSearchPlaces={handleSearchFromHome}
            onNavigate={navigate}
            onBrowseCategory={handleBrowseCategory}
            onToggleFavorite={handleToggleFavorite}
            onSelectPlace={setModalPlace}
            onViewOnMap={handleViewOnMap}
          />
        )}

        {activeTab === 'planner' && (
          <PlannerView
            query={plannerQuery}
            intent={intent}
            stops={itineraryStops}
            favoriteIds={favoriteIds}
            userReviews={userReviews}
            saveMessage={saveMessage}
            onQueryChange={setPlannerQuery}
            onGenerate={handleGenerateItinerary}
            onSwapSuggestions={handleSwapSuggestions}
            onUpdateCounts={handleUpdateCounts}
            onUpdateDuration={handleUpdateDuration}
            onUpdateBudget={handleUpdateBudget}
            onSaveItinerary={handleSaveItinerary}
            onOpenRouteOnMap={() => {
              setFocusedMapPlace(null);
              navigate('map');
            }}
            onOpenSearch={() => navigate('places')}
            onToggleFavorite={handleToggleFavorite}
            onSelectPlace={setModalPlace}
          />
        )}

        {activeTab === 'map' && (
          <MapView
            itineraryStops={itineraryStops}
            favoriteIds={favoriteIds}
            userReviews={userReviews}
            focusedPlace={focusedMapPlace}
            onFocusPlace={setFocusedMapPlace}
            onToggleFavorite={handleToggleFavorite}
            onSelectPlace={setModalPlace}
          />
        )}

        {activeTab === 'places' && (
          <PlacesView
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            favoriteIds={favoriteIds}
            userReviews={userReviews}
            onCategoryChange={setSelectedCategory}
            onSearchChange={setSearchQuery}
            onToggleFavorite={handleToggleFavorite}
            onSelectPlace={setModalPlace}
            onViewOnMap={handleViewOnMap}
            onNavigate={navigate}
          />
        )}

        {activeTab === 'saved' && (
          <SavedView
            favoriteIds={favoriteIds}
            savedItineraries={savedItineraries}
            userReviews={userReviews}
            onToggleFavorite={handleToggleFavorite}
            onSelectPlace={setModalPlace}
            onViewOnMap={handleViewOnMap}
            onLoadItinerary={handleLoadItinerary}
            onDeleteItinerary={handleDeleteItinerary}
            onNavigate={navigate}
          />
        )}

        {activeTab === 'feedback' && (
          <FeedbackView
            feedbacks={siteFeedbacks}
            onSubmitFeedback={handleSubmitFeedback}
            onDeleteFeedback={handleDeleteFeedback}
          />
        )}
      </main>

      <Footer onNavigate={navigate} />

      <PlaceModal
        place={modalPlace}
        isFavorite={modalPlace ? favoriteIds.includes(modalPlace.id) : false}
        userReviews={userReviews}
        onAddReview={handleAddReview}
        onDeleteReview={handleDeleteReview}
        onClose={() => setModalPlace(null)}
        onToggleFavorite={handleToggleFavorite}
        onShowOnMap={handleViewOnMap}
        onPlanWithPlace={handlePlanWithPlace}
      />
    </div>
  );
}
