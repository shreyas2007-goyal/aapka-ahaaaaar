"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export type Language = "en" | "hi";

export interface Translations {
  // Global & Header
  brandTitle: string;
  brandTagline: string;
  b2bPlatform: string;
  switchRole: string;
  region: string;
  runDemo: string;
  rescuing: string;
  reset: string;
  adminCommandTower: string;
  donorPortal: string;
  receiverPortal: string;
  volunteerRoute: string;

  // Regions
  regionHaldwani: string;
  regionNainital: string;
  regionDelhi: string;
  regionAllIndia: string;

  // Executive Suites & Tabs
  tabOverview: string;
  tabRescueHub: string;
  tabIotQc: string;
  tabCircularHub: string;
  tabComplianceHub: string;
  tabChatbot: string;

  // Sub-tabs
  tabBatches: string;
  tabMatching: string;
  tabDispatch: string;
  tabCvrp: string;
  tabIot: string;
  tabVision: string;
  tabFpu: string;
  tabCircular: string;
  tabPlanner: string;
  tabEsg: string;
  tabReport: string;
  tabPrediction: string;
  tabEvents: string;
  tabPassport: string;
  tabReceivers: string;
  tabAnalytics: string;
  tabClusters: string;
  tabIntegrations: string;
  tabRestaurants: string;

  // Categorized Section Headers
  secExecutiveCommand: string;
  secForecastingPlanning: string;
  secQualityIot: string;
  secRedistributionLogistics: string;
  secGovernanceAudit: string;
  secAiCopilot: string;
  secDonorPortal: string;
  secReceiverPortal: string;
  secVolunteerPortal: string;
  problemStatementTitle: string;
  problemStatementSubtitle: string;
  problemStatementBadge: string;

  // Top Metrics
  metricRescuedToday: string;
  metricWasteAvoided: string;
  metricActiveRescues: string;
  metricCo2Offset: string;
  metricUnitsMeals: string;
  metricUnitsKg: string;

  // Report Surplus Screen
  aiIntakeTab: string;
  quickFormTab: string;
  oneMessageTitle: string;
  oneMessageSubtitle: string;
  llmHeuristicBadge: string;
  presetsTitle: string;
  presetHindi: string;
  presetHinglish: string;
  presetEnglish: string;
  surplusPlaceholder: string;
  voiceNoteBtn: string;
  trayPhotoBtn: string;
  analyzeSurplusBtn: string;
  analyzing: string;
  quickFormTitle: string;
  foodNameLabel: string;
  quantityLabel: string;
  readyNowLabel: string;
  venueNameLabel: string;
  safetyNotesLabel: string;
  submitSurplusBtn: string;

  // Floating Triggers
  whatsAppFloating: string;
  aaharBotFloating: string;

  // Operations Map
  operationalGeography: string;
  dataGovVerified: string;
  activeRescues: string;
  mealsInPipeline: string;
  urgentBatches: string;
  availableReceivers: string;
  activeRegionalRescue: string;
  donorVenue: string;
  surplusLabel: string;
  allocatedToLabel: string;
  assignedRunnerLabel: string;
  pickupWindowLabel: string;
  openBatchDetail: string;
  nationalOpenDataRegistry: string;
  projection: string;
  routeOptimized: string;

  // Batch Registry & RescueClock
  batchRegistryTitle: string;
  batchRegistrySubtitle: string;
  refreshRegistry: string;
  allBatchesHeader: string;
  batchIdLabel: string;
  donorOriginLabel: string;
  foodItemQuantityLabel: string;
  statusLabel: string;
  windowRemainingLabel: string;
  actionsLabel: string;
  reportBtn: string;
  dispatchCta: string;
  matchBtn: string;
  passportBtn: string;
  deliveredStatus: string;
  vegLabel: string;
  nonVegLabel: string;
  mealsCountLabel: string;
  rescueClockEngine: string;
  batchTag: string;
  missionAccomplished: string;
  rescueWindowRemaining: string;
  criticalPriority: string;
  highPriority: string;
  batchPortionLabel: string;
  operationalStatusLabel: string;
  safetyStatusLabel: string;
  rescueClockFootnote: string;
  fallbackPathwayTitle: string;
  fallbackPathwayDesc: string;

  // 7-Factor Matching & Allocation
  smartMatchingTitle: string;
  smartMatchingSubtitle: string;
  reRun7Factor: string;
  reScoring: string;
  activeBatchIdLabel: string;
  availableMealsLabel: string;
  matchedAllocationLabel: string;
  unallocatedSurplusLabel: string;
  multiDonorTopUpTitle: string;
  multiDonorTopUpDesc: string;
  topUpAppliedBadge: string;
  topUpRebelBtn: string;
  topUpSaffronBtn: string;
  multiDonorRouteActive: string;
  coCollectionOptimized: string;
  rankedReceiversTitle: string;
  kmAwayLabel: string;
  demandLabel: string;
  capacityLabel: string;
  vehicleReadyLabel: string;
  volunteerNeededLabel: string;
  suggestedAllocationLabel: string;
  pctOfTotalLabel: string;
  matchScoreLabel: string;
  whyThisMatchBtn: string;
  hideBreakdownBtn: string;
  whyThisMatchHeader: string;
  confirmAllocationTitle: string;
  allocationDescription: string;
  allocationCapacityMet: string;
  confirmAllocationBtn: string;
  lockingAllocation: string;

  // CVRP Multi-Drop Route Optimization
  cvrpTitle: string;
  cvrpSubtitle: string;
  assignedFleet: string;
  fleetCapacity: string;
  totalStopsDistance: string;
  estimatedMinutes: string;
  goldenHourStatus: string;
  compliant90m: string;
  microbialProtected: string;
  fuelCo2Saved: string;
  clusteredRouteOpt: string;
  waypointsSequenceTitle: string;
  stopTypePickup: string;
  stopTypeDropNgo: string;
  stopTypeDropSecondary: string;
  etaWindowLabel: string;
  batchDeltaLabel: string;
  payloadLabel: string;

  // Courier Dispatch Tracker & Dual-QR
  dispatchTrackerTitle: string;
  chainOfCustodyBadge: string;
  dispatchTrackerSubtitle: string;
  reinitializeDispatchBtn: string;
  stepPickerAssigned: string;
  stepBanquetArrival: string;
  stepPassportPickup: string;
  stepShelterTransit: string;
  stepShelterHandover: string;
  scanPickupQrBtn: string;
  scanDeliveryQrBtn: string;
  markArrivedPickupBtn: string;
  startTransitBtn: string;
  markArrivedShelterBtn: string;
  acceptAssignmentBtn: string;
  statusAssigned: string;
  statusArrived: string;
  statusVerified: string;
  statusInTransit: string;
  statusDelivered: string;

