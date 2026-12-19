// Shared types between the backend (src/app/api, src/lib) and the frontend.
// Owned by the backend session. Frontend: import, do not edit; ask for changes.
// Money is whole naira. Dates are Africa/Lagos local dates as "YYYY-MM-DD".

export type Role = "eater" | "vendor" | "admin";
export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";
export type FoodGroup = "staple" | "animal_protein" | "legume" | "vegetable" | "fruit";
export type Flag = "fried" | "oily" | "sugary";
// Foods a person can choose to avoid. Dishes carry the same tags. Anything else is typed as `avoidOther` words.
export const AVOID_TAGS = ["fish", "shellfish", "egg", "meat", "pork", "milk", "groundnut", "beans", "wheat"] as const;
export type AvoidTag = (typeof AVOID_TAGS)[number];

export interface ApiError {
  error: string;
}

export interface DemoUser {
  userId: string;
  role: Role;
  displayName: string;
  blurb: string; // e.g. "₦4,000 a day, Tanke, cooks dinner sometimes"
}

export interface SessionUser {
  userId: string;
  role: Role | null; // null: signed in with Google but has not chosen eater or vendor yet
  displayName: string;
  vendorId?: string;
  avatarUrl?: string | null; // their own profile photo, shown only to them
  vendorName?: string; // the shop's business name, for vendors (displayName is the person)
  isSample: boolean; // a "Try a sample account" user, not a real person
  needsOnboarding: boolean; // true until the eater profile or the vendor intake is complete
}

// Real sign-in (Google through Supabase):
// - GET /api/auth/google?next=/plan  redirects to Google, then back to /auth/callback,
//   which sends the person to `next`, or to /welcome if they still need onboarding.
// - POST /api/auth/signout
// Onboarding:
// - POST /api/onboarding/role { role: "eater" | "vendor" } -> SessionUser
// - POST /api/onboarding/eater EaterOnboarding -> SessionUser (then GET /api/plan/today makes the first plan)
export interface EaterOnboarding {
  areaId: string;
  landmark?: string | null; // their own words; never sent to the model
  budgetNgn: number; // whole naira per day, 300 to 100000
  mealSlots: MealSlot[]; // at least one
  homeCooking: "never" | "sometimes" | "often";
  homeCookSlots: MealSlot[]; // empty when homeCooking is "never"
  avoidTags: AvoidTag[];
  avoidOther?: string[]; // up to 8 short words of their own (for example "pork rind", "okra"), matched against dish names and ingredients
  activityLevel?: "light" | "moderate" | "heavy"; // default moderate
}

export interface EaterProfileView extends Required<Omit<EaterOnboarding, "landmark">> {
  landmark: string | null;
  areaName: string;
}

export interface Area {
  areaId: string;
  name: string;
}

export interface AroundMeDish {
  imageUrl?: string | null; // photo of the dish, or null (show the illustrated placeholder)
  menuItemId: string;
  name: string;
  priceNgn: number;
  availableToday: boolean;
  groups: FoodGroup[];
}

export interface AroundMeVendor {
  vendorId: string;
  businessName: string;
  vendorType: string; // what eaters read: the vendor's own word when they gave one, else the type ("" when "other" has no word)
  areaName: string;
  landmark: string | null;
  distanceLabel: string; // "Same area" or "About 10 min walk (approximate)"
  walkMinutes: number | null;
  openNow: boolean;
  isSample?: boolean; // always sent: true for the labelled sample network
  coverImageUrl?: string | null; // the shop's photo, or null (show the illustrated placeholder)
  dishes: AroundMeDish[]; // a few, for the card
}

export interface VendorDetail extends Omit<AroundMeVendor, "dishes"> {
  openFrom: string | null; // "07:00"
  openTo: string | null;
  lat: number | null; // the shop's pin, when the vendor set one
  lng: number | null;
  directions: string | null; // "how to find us", written by the vendor
  menu: (AroundMeDish & { portion: string | null; mealSlots: MealSlot[]; agentTagged: boolean; description: string | null; ingredients: string[] })[];
}

export interface PlannedItem {
  name: string;
  priceNgn: number;
  groups: FoodGroup[];
  portion: string | null; // e.g. "2 pieces", "1 plate"; null for home recipes
  availableNow: boolean; // false if the vendor marked it sold out after the plan was made
  imageUrl?: string | null; // photo of the dish, or null (home recipes have none)
}

export interface PlannedMeal {
  slot: MealSlot;
  source: "vendor" | "home";
  vendorId: string | null;
  vendorName: string | null;
  recipeId: string | null;
  items: PlannedItem[];
  costNgn: number;
  reason: string; // the agent's words
  changeNote: string | null; // set when swapped, e.g. "Jollof rice sold out"
  confirmWithVendor: boolean;
}

