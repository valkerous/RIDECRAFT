export enum ERouteTable {
  ROOT = '/',
  ONBOARD = '/onboard',
  SIGIN_IN = '/sign-in',
  SIGIN_UP = '/sign-up',
  VERIFY_EMAIL = '/verify',
  PLAN_ONBOARDING = '/plan-onboarding',
  PLAN_PREVIEW = '/plan-preview',
  PLAN_READY = '/plan-ready',
  USER_INFO = '/user-information',
  PROFILE_SETUP = '/profile-setup',
  FORGOT_PASSWORD = '/forgot-password',
  VERIFY_OTP_RESET = '/verify-otp-reset',
  RESET_PASSWORD = '/reset-password',
  HOME = '/home',
  WALLET = '/wallet',
  SPLASH = '/splash',


  WALLET_DETAIL = '/wallet-detail',
  CREATE_WALLET = '/create-wallet',
  CREATE_WALLET_FORM = '/create-wallet-form',

  // User tab & Profile
  USER = '/user',
  BMR_TRACKING = '/bmr-tracking',
  EDIT_PROFILE = '/edit-profile',
  NOTIFICATIONS = '/notifications',
  WORKOUT_SESSION_DETAIL = '/workout-session-detail',
  /** Màn dời buổi tập — `/postpone-workout/:id` */
  POSTPONE_WORKOUT = '/postpone-workout',
  WORKOUT_SESSION_DETAIL_SCREEN = '/workout-session-detail',
  EDIT_WORKOUT_SESSION = '/edit-workout-session',
  ADD_WORKOUT = '/add-workout',
  ACTIVE_WORKOUT = '/active-workout',
  WORKOUT_COMPLETED = '/workout-completed',
  PLAN_COMPLETED = '/plan-completed',
  PLAN_SUMMARY = '/plan-summary',
  MEAL_DETAIL = '/meal-detail',
  EXERCISE = '/exercise',
  SEARCH_EXERCISE = '/search-exercise',
  SEARCH_FOOD = '/search-food',
  ABOUT = '/about',
  SUPPORT = '/support',
  TERMS = '/terms',
  CHAT_HEALTH = '/chat-health',

  // Biodegradation
  SCIENCE_LIBRARY = '/science-library',
  POLLUTANT_DETAIL = '/pollutant-detail',
  SIMULATION_CONDITIONS = '/simulation-conditions',
  DEGRADATION_PROCESS = '/degradation-process',
}

/** Đường dẫn màn trong nhóm `(screens)` — không ghi `/(screens)` (Expo Router bỏ group khỏi URL). */
export function screensHref(
  route: ERouteTable | string,
  params?: Record<string, string | undefined>
): string {
  const path = route.startsWith('/') ? route : `/${route}`
  if (!params) return path
  const query = Object.entries(params)
    .filter(([, value]) => value != null && value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(value!)}`)
    .join('&')
  return query ? `${path}?${query}` : path
}

/** `/postpone-workout/:id` */
export function postponeWorkoutPath(workoutId: string): string {
  return `${ERouteTable.POSTPONE_WORKOUT}/${workoutId}`
}

export function activeWorkoutPath(scheduledWorkoutId: string): string {
  return `${ERouteTable.ACTIVE_WORKOUT}/${scheduledWorkoutId}`
}

export function workoutCompletedPath(sessionId: string): string {
  return `${ERouteTable.WORKOUT_COMPLETED}/${sessionId}`
}

export function planCompletedPath(planId: string): string {
  return `${ERouteTable.PLAN_COMPLETED}/${planId}`
}

export function planSummaryPath(planId: string): string {
  return `${ERouteTable.PLAN_SUMMARY}/${planId}`
}

export function planOnboardingHref(mode: 'create' | 'edit' = 'create'): string {
  if (mode === 'edit') {
    return `${ERouteTable.PLAN_ONBOARDING}?mode=edit`
  }
  return ERouteTable.PLAN_ONBOARDING
}