  // IoT & Quality Control
  iotStationTitle: string;
  iotStationSubtitle: string;
  iotSelectBatch: string;
  iotLiveBatchesDesc: string;
  iotSimulatedSource: string;
  iotHardwareSource: string;
  iotToggleMode: string;
  iotNodeId: string;
  iotCurrentTemp: string;
  iotMeasuredWeight: string;
  iotBattery: string;
  iotWifiSignal: string;
  iotHotHoldingSafe: string;
  iotDangerZone: string;
  iotColdChainSafe: string;
  iotFssaiSafeZone: string;
  iotHotHoldingThreshold: string;
  iotStationOnline: string;
  iotPowerSource: string;
  iotCoolingCurveTitle: string;
  iotReadingsLogged: string;
  iotTableTimestamp: string;
  iotTableDeviceId: string;
  iotTableTemperature: string;
  iotTableStatus: string;
  iotTableSafe: string;
  iotTableDanger: string;
  iotInjectTitle: string;
  iotProbeTempLabel: string;
  iotLoadCellWeightLabel: string;
  iotInjectReading: string;
  iotTransmitting: string;

  // 4-Tier Circular Marketplace
  circularMarketTitle: string;
  circularMarketSubtitle: string;
  economicRecoveredValue: string;
  filterAllChannels: string;
  filterGradeBSecondary: string;
  filterGradeCAnimal: string;
  filterGradeDBiogas: string;
  claimListingBtn: string;
  claimingBtn: string;
  basePriceLabel: string;
  discountedPriceLabel: string;
  discountPctLabel: string;
  expiresInLabel: string;

  // AI Recipe Production Planner
  recipePlannerTitle: string;
  recipePlannerSubtitle: string;
  estimatedBudget: string;
  selectMenuTemplate: string;
  expectedHeadcount: string;
  guestsCount: string;
  kitchenSafetyBuffer: string;
  procurementBomTitle: string;
  ingredientCol: string;
  requirementCol: string;
  weightCol: string;
  costCol: string;
  wasteReductionNote: string;

  // FPU Console
  fpuConsoleTitle: string;
  fpuConsoleSubtitle: string;
  logBatchYieldBtn: string;
  yieldEfficiencyLabel: string;
  acrossKitchenLines: string;
  rawInputMassLabel: string;
  preppedToday: string;
  materialTrimLossLabel: string;
  divertedCompost: string;
  downtimeAlertsLabel: string;
  actionRequiredBadge: string;
  equipmentWarnings: string;

  // ESG & BRSR Compliance
  esgComplianceTitle: string;
  esgComplianceSubtitle: string;
  exportAuditCertBtn: string;
  sebiBrsrP6Title: string;
  gri306Title: string;
  ghgScope3Title: string;
  ghgScope3Avoided: string;
  foodSurplusDiverted: string;
  virtualWaterSaved: string;
  arableLandPreserved: string;

  // Food Passport QR
  passportRegistryTitle: string;
  lookupPlaceholder: string;
  lookupBtn: string;
  authenticityToken: string;
  activeDispatch: string;
  finalizedConsumed: string;
  simulatePickupScanBtn: string;
  simulateDeliveryScanBtn: string;
  originVenueLabel: string;
  surplusItemLabel: string;
  dietTypeLabel: string;

  // Analytics & Impact
  analyticsDashboardTitle: string;
  analyticsDashboardSubtitle: string;
  export80gCsvBtn: string;
  threeLayerTitle: string;
  commercialB2bBadge: string;
  layer1Title: string;
  layer1Desc: string;
  layer2Title: string;
  layer2Desc: string;
  layer3Title: string;
  layer3Desc: string;

  // Account Modal & Auth
  accountModalTitle: string;
  adminPersona: string;
  donorPersona: string;
  receiverPersona: string;
  volunteerPersona: string;
  activeAccountBadge: string;
  signOutBtn: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brandTitle: "Aapka Aahar",
    brandTagline: "India's Premier B2B Food Rescue & Circular Redistribution Grid",
    b2bPlatform: "B2B Food Rescue Platform",
    switchRole: "Switch Role",
    region: "REGION",
    runDemo: "Run rescue demo",
    rescuing: "RESCUING...",
    reset: "RESET",
    adminCommandTower: "CENTRAL ADMIN COMMAND TOWER",
    donorPortal: "BANQUET & CATERER DONOR PORTAL",
    receiverPortal: "NGO SHELTER & RECEIVER PORTAL",
    volunteerRoute: "RAPID COURIER ROUTE DASHBOARD",

    regionHaldwani: "Uttarakhand — Haldwani",
    regionNainital: "Uttarakhand — Nainital",
    regionDelhi: "Delhi NCR",
    regionAllIndia: "All India (National Grid)",

    tabOverview: "Overview",
    tabRescueHub: "Rescue Operations",
    tabIotQc: "Sensor Monitoring",
    tabCircularHub: "Circular Market",
    tabComplianceHub: "Compliance",
    tabChatbot: "AI Assistant",

    tabBatches: "Food Batches",
    tabMatching: "Matching",
    tabDispatch: "Dispatch",
    tabCvrp: "Route Planning",
    tabIot: "Sensor Monitoring",
    tabVision: "Freshness Scan",
    tabFpu: "Processing Units",
    tabCircular: "Circular Market",
    tabPlanner: "Meal Planning",
    tabEsg: "ESG Compliance",
    tabReport: "Report Surplus",
    tabPrediction: "Surplus Forecast",
    tabEvents: "Events",
    tabPassport: "Food Passport",
    tabReceivers: "Receivers",
    tabAnalytics: "Impact Reports",
    tabClusters: "Geo-Clusters",
    tabIntegrations: "Integrations",
    tabRestaurants: "Restaurants",

    secExecutiveCommand: "Executive Command",
    secForecastingPlanning: "AI Forecasting & Planning",
    secQualityIot: "Quality & IoT Sensors",
    secRedistributionLogistics: "Redistribution & Logistics",
    secGovernanceAudit: "ESG, Audit & Network",
    secAiCopilot: "AI Copilot",
    secDonorPortal: "Donor & Kitchen Portal",
    secReceiverPortal: "NGO & Receiver Portal",
    secVolunteerPortal: "Volunteer & Fleet Route",
    problemStatementTitle: "Smart Food Waste Management & Redistribution Platform",
    problemStatementSubtitle: "Integrated AI, Predictive Analytics, IoT Sensors, Computer Vision & Smart Logistics Framework",
    problemStatementBadge: "FAO & GOV-TECH STANDARD",

    metricRescuedToday: "MEALS RESCUED TODAY",
    metricWasteAvoided: "FOOD WASTE AVOIDED",
    metricActiveRescues: "ACTIVE RESCUES",
    metricCo2Offset: "CO2 EMISSIONS OFFSET",
    metricUnitsMeals: "meals",
    metricUnitsKg: "kg",

    aiIntakeTab: "AI INTAKE (VOICE / TEXT / CV)",
    quickFormTab: "QUICK FORM",
    oneMessageTitle: "ONE-MESSAGE SURPLUS INTAKE",
    oneMessageSubtitle: "Send Hindi, Hinglish, English text, voice note transcript, or food tray photograph.",
    llmHeuristicBadge: "LLM + HEURISTIC ENGINE",
    presetsTitle: "JUDGING PRESETS (CLICK TO LOAD):",
    presetHindi: "Hindi Preset",
    presetHinglish: "Hinglish Preset",
    presetEnglish: "English Preset",
    surplusPlaceholder: "Type, paste, or describe your surplus... e.g. Around 80 plates of veg biryani and dal are left, ready for pickup now.",
    voiceNoteBtn: "VOICE NOTE",
    trayPhotoBtn: "TRAY PHOTO (CV)",
    analyzeSurplusBtn: "ANALYZE SURPLUS",
    analyzing: "ANALYZING SURPLUS...",
    quickFormTitle: "MANUAL SURPLUS REPORT",
    foodNameLabel: "FOOD ITEM NAME",
    quantityLabel: "ESTIMATED MEALS",
    readyNowLabel: "READY FOR PICKUP IMMEDIATELY",
    venueNameLabel: "VENUE NAME",
    safetyNotesLabel: "FOOD SAFETY NOTES",
    submitSurplusBtn: "Submit surplus batch",