export interface MealPlan {
  planId: string;
  planDate: string;
  budgetNgn: number;
  totalCostNgn: number;
  meals: PlannedMeal[];
  groupsCovered: FoodGroup[];
  balanceReport: string; // the agent's words
  summary: string; // the agent's words
  missing: string | null; // honest note on what the day lacks, agent's words
  stretchSuggestion: string | null;
  generatedBy: string; // model name or "replayed"
  createdAt: string; // ISO
}

export type PlanResponse =
  | { status: "ok"; plan: MealPlan }
  | { status: "none" } // only from GET /api/plan/today?peek=1: no plan saved for today yet, nothing was started
  | { status: "offline"; message: string; lastPlan?: MealPlan | null } // lastPlan: today's saved plan, if any, shown as-is with its time
  | { status: "no_profile" };

// Account settings (real accounts only; sample accounts get 403 on every change):
// - GET   /api/account -> AccountView
// - PATCH /api/account { displayName } -> AccountView
// - POST  /api/account/avatar multipart { file } -> { url }   (JPG, PNG or WebP up to 3 MB; replaces the old photo)
// - DELETE /api/account/avatar -> { ok: true }
// - POST  /api/account/email/start { email } -> { ok: true }   (email-code accounts only: sends a 6-digit code to the NEW address)
// - POST  /api/account/email/verify { email, code } -> AccountView
export interface AccountView {
  displayName: string; // the person's name (a vendor's shop name is edited in Shop details)
  email: string | null;
  signInMethod: "google" | "email" | "sample";
  role: Role | null;
  canChangeEmail: boolean; // false for Google accounts (the email belongs to the Google account) and sample accounts
  canEdit: boolean; // false for sample accounts
  avatarUrl: string | null; // profile photo, shown only to the person themselves
}

// Eater questions about today's plan. Routes:
// - GET  /api/chat          -> { messages: ChatLine[] } (today's conversation)
// - POST /api/chat { text } -> ChatReply (5 to 30 s; longer when the plan is changed)
export interface ChatLine {
  sender: "eater" | "agent";
  text: string;
  createdAt: string;
}

export interface ChatReply {
  status: "ok" | "offline";
  reply: string;
  plan: MealPlan | null; // the new plan when the agent changed meals, else null (keep showing the current one)
}

export interface VendorNudge {
  nudgeId: string;
  kind: "still_available" | "prices_still_correct" | "allergen_question" | "area_question";
  question: string;
  options: string[]; // button labels, e.g. ["Yes", "No"]
  menuItemId: string | null;
}

// Vendor intake (one question per screen). Routes:
// - GET  /api/intake                          -> IntakeState (resume where they stopped)
// - POST /api/intake/start    { businessName } -> IntakeState
// - POST /api/intake/location { areaId, landmark } -> IntakeState
// - POST /api/intake/details  { vendorType, openDays, openFrom, openTo } -> IntakeState
// - POST /api/intake/menu     { text }         -> IntakeReadBack (the agent reads the menu back; nothing saved yet)
// - POST /api/intake/confirm  { items, answers } -> IntakeState (saves the menu after the vendor taps Yes; intake done)
export type VendorType = "canteen" | "street kitchen" | "grill stand" | "fruit stall" | "other";

export interface IntakeState {
  step: "start" | "location" | "details" | "menu" | "done";
  vendorId: string | null;
  businessName: string | null;
  areaId: string | null;
  landmark: string | null;
  vendorType: VendorType | null;
  vendorTypeOther: string | null; // the vendor's own word when vendorType is "other"
  openDays: string[]; // "Mon".."Sun"
  openFrom: string | null; // "07:00"
  openTo: string | null;
  menuCount: number;
}

export interface IntakeItem {
  displayName: string; // what the vendor calls it, tidied, e.g. "Jollof rice"
  priceNgn: number;
  portion: string | null;
  dishId: string | null; // matched catalogue dish, or null if new (the agent tags it)
  kind: "main" | "side" | "fruit" | "snack" | "drink";
  groups: FoodGroup[];
  flags: Flag[];
  avoidTags: AvoidTag[]; // definite (e.g. boiled egg contains egg)
  possibleAvoidTags: AvoidTag[]; // the agent is unsure; asked as a question below
  mealSlots: MealSlot[];
  description?: string | null; // a line or two for eaters, written by the vendor
  ingredients?: string[]; // main ingredients, written by the vendor
}

export interface IntakeQuestion {
  itemIndex: number; // index into items
  tag: AvoidTag;
  question: string; // e.g. "Does the egusi soup have fish in it?"
}

