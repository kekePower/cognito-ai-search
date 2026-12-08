import { useState, useCallback, useSyncExternalStore } from 'react'
import { getRandomSuggestions } from '../data/search-suggestions'

export interface UseSearchSuggestionsOptions {
  count?: number
  refreshOnMount?: boolean
}

export interface UseSearchSuggestionsReturn {
  suggestions: string[]
  refreshSuggestions: () => void
  isLoading: boolean
}

const emptySubscribe = () => () => {}

/**
 * Hook for managing search suggestions state and functionality without
 * triggering hydration mismatches or cascading effect renders.
 */
export function useSearchSuggestions({
  count = 4,
}: UseSearchSuggestionsOptions = {}): UseSearchSuggestionsReturn {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )

  const [suggestions, setSuggestions] = useState<string[]>(() =>
    getRandomSuggestions(count)
  )

  const refreshSuggestions = useCallback(() => {
    setSuggestions(getRandomSuggestions(count))
  }, [count])

  return {
    suggestions: isHydrated ? suggestions : [],
    refreshSuggestions,
    isLoading: !isHydrated,
  }
}