    whatsAppFloating: "WhatsApp Rescue",
    aaharBotFloating: "AaharBot Voice AI",

    operationalGeography: "OPERATIONAL GEOGRAPHY",
    dataGovVerified: "data.gov.in & NITI Aayog Verified",
    activeRescues: "ACTIVE RESCUES",
    mealsInPipeline: "MEALS IN PIPELINE",
    urgentBatches: "URGENT BATCHES",
    availableReceivers: "AVAILABLE RECEIVERS",
    activeRegionalRescue: "ACTIVE REGIONAL RESCUE",
    donorVenue: "DONOR VENUE",
    surplusLabel: "SURPLUS:",
    allocatedToLabel: "Allocated To:",
    assignedRunnerLabel: "Assigned Runner:",
    pickupWindowLabel: "Pickup Window:",
    openBatchDetail: "OPEN BATCH DETAIL",
    nationalOpenDataRegistry: "National Open Data Registry:",
    projection: "PROJECTION:",
    routeOptimized: "ROUTE: OPTIMIZED (TSP MULTI-DROP WAYPOINTS ACTIVE)",

    batchRegistryTitle: "Food batches",
    batchRegistrySubtitle: "Every surplus batch with its current status and next step.",
    refreshRegistry: "Refresh",
    allBatchesHeader: "ALL ACTIVE & HISTORICAL RESCUE BATCHES",
    batchIdLabel: "BATCH ID",
    donorOriginLabel: "DONOR ORIGIN",
    foodItemQuantityLabel: "FOOD ITEM & QUANTITY",
    statusLabel: "STATUS",
    windowRemainingLabel: "WINDOW REMAINING",
    actionsLabel: "ACTIONS",
    reportBtn: "Report surplus",
    dispatchCta: "Dispatch",
    matchBtn: "Match receivers",
    passportBtn: "Food passport",
    deliveredStatus: "00:00 (Delivered)",
    vegLabel: "Veg",
    nonVegLabel: "Non-Veg",
    mealsCountLabel: "meals",
    rescueClockEngine: "RESCUECLOCK™ ENGINE",
    batchTag: "BATCH:",
    missionAccomplished: "MISSION ACCOMPLISHED",
    rescueWindowRemaining: "RESCUE WINDOW REMAINING",
    criticalPriority: "CRITICAL PRIORITY",
    highPriority: "HIGH PRIORITY",
    batchPortionLabel: "Batch Portion:",
    operationalStatusLabel: "Operational Status:",
    safetyStatusLabel: "Safety Status:",
    rescueClockFootnote: "* Countdown prioritizes logistics dispatch. Operational edibility verified via IoT temperature & human sign-off.",
    fallbackPathwayTitle: "OPERATIONAL FALLBACK PATHWAY (BIOGAS / COMPOSTING)",
    fallbackPathwayDesc: "If food surplus exceeds safe thermal exposure limits (>2 hours in temperature danger zone) or no recipient can be verified in time, Aapka Aahar diverts the batch to decentralized biogas generation or municipal organic composting, preventing landfill methane emissions while strictly protecting public health.",

    smartMatchingTitle: "INTELLIGENT MATCHING & MULTI-RECEIVER ALLOCATION",
    smartMatchingSubtitle: "Multi-criteria 7-factor algorithmic ranking and knapsack allocation engine.",
    reRun7Factor: "Refresh matches",
    reScoring: "RE-SCORING...",
    activeBatchIdLabel: "ACTIVE BATCH ID",
    availableMealsLabel: "AVAILABLE PORTION",
    matchedAllocationLabel: "Matched allocation",
    unallocatedSurplusLabel: "Unallocated surplus",
    multiDonorTopUpTitle: "Multi-Donor Top-Up Available:",
    multiDonorTopUpDesc: "Need more portions? Co-collect from partner kitchens nearby!",
    topUpAppliedBadge: "✓ Top-Up Applied",
    topUpRebelBtn: "+35 from Rebel Cloud Kitchen",
    topUpSaffronBtn: "+25 from Saffron Bistro",
    multiDonorRouteActive: "Multi-Donor Route Active: Courier will stop at Banquet + partner kitchen. Total available:",
    coCollectionOptimized: "Co-collection optimized",
    rankedReceiversTitle: "Ranked Compatible Receivers (7-Factor Scoring)",
    kmAwayLabel: "km away",
    demandLabel: "Demand:",
    capacityLabel: "Capacity:",
    vehicleReadyLabel: "Vehicle Ready",
    volunteerNeededLabel: "Volunteer Needed",
    suggestedAllocationLabel: "Suggested Allocation",
    pctOfTotalLabel: "of total surplus",
    matchScoreLabel: "Match Score",
    whyThisMatchBtn: "Why This Match?",
    hideBreakdownBtn: "Hide Breakdown",
    whyThisMatchHeader: "Why this match? — 7-Factor Score Breakdown",
    confirmAllocationTitle: "Confirm Multi-Receiver Allocation",
    allocationDescription: "Allocate 80 Meals → Aahar Mitra (NGO A, 50 meals) + Saket Shelter (Shelter B, 30 meals)",
    allocationCapacityMet: "Satisfies receiver capacity constraints and dietary compatibility requirements.",
    confirmAllocationBtn: "Confirm allocation",
    lockingAllocation: "LOCKING ALLOCATION...",

    cvrpTitle: "Route planning",
    cvrpSubtitle: "Solves Capacitated Vehicle Routing with Time Windows: Multi-donor pickups and tiered drops (NGOs & Secondary buyers) prioritized by cold-chain safety.",
    assignedFleet: "Assigned Fleet",
    fleetCapacity: "Cap: meals",
    totalStopsDistance: "Total Stops & Distance",
    estimatedMinutes: "Estimated mins",
    goldenHourStatus: "Golden Hour Status",
    compliant90m: "COMPLIANT (<90m)",
    microbialProtected: "Microbial window protected",
    fuelCo2Saved: "Fuel CO₂ Saved",
    clusteredRouteOpt: "Clustered route optimization",
    waypointsSequenceTitle: "Clustered Waypoint Sequence & Handoff Protocols",
    stopTypePickup: "Pickup",
    stopTypeDropNgo: "NGO drop",
    stopTypeDropSecondary: "Secondary drop",
    etaWindowLabel: "ETA / Window",
    batchDeltaLabel: "Batch Delta",
    payloadLabel: "Payload",

