const API_BASE = typeof window !== "undefined"
  ? (process.env.NEXT_PUBLIC_API_URL || "")
  : (process.env.BACKEND_INTERNAL_URL || process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001");

export async function fetchTopMetrics(geoId?: string, city?: string) {
  const params = new URLSearchParams();
  if (geoId && geoId !== "all") params.set("geo_id", geoId);
  if (city) params.set("city", city);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/api/analytics${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch top metrics");
  return res.json();
}

export async function fetchAuditLogs() {
  const res = await fetch(`${API_BASE}/api/analytics/audit`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch audit logs");
  return res.json();
}

export async function fetchBatches(status?: string, geoId?: string, city?: string) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (geoId && geoId !== "all") params.set("geo_id", geoId);
  if (city) params.set("city", city);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const url = `${API_BASE}/api/surplus${qs}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch batches");
  return res.json();
}

export async function fetchBatch(batchId: string) {
  const res = await fetch(`${API_BASE}/api/surplus/${batchId}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch batch detail");
  return res.json();
}

export async function extractSurplus(text: string, languageHint = "auto") {
  const res = await fetch(`${API_BASE}/api/ai/extract`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language_hint: languageHint }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Extraction failed" }));
    throw new Error(err.detail || "Extraction failed");
  }
  return res.json();
}

export async function estimateVision(hint = "Indian Banquet") {
  const res = await fetch(`${API_BASE}/api/ai/vision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dish_category_hint: hint }),
  });
  if (!res.ok) throw new Error("Computer vision estimation failed");
  return res.json();
}

export async function confirmSurplus(payload: any) {
  const res = await fetch(`${API_BASE}/api/surplus/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to confirm surplus batch");
  return res.json();
}

export async function quickReportSurplus(payload: any) {
  const res = await fetch(`${API_BASE}/api/surplus/quick`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to submit quick report");
  return res.json();
}

export async function forecastPrediction(payload: any) {
  const res = await fetch(`${API_BASE}/api/prediction/forecast`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Surplus prediction calculation failed");
  return res.json();
}

export async function fetchMatches(batchId: string) {
  const res = await fetch(`${API_BASE}/api/matching/${batchId}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to calculate matches");
  return res.json();
}

export async function executeAllocation(batchId: string, allocations: { receiver_id: string; meals: number }[]) {
  const res = await fetch(`${API_BASE}/api/matching/allocate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ batch_id: batchId, allocations }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Allocation failed" }));
    throw new Error(err.detail || "Allocation failed");
  }
  return res.json();
}

export async function createDispatch(batchId: string, volunteerId = "vol-01", deliveryMode = "PLATFORM_DELIVERY") {
  const res = await fetch(`${API_BASE}/api/dispatch`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      batch_id: batchId,
      volunteer_id: volunteerId,
      delivery_mode: deliveryMode,
    }),
  });
  if (!res.ok) throw new Error("Failed to create dispatch");
  return res.json();
}

export async function fetchDispatches() {
  const res = await fetch(`${API_BASE}/api/dispatch`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch dispatches");
  return res.json();
}

export async function fetchFleet() {
  const res = await fetch(`${API_BASE}/api/dispatch/fleet`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch courier fleet");
  return res.json();
}

export async function fetchDispatch(id: string) {
  const res = await fetch(`${API_BASE}/api/dispatch/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch dispatch");
  return res.json();
}

export async function updateDispatchAction(id: string, action: string, notes?: string) {
  const res = await fetch(`${API_BASE}/api/dispatch/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, notes }),
  });
  if (!res.ok) throw new Error(`Failed to update dispatch: ${action}`);
  return res.json();
}

