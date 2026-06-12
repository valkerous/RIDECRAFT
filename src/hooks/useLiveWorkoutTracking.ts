import { useCallback, useEffect, useRef, useState } from 'react'
import * as Location from 'expo-location'
import { haversineKm, type LatLng } from '@/utils/geo'

const MIN_MOVE_METERS = 4

type Options = {
  enabled: boolean
}

export function useLiveWorkoutTracking({ enabled }: Options) {
  const [routePoints, setRoutePoints] = useState<LatLng[]>([])
  const [currentPosition, setCurrentPosition] = useState<LatLng | null>(null)
  const [distanceKm, setDistanceKm] = useState(0)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [permissionDenied, setPermissionDenied] = useState(false)
  const [isReady, setIsReady] = useState(false)

  const watchRef = useRef<Location.LocationSubscription | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const pausedTotalRef = useRef(0)
  const lastPointRef = useRef<LatLng | null>(null)
  const distanceRef = useRef(0)

  const appendPoint = useCallback((point: LatLng) => {
    const last = lastPointRef.current
    if (last) {
      const deltaKm = haversineKm(last, point)
      if (deltaKm * 1000 < MIN_MOVE_METERS) return
      distanceRef.current += deltaKm
      setDistanceKm(distanceRef.current)
    }
    lastPointRef.current = point
    setRoutePoints((prev) => [...prev, point])
    setCurrentPosition(point)
  }, [])

  const startWatch = useCallback(async () => {
    if (watchRef.current) return
    watchRef.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 2500,
        distanceInterval: 5,
      },
      (loc) => {
        appendPoint({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        })
      }
    )
  }, [appendPoint])

  const stopWatch = useCallback(async () => {
    if (watchRef.current) {
      await watchRef.current.remove()
      watchRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!enabled) return

    let cancelled = false

    void (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (cancelled) return
      if (status !== 'granted') {
        setPermissionDenied(true)
        return
      }

      const initial = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      })
      if (cancelled) return

      const first: LatLng = {
        latitude: initial.coords.latitude,
        longitude: initial.coords.longitude,
      }
      lastPointRef.current = first
      setRoutePoints([first])
      setCurrentPosition(first)
      setIsReady(true)
      await startWatch()
    })()

    return () => {
      cancelled = true
      void stopWatch()
    }
  }, [enabled, startWatch, stopWatch])

  useEffect(() => {
    if (!enabled || !isReady) return

    if (isPaused) {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      void stopWatch()
      return
    }

    timerRef.current = setInterval(() => {
      setElapsedSeconds((s) => s + 1)
    }, 1000)

    void startWatch()

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }, [enabled, isReady, isPaused, startWatch, stopWatch])

  const togglePause = useCallback(() => {
    setIsPaused((p) => !p)
  }, [])

  const getPausedAccumulatedSeconds = useCallback(() => pausedTotalRef.current, [])

  return {
    routePoints,
    currentPosition,
    distanceKm,
    elapsedSeconds,
    isPaused,
    permissionDenied,
    isReady,
    togglePause,
    getPausedAccumulatedSeconds,
    stopWatch,
  }
}