    dispatchTrackerTitle: "Volunteer Dispatch & Dual-QR Verification",
    chainOfCustodyBadge: "CHAIN-OF-CUSTODY",
    dispatchTrackerSubtitle: "NGO-assigned field picker, on-the-spot Banquet Food Passport QR pickup scan, live telemetry, and final shelter handover QR.",
    reinitializeDispatchBtn: "Re-initialize dispatch route",
    stepPickerAssigned: "1. NGO Picker",
    stepBanquetArrival: "2. Banquet Arrival",
    stepPassportPickup: "3. Passport Pickup QR",
    stepShelterTransit: "4. Shelter Transit",
    stepShelterHandover: "5. Shelter QR Handover",
    scanPickupQrBtn: "Scan pickup QR code",
    scanDeliveryQrBtn: "Scan delivery QR code",
    markArrivedPickupBtn: "Mark arrived at pickup",
    startTransitBtn: "Start transit to receiver",
    markArrivedShelterBtn: "Mark arrived at destination",
    acceptAssignmentBtn: "Accept assignment",
    statusAssigned: "ASSIGNED",
    statusArrived: "ARRIVED",
    statusVerified: "VERIFIED",
    statusInTransit: "In transit",
    statusDelivered: "Delivered",

    iotStationTitle: "IoT Cold-Chain & Thermal Telemetry Station",
    iotStationSubtitle: "Direct hardware sensor stream with Dallas DS18B20 & HX711 Load Cell",
    iotSelectBatch: "Active Batch & Hardware Station Selector",
    iotLiveBatchesDesc: "Live Batches from Uttarakhand (Haldwani / Nainital) & Delhi NCR",
    iotSimulatedSource: "Simulated Telemetry",
    iotHardwareSource: "Live IoT Hardware Node",
    iotToggleMode: "Toggle Mode",
    iotNodeId: "NODE ID",
    iotCurrentTemp: "Core Temperature",
    iotMeasuredWeight: "Measured Weight",
    iotBattery: "Battery Level",
    iotWifiSignal: "Wi-Fi Signal",
    iotHotHoldingSafe: "Hot-holding safe (>60°C)",
    iotDangerZone: "Critical temperature",
    iotColdChainSafe: "Cold-chain compliant (<4°C)",
    iotFssaiSafeZone: "FSSAI Safe Zone",
    iotHotHoldingThreshold: "Hot-Holding Threshold Limit (>60°C)",
    iotStationOnline: "Station Online",
    iotPowerSource: "POWER:",
    iotCoolingCurveTitle: "Time-Series Temperature Cooling Log",
    iotReadingsLogged: "readings logged",
    iotTableTimestamp: "TIMESTAMP",
    iotTableDeviceId: "DEVICE ID",
    iotTableTemperature: "TEMPERATURE",
    iotTableStatus: "STATUS",
    iotTableSafe: "SAFE",
    iotTableDanger: "DANGER",
    iotInjectTitle: "Inject Test Sensor Reading",
    iotProbeTempLabel: "Probe Temperature (°C)",
    iotLoadCellWeightLabel: "Load-Cell Weight (kg)",
    iotInjectReading: "Inject sensor reading",
    iotTransmitting: "TRANSMITTING...",

    circularMarketTitle: "4-Tier Circular Redistribution & Secondary Buyers Hub",
    circularMarketSubtitle: "Tiered matching: Grade A (Free NGO rescue), Grade B (Secondary commercial buyers with dynamic price decay), Grade C (Animal feed), and Grade D (Biogas / Organic composting).",
    economicRecoveredValue: "Recovered Value",
    filterAllChannels: "All Diverted Channels",
    filterGradeBSecondary: "Grade B: Secondary Buyers",
    filterGradeCAnimal: "Grade C: Animal Feed",
    filterGradeDBiogas: "Grade D: Biogas / Compost",
    claimListingBtn: "CLAIM LISTING",
    claimingBtn: "CLAIMING...",
    basePriceLabel: "Base Price",
    discountedPriceLabel: "Discounted Price",
    discountPctLabel: "Discount",
    expiresInLabel: "Decay Window",

    recipePlannerTitle: "AI Recipe & Production Procurement Planner",
    recipePlannerSubtitle: "Pre-waste prevention: Converts expected headcount into gram-accurate raw material procurement weights (Rice, Dal, Veg, Oil, Spices) based on ICMR & FSSAI dietary standards.",
    estimatedBudget: "Estimated Budget",
    selectMenuTemplate: "Select Menu Template",
    expectedHeadcount: "Expected Headcount",
    guestsCount: "Guests",
    kitchenSafetyBuffer: "Kitchen Safety Buffer",
    procurementBomTitle: "Raw Material Procurement Bill of Materials",
    ingredientCol: "Ingredient",
    requirementCol: "Requirement",
    weightCol: "Estimated Weight",
    costCol: "Cost",
    wasteReductionNote: "Portions calibrated to minimize buffet batch overproduction.",

    fpuConsoleTitle: "Food Processing Unit (FPU) & Industrial Kitchen Console",
    fpuConsoleSubtitle: "Real-time batch yield loss tracking, cold-storage energy anomaly diagnostics, machine downtime alerts, and overproduction safeguards.",
    logBatchYieldBtn: "Log Batch Yield",
    yieldEfficiencyLabel: "Yield Efficiency",
    acrossKitchenLines: "Across active kitchen lines",
    rawInputMassLabel: "Raw Input Mass",
    preppedToday: "Total ingredients prepped today",
    materialTrimLossLabel: "Material Trim & Loss",
    divertedCompost: "Diverted to bio-composting",
    downtimeAlertsLabel: "Downtime & Line Alerts",
    actionRequiredBadge: "Action Req.",
    equipmentWarnings: "Equipment telemetry warnings",

    esgComplianceTitle: "Enterprise ESG, BRSR & Carbon Compliance Console",
    esgComplianceSubtitle: "Auditable corporate sustainability reporting compliant with SEBI BRSR (Principles 6 & 8), GRI 306 Waste Disclosures, and GHG Protocol Scope 3.",
    exportAuditCertBtn: "Print / Export Audit Certificate",
    sebiBrsrP6Title: "SEBI BRSR Principle 6 (Environment)",
    gri306Title: "GRI 306: Waste Diversion Standard",
    ghgScope3Title: "GHG Protocol Scope 3 (Category 5)",
    ghgScope3Avoided: "GHG Scope 3 Avoided",
    foodSurplusDiverted: "Food Surplus Diverted",
    virtualWaterSaved: "Virtual Water Saved",
    arableLandPreserved: "Arable Land Preserved",

    passportRegistryTitle: "DIGITAL FOOD PASSPORT & TRACEABILITY REGISTRY",
    lookupPlaceholder: "Enter Batch ID or Token...",
    lookupBtn: "LOOKUP",
    authenticityToken: "AUTHENTICITY TOKEN",
    activeDispatch: "ACTIVE DISPATCH",
    finalizedConsumed: "FINALIZED / CONSUMED",
    simulatePickupScanBtn: "SIMULATE PICKUP SCAN",
    simulateDeliveryScanBtn: "SIMULATE DELIVERY SCAN",
    originVenueLabel: "ORIGIN VENUE",
    surplusItemLabel: "SURPLUS ITEM",
    dietTypeLabel: "DIET TYPE",