export async function fetchPassportsList(limit = 100) {
  const res = await fetch(`${API_BASE}/api/food-passport?limit=${limit}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch food passports list");
  return res.json();
}

export async function fetchPassport(token: string) {
  const res = await fetch(`${API_BASE}/api/food-passport/${token}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch food passport");
  return res.json();
}

export async function scanPassportQR(token: string, scanType: string, scannedBy = "Volunteer Rahul") {
  const res = await fetch(`${API_BASE}/api/food-passport/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token,
      scan_type: scanType,
      scanned_by: scannedBy,
      latitude: 28.5684,
      longitude: 77.2215,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Scan failed" }));
    throw new Error(err.message || "Scan failed");
  }
  return res.json();
}

export async function fetchIoTTelemetry(batchId: string) {
  const res = await fetch(`${API_BASE}/api/iot/${batchId}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch IoT telemetry");
  return res.json();
}

export async function runRescueDemo() {
  const res = await fetch(`${API_BASE}/api/demo/run`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to execute rescue demo");
  return res.json();
}

export async function resetDemo() {
  const res = await fetch(`${API_BASE}/api/demo/reset`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to reset demo");
  return res.json();
}

export async function loginUser(email: string, role?: string) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, role }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Login failed" }));
    throw new Error(err.detail || "Authentication failed");
  }
  return res.json();
}

export async function sendChatMessage(
  message: string,
  contextBatchId = "AA-2026-00081",
  options?: { apiKey?: string; provider?: string; modelName?: string; signal?: AbortSignal; language?: string }
) {
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: options?.signal,
    body: JSON.stringify({
      message,
      context_batch_id: contextBatchId,
      api_key: options?.apiKey,
      provider: options?.provider || "ollama",
      model_name: options?.modelName || "apna-aahar-ai",
      language: options?.language || "en",
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ reply: "Error contacting AaharBot" }));
    throw new Error(err.reply || "Chat message failed");
  }
  return res.json();
}

export async function testChatbotKeyConnection(payload: { apiKey: string; provider: string; modelName?: string }) {
  const res = await fetch(`${API_BASE}/api/chat/test-connection`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: payload.apiKey,
      provider: payload.provider,
      model_name: payload.modelName || "llama-3.1-8b-instant",
    }),
  });
  if (!res.ok) throw new Error("Connection test request failed");
  return res.json();
}

export async function fetchChatbotModels() {
  const res = await fetch(`${API_BASE}/api/chat/models`);
  if (!res.ok) throw new Error("Failed to fetch AI models");
  return res.json();
}