export interface IntakeReadBack {
  status: "ok" | "offline";
  sayBack: string; // the agent reading the menu back in plain words
  items: IntakeItem[];
  questions: IntakeQuestion[]; // Yes/No, only where a dish could hide an avoided food
  unclear: string[]; // parts of the text the agent could not read, in the vendor's words
}

export interface IntakeConfirm {
  items: IntakeItem[]; // as read back, possibly with names or prices fixed by the vendor, or lines removed
  answers: { itemIndex: number; tag: AvoidTag; yes: boolean }[];
}

// Public marketplace and the seller dashboard. Routes:
// - GET   /api/market?areaId=         PUBLIC (no sign-in) -> MarketVendor[]; distanceLabel is "" and walkMinutes null
// - GET   /api/vendors/{id}           PUBLIC -> VendorDetail (404 until the vendor finished intake)
// - GET   /api/vendor/overview        vendor -> VendorOverview
// - PATCH /api/vendor/menu/{menuItemId} { priceNgn?, name?, portion? } -> { ok }   (real vendors only)
// - DELETE /api/vendor/menu/{menuItemId} -> { ok }   (takes the dish off the menu; past plans keep their text)
// - POST  /api/intake/menu { text } or { dishes: DishDraft[] } -> IntakeReadBack, also for a vendor who finished intake (to add dishes).
//   DishDraft = { name, priceNgn, portion?, description?, ingredients?: string[] } (up to 20 dish cards). The agent tags each dish
//   (food groups, avoid tags, questions); the vendor's description, ingredients, portion and price come back unchanged on each item.
// - PATCH /api/vendor/menu/{menuItemId} also takes { description?, ingredients?, mealSlots? }
// Shop location (pin first, area as fallback):
// - GET  /api/places/search?q=  (signed in) -> Place[] {name,label,lat,lng,kind}; name search in Ilorin (OpenStreetMap), 6 results
// - GET  /api/places/nearby?lat=&lng= (signed in) -> { area: {areaId,name}|null, landmarks: Place[] (with metres) }; the area the pin falls in and named places close by
// - POST /api/intake/location { pin?: {lat,lng,fromDevice}, areaId?, landmark?, directions? } -> IntakeState (a pin sets the area itself)
// - PATCH /api/vendor/shop also takes { pin: {lat,lng,fromDevice}|null, directions }; ShopDetails and VendorDetail carry lat, lng, directions
// - POST  /api/vendor/menu/add { items, answers } (same body as intake confirm) -> { added, skipped, menuItemIds }
//   menuItemIds is in the order of the items sent (null for a skipped duplicate); POST /api/intake/confirm returns IntakeState plus the same menuItemIds, so a held photo can be uploaded to the right dish.
// - PATCH /api/vendor/shop { businessName?, openDays?, openFrom?, openTo?, landmark?, areaId?, vendorType? } -> ShopDetails
// Sample vendors get 403 "Sample accounts can't be changed." on every write above (sold-out switches still work).
export interface MarketVendor extends AroundMeVendor {
  openFrom: string | null;
  openTo: string | null;
  dishCount: number; // all dishes on the menu
  availableCount: number; // available today
}

export interface VendorOverview {
  dishesAvailable: number;
  dishesSoldOut: number;
  openQuestions: number;
  plansUsingMyDishesToday: number; // a count only: no names or details of eaters
}

export interface ShopDetails {
  businessName: string;
  vendorType: VendorType;
  vendorTypeOther: string | null; // the vendor's own word when vendorType is "other"
  areaId: string;
  areaName: string;
  landmark: string | null;
  directions: string | null;
  lat: number | null;
  lng: number | null;
  coverImageUrl: string | null;
  openDays: string[];
  openFrom: string | null;
  openTo: string | null;
}

// Photos (real vendors only; sample accounts get 403). Routes:
// - POST   /api/vendor/images  multipart/form-data { target: "cover" | "dish", menuItemId? (for "dish"), file } -> { url }
//   JPG, PNG or WebP up to 3 MB (resize in the browser first, about 1600 px on the long side). A new photo replaces the old one.
// - DELETE /api/vendor/images  JSON { target, menuItemId? } -> { ok }
// Photos appear as AroundMeDish.imageUrl, AroundMeVendor.coverImageUrl and ShopDetails.coverImageUrl. null means "show the placeholder".

// Email sign-in (a 6-digit code, no password). Routes:
// - POST /api/auth/email/start  { email } -> { ok: true }   (sends the code; creates the account on first use)
// - POST /api/auth/email/verify { email, code } -> SessionUser   (signed in; use nextPathFor(user) to go on)
// Errors come as { error } with a plain sentence: show as-is. 429 means too many tries.