    analyticsDashboardTitle: "B2B SOCIAL IMPACT, 80G CSR AUDIT & OPERATIONS ANALYTICS",
    analyticsDashboardSubtitle: "Calculated mathematical metrics, immutable chain-of-custody audit logs, and social ROI per ₹ invested.",
    export80gCsvBtn: "EXPORT 80G AUDIT CSV",
    threeLayerTitle: "AAPKA AAHAR THREE-LAYER PRODUCT ARCHITECTURE",
    commercialB2bBadge: "COMMERCIAL B2B ARCHITECTURE",
    layer1Title: "1. AAPKA AAHAR CLOUD",
    layer1Desc: "SaaS Control Tower, AI Surplus Predictor, 7-Factor Matching Engine, Concentric Ring Cascade & B2B Analytics.",
    layer2Title: "2. AAPKA AAHAR IOT KIT",
    layer2Desc: "Smart IoT Telemetry Stations, Dallas DS18B20 OneWire Probes & HX711 Load Cell Smart Scales with Cambros.",
    layer3Title: "3. AAPKA AAHAR RESCUE NETWORK",
    layer3Desc: "On-demand hyper-local EV runner fleet, verified NGO shelters, dual QR handoff verification & cold-chain custody.",

    accountModalTitle: "Switch Role or Persona",
    adminPersona: "Command Tower Officer (Admin)",
    donorPersona: "Grand Crystal Banquet (Donor)",
    receiverPersona: "Aahar Mitra Shelter (NGO)",
    volunteerPersona: "Rapid EV Courier (Volunteer)",
    activeAccountBadge: "ACTIVE",
    signOutBtn: "Sign Out",
  },
  hi: {
    brandTitle: "आपका आहार",
    brandTagline: "भारत का अग्रणी बी2बी खाद्य बचाव एवं चक्रीय पुनर्वितरण ग्रिड",
    b2bPlatform: "बी2बी खाद्य बचाव प्लेटफॉर्म",
    switchRole: "भूमिका बदलें",
    region: "क्षेत्र",
    runDemo: "बचाव डेमो चलाएं",
    rescuing: "बचाव जारी...",
    reset: "रीसेट",
    adminCommandTower: "केंद्रीय एडमिन कमांड टावर",
    donorPortal: "बैंक्वेट एवं कैटरर दाता पोर्टल",
    receiverPortal: "एनजीओ आश्रय एवं प्राप्तकर्ता पोर्टल",
    volunteerRoute: "कूरियर त्वरित मार्ग डैशबोर्ड",

    regionHaldwani: "उत्तराखंड — हल्द्वानी",
    regionNainital: "उत्तराखंड — नैनीताल",
    regionDelhi: "दिल्ली एनसीआर",
    regionAllIndia: "अखिल भारतीय (राष्ट्रीय ग्रिड)",

    tabOverview: "अवलोकन",
    tabRescueHub: "खाद्य बचाव अभियान केंद्र",
    tabIotQc: "आईओटी टेलीमेट्री एवं गुणवत्ता नियंत्रण",
    tabCircularHub: "चक्रीय बाजार एवं रसोई योजना",
    tabComplianceHub: "ईएसजी अनुपालन एवं सीएसआर ऑडिट",
    tabChatbot: "एआई सहायक",

    tabBatches: "भोजन बैच",
    tabMatching: "मिलान",
    tabDispatch: "प्रेषण",
    tabCvrp: "मार्ग योजना",
    tabIot: "सेंसर निगरानी",
    tabVision: "ताजगी स्कैन",
    tabFpu: "प्रसंस्करण इकाइयाँ",
    tabCircular: "चक्रीय बाजार",
    tabPlanner: "भोजन योजना",
    tabEsg: "ईएसजी अनुपालन",
    tabReport: "अधिशेष दर्ज करें",
    tabPrediction: "अधिशेष पूर्वानुमान",
    tabEvents: "कार्यक्रम",
    tabPassport: "खाद्य पासपोर्ट",
    tabReceivers: "प्राप्तकर्ता",
    tabAnalytics: "प्रभाव रिपोर्ट",
    tabClusters: "भू-समूह",
    tabIntegrations: "एकीकरण",
    tabRestaurants: "रेस्तरां",

    secExecutiveCommand: "केंद्रीय कमान",
    secForecastingPlanning: "एआई पूर्वानुमान एवं योजना",
    secQualityIot: "गुणवत्ता एवं आईओटी सेंसर",
    secRedistributionLogistics: "पुनर्वितरण एवं रसद",
    secGovernanceAudit: "ईएसजी, ऑडिट एवं नेटवर्क",
    secAiCopilot: "एआई सहायक",
    secDonorPortal: "दाता एवं रसोई पोर्टल",
    secReceiverPortal: "एनजीओ एवं प्राप्तकर्ता पोर्टल",
    secVolunteerPortal: "स्वयंसेवक एवं कूरियर मार्ग",
    problemStatementTitle: "स्मार्ट खाद्य अपशिष्ट प्रबंधन एवं पुनर्वितरण मंच",
    problemStatementSubtitle: "एआई, पूर्वानुमान एनालिटिक्स, आईओटी सेंसर, कंप्यूटर विजन एवं स्मार्ट रसद प्रणाली",
    problemStatementBadge: "एफएओ एवं सरकारी तकनीक मानक",

    metricRescuedToday: "आज बचाया गया भोजन",
    metricWasteAvoided: "खाद्य बर्बादी पर रोकथाम",
    metricActiveRescues: "सक्रिय बचाव अभियान",
    metricCo2Offset: "CO2 उत्सर्जन में कमी",
    metricUnitsMeals: "भोजन",
    metricUnitsKg: "किग्रा",

    aiIntakeTab: "एआई अंतर्ग्रहण (वॉयस / टेक्स्ट / सीवी)",
    quickFormTab: "त्वरित फॉर्म",
    oneMessageTitle: "एक संदेश में अधिशेष भोजन दर्ज करें",
    oneMessageSubtitle: "हिंदी, हिंग्लिश या अंग्रेजी में टेक्स्ट, वॉयस नोट या भोजन की थाली की तस्वीर भेजें।",
    llmHeuristicBadge: "एलएलएम + ह्यूरिस्टिक इंजन",
    presetsTitle: "परीक्षण हेतु उदाहरण (लोड करने के लिए क्लिक करें):",
    presetHindi: "हिंदी उदाहरण",
    presetHinglish: "हिंग्लिश उदाहरण",
    presetEnglish: "अंग्रेजी उदाहरण",
    surplusPlaceholder: "अपने अधिशेष भोजन का विवरण लिखें या पेस्ट करें... उदा. लगभग 80 प्लेट वेज बिरयानी और दाल बची है, तुरंत उठाई जा सकती है।",
    voiceNoteBtn: "वॉयस नोट",
    trayPhotoBtn: "ट्रे फोटो (सीवी)",
    analyzeSurplusBtn: "अधिशेष विश्लेषण करें",
    analyzing: "विश्लेषण किया जा रहा है...",
    quickFormTitle: "मैन्युअल अधिशेष रिपोर्ट",
    foodNameLabel: "भोजन सामग्री का नाम",
    quantityLabel: "अनुमानित भोजन (प्लेटें)",
    readyNowLabel: "तुरंत पिकअप के लिए उपलब्ध",
    venueNameLabel: "स्थान / बैंक्वेट का नाम",
    safetyNotesLabel: "भोजन सुरक्षा विवरण",
    submitSurplusBtn: "अधिशेष बैच सबमिट करें",

    whatsAppFloating: "व्हाट्सएप त्वरित बचाव",
    aaharBotFloating: "आहारबॉट वॉयस एआई",

    operationalGeography: "परिचालन भूगोल एवं मानचित्र",
    dataGovVerified: "data.gov.in एवं नीति आयोग द्वारा सत्यापित",
    activeRescues: "सक्रिय बचाव",
    mealsInPipeline: "पाइपलाइन में भोजन",
    urgentBatches: "अति आवश्यक बैच",
    availableReceivers: "उपलब्ध प्राप्तकर्ता",
    activeRegionalRescue: "सक्रिय क्षेत्रीय बचाव",
    donorVenue: "दाता स्थल",
    surplusLabel: "अधिशेष:",
    allocatedToLabel: "आवंटित प्राप्तकर्ता:",
    assignedRunnerLabel: "नियुक्त कूरियर:",
    pickupWindowLabel: "पिकअप समय सीमा:",
    openBatchDetail: "बैच विवरण खोलें",
    nationalOpenDataRegistry: "राष्ट्रीय ओपन डेटा रजिस्ट्री:",
    projection: "प्रोजेक्शन:",
    routeOptimized: "मार्ग: अनुकूलित (टीएसपी बहु-बिंदु ठहराव सक्रिय)",

    batchRegistryTitle: "भोजन बैच",
    batchRegistrySubtitle: "11 परिमित स्थिति परिवर्तनों और रेस्क्यूक्लॉक काउंटडाउन के साथ सक्रिय ट्रैकिंग।",
    refreshRegistry: "रजिस्ट्री रीफ्रेश",
    allBatchesHeader: "सभी सक्रिय और ऐतिहासिक बचाव बैच",
    batchIdLabel: "बैच आईडी",
    donorOriginLabel: "दाता मूल",
    foodItemQuantityLabel: "खाद्य सामग्री एवं मात्रा",
    statusLabel: "स्थिति",
    windowRemainingLabel: "शेष समय सीमा",
    actionsLabel: "कार्रवाई",
    matchBtn: "रिसीवर मैच करें",
    passportBtn: "फूड पासपोर्ट",
    reportBtn: "अतिरिक्त भोजन रिपोर्ट करें",
    dispatchCta: "डिस्पैच करें",
    deliveredStatus: "00:00 (वितरित)",
    vegLabel: "शाकाहारी",
    nonVegLabel: "मांसाहारी",
    mealsCountLabel: "भोजन",
    rescueClockEngine: "रेस्क्यूक्लॉक™ इंजन",
    batchTag: "बैच:",
    missionAccomplished: "मिशन सफल (भोजन वितरित)",
    rescueWindowRemaining: "बचाव के लिए शेष समय सीमा",
    criticalPriority: "अति आवश्यक प्राथमिकता",
    highPriority: "उच्च प्राथमिकता",
    batchPortionLabel: "बैच का हिस्सा:",
    operationalStatusLabel: "परिचालन स्थिति:",
    safetyStatusLabel: "सुरक्षा स्थिति:",
    rescueClockFootnote: "* काउंटडाउन लॉजिस्टिक्स प्रेषण को प्राथमिकता देता है। उपभोग उपयुक्तता IoT तापमान और मानवीय सत्यापन द्वारा प्रमाणित है।",
    fallbackPathwayTitle: "वैकल्पिक परिचालन मार्ग (बायोगैस / जैविक खाद)",
    fallbackPathwayDesc: "यदि अधिशेष सुरक्षित तापीय सीमा (>2 घंटे तापमान खतरे के क्षेत्र में) से अधिक हो जाता है या समय पर किसी प्राप्तकर्ता का सत्यापन नहीं होता है, तो आपका आहार बैच को विकेंद्रीकृत बायोगैस संयंत्र या जैविक खाद में परिवर्तित करता है, जिससे लैंडफिल मीथेन उत्सर्जन रुकता है और सार्वजनिक स्वास्थ्य की रक्षा होती है।",

    smartMatchingTitle: "स्मार्ट मिलान एवं बहु-आश्रय आवंटन",
    smartMatchingSubtitle: "बहु-मानदंड 7-कारक एल्गोरिथम रैंकिंग एवं नेपसैक आवंटन इंजन।",
    reRun7Factor: "7-कारक पुनः गणना",
    reScoring: "गणना जारी...",
    activeBatchIdLabel: "सक्रिय बैच आईडी",
    availableMealsLabel: "उपलब्ध भोजन",
    matchedAllocationLabel: "आवंटित भोजन",
    unallocatedSurplusLabel: "शेष अधिशेष",
    multiDonorTopUpTitle: "बहु-दाता टॉप-अप उपलब्ध:",
    multiDonorTopUpDesc: "अधिक भोजन चाहिए? आस-पास की भागीदार रसोइयों से एक साथ एकत्र करें!",
    topUpAppliedBadge: "✓ टॉप-अप लागू",
    topUpRebelBtn: "रेबेल क्लाउड किचन से +35 भोजन",
    topUpSaffronBtn: "सैफ्रन बिस्ट्रो से +25 भोजन",
    multiDonorRouteActive: "बहु-दाता मार्ग सक्रिय: कूरियर बैंक्वेट + साझेदार रसोई पर रुकेगा। कुल उपलब्ध:",
    coCollectionOptimized: "सह-संग्रह अनुकूलित",
    rankedReceiversTitle: "प्राथमिकता प्राप्त संगत प्राप्तकर्ता (7-कारक स्कोरिंग)",
    kmAwayLabel: "किमी दूर",
    demandLabel: "मांग:",
    capacityLabel: "क्षमता:",
    vehicleReadyLabel: "वाहन तैयार",
    volunteerNeededLabel: "स्वयंसेवक आवश्यक",
    suggestedAllocationLabel: "सुझाया गया आवंटन",
    pctOfTotalLabel: "कुल अधिशेष का",
    matchScoreLabel: "मिलान स्कोर",
    whyThisMatchBtn: "यह मिलान क्यों?",
    hideBreakdownBtn: "विवरण छिपाएं",
    whyThisMatchHeader: "यह मिलान क्यों? — 7-कारक स्कोर का विवरण",
    confirmAllocationTitle: "बहु-प्राप्तकर्ता आवंटन की पुष्टि करें",
    allocationDescription: "80 भोजन आवंटित करें → आहार मित्र (एनजीओ ए, 50 भोजन) + साकेत आश्रय (आश्रय बी, 30 भोजन)",
    allocationCapacityMet: "प्राप्तकर्ता की क्षमता सीमा और आहार संबंधी संगतता आवश्यकताओं को पूरा करता है।",
    confirmAllocationBtn: "आवंटन की पुष्टि करें",
    lockingAllocation: "आवंटन सुरक्षित किया जा रहा है...",

    cvrpTitle: "मार्ग योजना",
    cvrpSubtitle: "समय सीमाओं के साथ क्षमतायुक्त वाहन रूटिंग: बहु-दाता पिकअप और बहु-स्तरीय ड्रॉप्स (एनजीओ एवं द्वितीयक खरीदार) कोल्ड-चेन सुरक्षा के साथ।",
    assignedFleet: "नियुक्त वाहन बेड़ा",
    fleetCapacity: "क्षमता: भोजन",
    totalStopsDistance: "कुल ठहराव एवं दूरी",
    estimatedMinutes: "अनुमानित मिनट",
    goldenHourStatus: "गोल्डन आवर स्थिति",
    compliant90m: "अनुपालन सुरक्षित (<90 मिनट)",
    microbialProtected: "जीवाणु सुरक्षा समय सीमा सुरक्षित",
    fuelCo2Saved: "ईंधन से CO₂ की बचत",
    clusteredRouteOpt: "क्लस्टर्ड मार्ग अनुकूलन",
    waypointsSequenceTitle: "क्लस्टर्ड मार्ग अनुक्रम एवं सुपुर्दगी प्रोटोकॉल",
    stopTypePickup: "पिकअप",
    stopTypeDropNgo: "एनजीओ ड्रॉप",
    stopTypeDropSecondary: "द्वितीयक ड्रॉप",
    etaWindowLabel: "अनुमानित समय / विंडो",
    batchDeltaLabel: "बैच बदलाव",
    payloadLabel: "कुल भार",

    dispatchTrackerTitle: "एनजीओ स्वयंसेवक प्रेषण एवं दोहरा-क्यूआर सत्यापन",
    chainOfCustodyBadge: "अभिरक्षा श्रृंखला",
    dispatchTrackerSubtitle: "एनजीओ द्वारा नियुक्त फील्ड कार्यकर्ता, बैंक्वेट खाद्य पासपोर्ट क्यूआर पिकअप स्कैन, लाइव टेलीमेट्री और आश्रय सुपुर्दगी क्यूआर।",
    reinitializeDispatchBtn: "एनजीओ प्रेषण मार्ग पुनः प्रारंभ करें",
    stepPickerAssigned: "1. एनजीओ कार्यकर्ता",
    stepBanquetArrival: "2. बैंक्वेट आगमन",
    stepPassportPickup: "3. पासपोर्ट पिकअप क्यूआर",
    stepShelterTransit: "4. आश्रय परिवहन",
    stepShelterHandover: "5. आश्रय क्यूआर सुपुर्दगी",
    scanPickupQrBtn: "पिकअप क्यूआर कोड स्कैन करें",
    scanDeliveryQrBtn: "सुपुर्दगी क्यूआर कोड स्कैन करें",
    markArrivedPickupBtn: "पिकअप बिंदु पर आगमन दर्ज करें",
    startTransitBtn: "आश्रय के लिए पारगमन प्रारंभ करें",
    markArrivedShelterBtn: "आश्रय पर आगमन दर्ज करें",
    acceptAssignmentBtn: "असाइनमेंट स्वीकार करें",
    statusAssigned: "नियुक्त",
    statusArrived: "पहुंचे",
    statusVerified: "सत्यापित",
    statusInTransit: "मार्ग में",
    statusDelivered: "वितरित",

    iotStationTitle: "ईएसपी32 आईओटी थर्मल एवं लोड-सेल टेलीमेट्री स्टेशन",
    iotStationSubtitle: "डलास DS18B20 और HX711 लोड-सेल के साथ सीधा हार्डवेयर सेंसर स्ट्रीम",
    iotSelectBatch: "सक्रिय बैच एवं हार्डवेयर स्टेशन चयनकर्ता",
    iotLiveBatchesDesc: "उत्तराखंड (हल्द्वानी / नैनीताल) एवं दिल्ली एनसीआर के सभी लाइव बैच",
    iotSimulatedSource: "सिमुलेटेड टेलीमेट्री",
    iotHardwareSource: "लाइव आईओटी हार्डवेयर नोड",
    iotToggleMode: "मोड बदलें",
    iotNodeId: "नोड आईडी",
    iotCurrentTemp: "कोर तापमान",
    iotMeasuredWeight: "मापा गया वजन",
    iotBattery: "बैटरी स्तर",
    iotWifiSignal: "वाईफाई सिग्नल",
    iotHotHoldingSafe: "गर्म-संरक्षण सुरक्षित",
    iotDangerZone: "खतरा क्षेत्र",
    iotColdChainSafe: "कोल्ड-चेन अनुकूल",
    iotFssaiSafeZone: "एफएसएसएआई सुरक्षित क्षेत्र",
    iotHotHoldingThreshold: "गर्म-संरक्षण सीमा मानक (>60°C)",
    iotStationOnline: "स्टेशन ऑनलाइन",
    iotPowerSource: "पावर स्रोत:",
    iotCoolingCurveTitle: "समय-श्रृंखला तापमान शीतलन वक्र",
    iotReadingsLogged: "रीडिंग्स रिकॉर्ड की गईं",
    iotTableTimestamp: "समय",
    iotTableDeviceId: "डिवाइस आईडी",
    iotTableTemperature: "तापमान",
    iotTableStatus: "स्थिति",
    iotTableSafe: "सुरक्षित",
    iotTableDanger: "खतरा",
    iotInjectTitle: "परीक्षण सेंसर रीडिंग इंजेक्ट करें",
    iotProbeTempLabel: "जांच तापमान (°C)",
    iotLoadCellWeightLabel: "लोड-सेल वजन (किग्रा)",
    iotInjectReading: "सेंसर रीडिंग दर्ज करें",
    iotTransmitting: "संचारण जारी...",

    circularMarketTitle: "4-स्तरीय चक्रीय पुनर्वितरण एवं द्वितीयक खरीदार केंद्र",
    circularMarketSubtitle: "स्तरीय मिलान: ग्रेड ए (मुफ्त एनजीओ बचाव), ग्रेड बी (मूल्य छूट के साथ द्वितीयक खरीदार), ग्रेड सी (पशु आहार), और ग्रेड डी (बायोगैस / जैविक खाद)।",
    economicRecoveredValue: "पुनर्प्राप्त आर्थिक मूल्य",
    filterAllChannels: "सभी डायवर्टेड चैनल",
    filterGradeBSecondary: "ग्रेड बी: द्वितीयक खरीदार",
    filterGradeCAnimal: "ग्रेड सी: पशु आहार",
    filterGradeDBiogas: "ग्रेड डी: बायोगैस / खाद",
    claimListingBtn: "लिस्टिंग का दावा करें",
    claimingBtn: "दावा सुरक्षित हो रहा है...",
    basePriceLabel: "मूल मूल्य",
    discountedPriceLabel: "रियायती मूल्य",
    discountPctLabel: "छूट",
    expiresInLabel: "मूल्य ह्रास विंडो",

    recipePlannerTitle: "एआई रेसिपी एवं उत्पादन खरीद योजनाकार",
    recipePlannerSubtitle: "अपशिष्ट-पूर्व रोकथाम: अपेक्षित अतिथियों की संख्या को आईसीएमआर और एफएसएसएआई आहार मानकों के आधार पर सटीक कच्चा माल खरीद वजन में परिवर्तित करता है।",
    estimatedBudget: "अनुमानित बजट",
    selectMenuTemplate: "मेन्यू टेम्पलेट चुनें",
    expectedHeadcount: "अपेक्षित अतिथि संख्या",
    guestsCount: "अतिथि",
    kitchenSafetyBuffer: "रसोई सुरक्षा बफर",
    procurementBomTitle: "कच्चा माल खरीद बिल (बीओएम)",
    ingredientCol: "सामग्री",
    requirementCol: "आवश्यकता",
    weightCol: "अनुमानित वजन",
    costCol: "लागत",
    wasteReductionNote: "अत्यधिक उत्पादन रोकने हेतु सटीक कैलिब्रेट किया गया।",

    fpuConsoleTitle: "खाद्य प्रसंस्करण इकाई (एफपीयू) एवं औद्योगिक रसोई कंसोल",
    fpuConsoleSubtitle: "वास्तविक समय बैच यील्ड नुकसान ट्रैकिंग, कोल्ड-स्टोरेज ऊर्जा विसंगति निदान, मशीन डाउनटाइम अलर्ट और अत्यधिक उत्पादन सुरक्षा।",
    logBatchYieldBtn: "बैच यील्ड दर्ज करें",
    yieldEfficiencyLabel: "यील्ड दक्षता",
    acrossKitchenLines: "सक्रिय रसोई लाइनों पर",
    rawInputMassLabel: "कच्चा माल इनपुट द्रव्यमान",
    preppedToday: "आज तैयार की गई कुल सामग्री",
    materialTrimLossLabel: "सामग्री ट्रिम एवं नुकसान",
    divertedCompost: "जैविक खाद में डायवर्ट किया गया",
    downtimeAlertsLabel: "डाउनटाइम एवं लाइन अलर्ट",
    actionRequiredBadge: "कार्रवाई आवश्यक",
    equipmentWarnings: "उपकरण टेलीमेट्री चेतावनियां",

    esgComplianceTitle: "उद्यम ईएसजी, बीआरएसआर एवं कार्बन अनुपालन कंसोल",
    esgComplianceSubtitle: "सेबी बीआरएसआर (सिद्धांत 6 और 8), जीआरआई 306 अपशिष्ट प्रकटीकरण, और जीएचजी प्रोटोकॉल स्कोप 3 के अनुरूप ऑडिट योग्य कॉर्पोरेट स्थिरता रिपोर्टिंग।",
    exportAuditCertBtn: "ऑडिट प्रमाणपत्र प्रिंट / निर्यात करें",
    sebiBrsrP6Title: "सेबी बीआरएसआर सिद्धांत 6 (पर्यावरण)",
    gri306Title: "जीआरआई 306: अपशिष्ट डायवर्जन मानक",
    ghgScope3Title: "जीएचजी प्रोटोकॉल स्कोप 3 (श्रेणी 5)",
    ghgScope3Avoided: "जीएचजी स्कोप 3 रोका गया",
    foodSurplusDiverted: "खाद्य अपशिष्ट रोका गया",
    virtualWaterSaved: "वर्चुअल जल की बचत",
    arableLandPreserved: "कृषि भूमि संरक्षित",

    passportRegistryTitle: "डिजिटल खाद्य पासपोर्ट एवं ट्रेसेबिलिटी रजिस्ट्री",
    lookupPlaceholder: "बैच आईडी या टोकन दर्ज करें...",
    lookupBtn: "खोजें",
    authenticityToken: "प्रमाणिकता टोकन",
    activeDispatch: "सक्रिय प्रेषण",
    finalizedConsumed: "पूर्ण / उपभोग किया गया",
    simulatePickupScanBtn: "सिमुलेटेड पिकअप स्कैन",
    simulateDeliveryScanBtn: "सिमुलेटेड सुपुर्दगी स्कैन",
    originVenueLabel: "उत्पत्ति स्थल",
    surplusItemLabel: "अधिशेष वस्तु",
    dietTypeLabel: "आहार प्रकार",

    analyticsDashboardTitle: "बी2बी सामाजिक प्रभाव, 80जी सीएसआर ऑडिट एवं परिचालन विश्लेषण",
    analyticsDashboardSubtitle: "गणना किए गए गणितीय मेट्रिक्स, अपरिवर्तनीय अभिरक्षा श्रृंखला ऑडिट लॉग और प्रति ₹ निवेश पर सामाजिक रिटर्न।",
    export80gCsvBtn: "80जी सीएसआर ऑडिट सीएसवी निर्यात करें",
    threeLayerTitle: "आपका आहार 3-स्तरीय उत्पाद वास्तुकला",
    commercialB2bBadge: "वाणिज्यिक बी2बी वास्तुकला",
    layer1Title: "1. आपका आहार क्लाउड",
    layer1Desc: "सास कंट्रोल टावर, एआई अधिशेष भविष्यवक्ता, 7-कारक मिलान इंजन, संकेंद्री वलय कैस्केड और बी2बी विश्लेषण।",
    layer2Title: "2. आपका आहार आईओटी किट",
    layer2Desc: "ईएसपी32 देवकिट v1 स्टेशन, डलास DS18B20 प्रोब्स और HX711 लोड सेल स्मार्ट स्केल।",
    layer3Title: "3. आपका आहार बचाव नेटवर्क",
    layer3Desc: "मांग पर त्वरित ईवी धावक बेड़ा, सत्यापित एनजीओ आश्रय, दोहरा क्यूआर सत्यापन और कोल्ड-चेन सुरक्षा।",

    accountModalTitle: "भूमिका अथवा उपयोगकर्ता बदलें",
    adminPersona: "कमांड टावर अधिकारी (एडमिन)",
    donorPersona: "ग्रैंड क्रिस्टल बैंक्वेट (दाता)",
    receiverPersona: "आहार मित्र आश्रय (एनजीओ)",
    volunteerPersona: "त्वरित ईवी कूरियर (स्वयंसेवक)",
    activeAccountBadge: "सक्रिय",
    signOutBtn: "लॉग आउट",
  },
};