export async function fetchReceivers() {
  const res = await fetch(`${API_BASE}/api/receivers`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch receivers");
  return res.json();
}

export async function updateReceiverDemand(receiverId: string, payload: any) {
  const res = await fetch(`${API_BASE}/api/receivers/${receiverId}/demand`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to update receiver demand");
  return res.json();
}

export async function fetchReceiverInbound(receiverId: string) {
  const res = await fetch(`${API_BASE}/api/receivers/${receiverId}/inbound`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch inbound rescues");
  return res.json();
}

export async function fetchEvents() {
  const res = await fetch(`${API_BASE}/api/events`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch events");
  return res.json();
}

export async function createEvent(payload: any) {
  const res = await fetch(`${API_BASE}/api/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create event");
  return res.json();
}

export async function fetchEventVenues() {
  const res = await fetch(`${API_BASE}/api/events/venues`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch event venues");
  return res.json();
}

export async function fetchWeddingClusters() {
  const res = await fetch(`${API_BASE}/api/clusters/weddings`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch wedding clusters");
  return res.json();
}

export async function trigger5KmBroadcast(eventId = "evt-2026-wedding", surplusMeals = 100) {
  const res = await fetch(`${API_BASE}/api/clusters/broadcast-5km`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ event_id: eventId, surplus_meals: surplusMeals }),
  });
  if (!res.ok) throw new Error("Failed to trigger 5km broadcast");
  return res.json();
}

export async function calculateChainedAllocation(payload: any) {
  const res = await fetch(`${API_BASE}/api/clusters/chained-allocation`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to calculate chained allocation");
  return res.json();
}

export async function fetchIntegrationsStatus() {
  const res = await fetch(`${API_BASE}/api/integrations/status`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch integrations status");
  return res.json();
}

export async function simulateWhatsAppInbound(payload: any) {
  const res = await fetch(`${API_BASE}/api/integrations/whatsapp/webhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("WhatsApp simulation failed");
  return res.json();
}

export async function quickRescueViaWhatsApp(payload: {
  message_text: string;
  sender_phone?: string;
  sender_name?: string;
  portion_grams?: number;
  channel_type?: "TEXT" | "VOICE_NOTE" | "PHONE_CALL";
}) {
  const res = await fetch(`${API_BASE}/api/integrations/whatsapp/quick-rescue`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("WhatsApp quick rescue failed");
  return res.json();
}

export async function fetchSampleDataset(limit = 100) {
  const res = await fetch(`${API_BASE}/api/prediction/dataset?limit=${limit}`);
  if (!res.ok) throw new Error("Failed to load sample dataset");
  return res.json();
}

export async function fetchMlInsights() {
  const res = await fetch(`${API_BASE}/api/prediction/ml-insights`);
  if (!res.ok) throw new Error("Failed to load ML insights");
  return res.json();
}

export async function retrainMlModels() {
  const res = await fetch(`${API_BASE}/api/prediction/train`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Failed to trigger ML retraining");
  return res.json();
}

export async function broadcastTelegram(batchId = "AA-2026-00081") {
  const res = await fetch(`${API_BASE}/api/integrations/telegram/broadcast`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ batch_id: batchId }),
  });
  if (!res.ok) throw new Error("Telegram broadcast failed");
  return res.json();
}

export async function generateInstagramStory(batchId = "AA-2026-00081", donorName = "Grand Crystal Banquet", meals = 80) {
  const res = await fetch(`${API_BASE}/api/integrations/instagram/story`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ batch_id: batchId, donor_name: donorName, meals_rescued: meals }),
  });
  if (!res.ok) throw new Error("Instagram story generation failed");
  return res.json();
}

export async function triggerNgoVoiceCall(payload: {
  phone_number: string;
  ngo_name?: string;
  venue_name?: string;
  ring_tier?: number;
  distance_km?: number;
  next_target_ring?: string;
  surplus_meals?: number;
  claimed_meals_requested?: number;
  voice_input_transcript?: string;
  simulated_dtmf_choice?: string;
  language?: string;
}) {
  const res = await fetch(`${API_BASE}/api/clusters/trigger-voice-call`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Voice call trigger failed");
  return res.json();
}

export async function fetchTimeGatedCascade(payload: {
  event_id?: string;
  elapsed_minutes: number;
  surplus_meals?: number;
  accepted_in_active_ring?: boolean;
}) {
  const res = await fetch(`${API_BASE}/api/clusters/time-gated-cascade`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to fetch time-gated cascade state");
  return res.json();
}

export async function fetchCloudKitchensNetwork() {
  const res = await fetch(`${API_BASE}/api/restaurants/cloud-kitchens-network`);
  if (!res.ok) throw new Error("Failed to fetch cloud kitchens network");
  return res.json();
}

export async function poolMultiDonorSurplus(payload: any) {
  const res = await fetch(`${API_BASE}/api/restaurants/pool-donations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to execute multi-donor surplus pooling");
  return res.json();
}

export async function reportRestaurantSurplus(payload: any) {
  const res = await fetch(`${API_BASE}/api/restaurants/report-surplus`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to submit restaurant surplus");
  return res.json();
}

export async function fetchIoTDevices() {
  const res = await fetch(`${API_BASE}/api/iot/devices/all`);
  if (!res.ok) throw new Error("Failed to fetch IoT devices");
  return res.json();
}

export async function deployVenue(payload: any) {
  const res = await fetch(`${API_BASE}/api/events/deploy-venue`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to deploy venue");
  return res.json();
}

export async function fetchB2BInsights() {
  const res = await fetch(`${API_BASE}/api/analytics/b2b-insights`);
  if (!res.ok) throw new Error("Failed to fetch B2B business insights");
  return res.json();
}

// --- Computer Vision Freshness & Spoilage ---
export async function inspectFoodVision(payload: {
  image_base64?: string;
  sample_id?: string;
  food_hint?: string;
}) {
  const res = await fetch(`${API_BASE}/api/vision/inspect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Computer vision inspection failed");
  return res.json();
}

export async function fetchVisionSamples() {
  const res = await fetch(`${API_BASE}/api/vision/samples`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load vision sample benchmarks");
  return res.json();
}

export async function fetchVisionDatabaseItems() {
  const res = await fetch(`${API_BASE}/api/vision/database-items`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load vision database items");
  return res.json();
}

// --- Food Processing Unit (FPU) Operations ---
export async function fetchFpuDashboard() {
  const res = await fetch(`${API_BASE}/api/fpu/dashboard`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch FPU operational telemetry");
  return res.json();
}

export async function logFpuBatch(payload: {
  product_name: string;
  raw_material_input_kg: number;
  finished_output_kg: number;
}) {
  const res = await fetch(`${API_BASE}/api/fpu/batch-log`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to log FPU batch yield");
  return res.json();
}

// --- 4-Tier Circular Redistribution & Secondary Buyers ---
export async function fetchCircularMarketplace() {
  const res = await fetch(`${API_BASE}/api/circular/marketplace`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load circular marketplace listings");
  return res.json();
}

export async function claimCircularListing(payload: {
  listing_id: string;
  buyer_name: string;
  buyer_type: string;
}) {
  const res = await fetch(`${API_BASE}/api/circular/claim`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to claim circular listing");
  return res.json();
}

// --- AI Recipe & Procurement Planner ---
export async function calculateRecipeProcurement(payload: {
  menu_key: string;
  headcount: number;
  buffer_percentage?: number;
}) {
  const res = await fetch(`${API_BASE}/api/planner/calculate-procurement`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to calculate recipe procurement plan");
  return res.json();
}

export async function fetchStandardRecipes() {
  const res = await fetch(`${API_BASE}/api/planner/standard-recipes`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load standard recipe templates");
  return res.json();
}

// --- Multi-Drop Route Optimization (CVRPTW) ---
export async function optimizeMultiDropRoute(payload?: {
  vehicle_id?: string;
  capacity_meals?: number;
  include_secondary?: boolean;
  region?: string;
}) {
  const res = await fetch(`${API_BASE}/api/routing/optimize-multidrop`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {}),
  });
  if (!res.ok) throw new Error("Failed to optimize multi-drop route");
  return res.json();
}

// --- ESG, BRSR & Sustainability Compliance ---
export async function fetchEsgReport() {
  const res = await fetch(`${API_BASE}/api/esg/report`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch ESG compliance report");
  return res.json();
}

export function getEsgExportUrl() {
  return `${API_BASE}/api/esg/export-html`;
}

// --- Pan-Indian & Uttarakhand (Nainital & Haldwani) Geographic Data ---
export async function fetchGeoStates() {
  const res = await fetch(`${API_BASE}/api/geo/states`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch states");
  return res.json();
}

export async function fetchGeoCities(state?: string, district?: string) {
  const params = new URLSearchParams();
  if (state) params.set("state", state);
  if (district) params.set("district", district);
  const res = await fetch(`${API_BASE}/api/geo/cities?${params.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch cities");
  return res.json();
}

export async function fetchGeoOrganizations(city?: string, state?: string, type?: string) {
  const params = new URLSearchParams();
  if (city) params.set("city", city);
  if (state) params.set("state", state);
  if (type) params.set("type", type);
  const res = await fetch(`${API_BASE}/api/geo/organizations?${params.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch organizations");
  return res.json();
}

export async function fetchGeoBatches(city?: string, state?: string) {
  const params = new URLSearchParams();
  if (city) params.set("city", city);
  if (state) params.set("state", state);
  const res = await fetch(`${API_BASE}/api/geo/batches?${params.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch geo batches");
  return res.json();
}

export async function fetchGeoSummary() {
  const res = await fetch(`${API_BASE}/api/geo/summary`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch geo summary");
  return res.json();
}

export async function fetchGeoRegions() {
  const res = await fetch(`${API_BASE}/api/geo/regions`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch geo regions");
  return res.json();
}

export async function searchGeoLocations(q: string) {
  const res = await fetch(`${API_BASE}/api/geo/search?q=${encodeURIComponent(q)}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to search geo locations");
  return res.json();
}

export async function fetchOperationalMap(geoId?: string, city?: string, state?: string, zoom?: number) {
  const params = new URLSearchParams();
  if (geoId) params.set("geo_id", geoId);
  if (city) params.set("city", city);
  if (state) params.set("state", state);
  if (zoom !== undefined) params.set("zoom", zoom.toString());
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/api/geo/operational-map${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch operational map data");
  return res.json();
}

// ==================== MEAL PRODUCTION PLANNER API ====================

export async function fetchPlannerInstitutions() {
  const res = await fetch(`${API_BASE}/api/planner/institutions`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch institutions");
  return res.json();
}

export async function fetchPlannerServices() {
  const res = await fetch(`${API_BASE}/api/planner/services`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch meal services");
  return res.json();
}

export async function createPlannerService(service: { name: string; name_hi?: string; default_time: string; cutoff_time?: string }) {
  const res = await fetch(`${API_BASE}/api/planner/services`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(service),
  });
  if (!res.ok) throw new Error("Failed to create meal service");
  return res.json();
}

export async function fetchPlannerRecipes(q?: string) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/api/planner/recipes${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch recipes");
  return res.json();
}

export async function fetchPlannerMenus() {
  const res = await fetch(`${API_BASE}/api/planner/menus`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch menus");
  return res.json();
}

export async function fetchMealPlans(kitchen?: string, service_date?: string, meal_service?: string) {
  const params = new URLSearchParams();
  if (kitchen) params.set("kitchen", kitchen);
  if (service_date) params.set("service_date", service_date);
  if (meal_service) params.set("meal_service", meal_service);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_BASE}/api/planner/plans${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch meal plans");
  return res.json();
}

export async function fetchMealPlan(planId: string) {
  const res = await fetch(`${API_BASE}/api/planner/plans/${encodeURIComponent(planId)}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch meal plan");
  return res.json();
}

export async function saveMealPlan(payload: any) {
  const res = await fetch(`${API_BASE}/api/planner/plans`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Failed to save meal plan" }));
    throw new Error(err.detail || "Failed to save meal plan");
  }
  return res.json();
}

export async function recordMealPlanActuals(planId: string, payload: any) {
  const res = await fetch(`${API_BASE}/api/planner/plans/${encodeURIComponent(planId)}/actuals`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Failed to record actuals" }));
    throw new Error(err.detail || "Failed to record actuals");
  }
  return res.json();
}

export async function fetchPreparationSheet(planId: string) {
  const res = await fetch(`${API_BASE}/api/planner/plans/${encodeURIComponent(planId)}/sheet`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch kitchen preparation sheet");
  return res.json();
}

export async function fetchIvrCalls(limit = 20) {
  const res = await fetch(`${API_BASE}/api/ivr/calls?limit=${limit}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch IVR calls");
  return res.json();
}

export async function simulateIvrCall(payload: {
  caller_phone?: string;
  location: string;
  food_description: string;
  estimated_meals: number;
  language?: string;
}) {
  const res = await fetch(`${API_BASE}/api/ivr/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      caller_phone: payload.caller_phone || "+91 98765 43210",
      location: payload.location,
      food_description: payload.food_description,
      estimated_meals: payload.estimated_meals,
      language: payload.language || "hi",
    }),
  });
  if (!res.ok) throw new Error("Failed to simulate IVR call");
  return res.json();
}