export function getTranslation(lang: Language): Translations {
  return TRANSLATIONS[lang] || TRANSLATIONS.en;
}

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType>({
  language: "en",
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: TRANSLATIONS.en,
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>("en");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("apna_aahar_lang") as Language | null;
      if (saved === "en" || saved === "hi") {
        setLanguageState(saved);
      }

      const handleLangEvent = (e: any) => {
        if (e?.detail?.language && (e.detail.language === "en" || e.detail.language === "hi")) {
          setLanguageState(e.detail.language);
        }
      };

      const handleStorage = (e: StorageEvent) => {
        if (e.key === "apna_aahar_lang" && (e.newValue === "en" || e.newValue === "hi")) {
          setLanguageState(e.newValue as Language);
        }
      };

      window.addEventListener("languageChanged", handleLangEvent);
      window.addEventListener("storage", handleStorage);
      return () => {
        window.removeEventListener("languageChanged", handleLangEvent);
        window.removeEventListener("storage", handleStorage);
      };
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== "undefined") {
      localStorage.setItem("apna_aahar_lang", lang);
      window.dispatchEvent(new CustomEvent("languageChanged", { detail: { language: lang } }));
    }
  };

  const toggleLanguage = () => {
    const next = language === "en" ? "hi" : "en";
    setLanguage(next);
  };

  return React.createElement(
    LanguageContext.Provider,
    { value: { language, setLanguage, toggleLanguage, t: TRANSLATIONS[language] || TRANSLATIONS.en } },
    children
  );
};

export const useLanguage = () => useContext(LanguageContext);
