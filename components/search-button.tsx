'use client'

import { useFormStatus } from 'react-dom'
import { Button } from '@/components/ui/button'
import { Loader2, Search } from 'lucide-react'

interface SearchButtonProps {
  isLoading?: boolean
  query?: string
  type?: "button" | "submit" | "reset"
}

export function SearchButton({ isLoading = false, query, type = "submit" }: SearchButtonProps) {
  const { pending } = useFormStatus()
  
  const isDisabled = pending || isLoading || !query?.trim()
  
  return (
    <Button
      type={type}
      disabled={isDisabled}
      aria-label={pending || isLoading ? "Searching" : "Search"}
      className="mr-1 h-11 rounded-md px-5 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending || isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="hidden sm:inline">Searching</span>
        </>
      ) : (
        <>
          <Search className="h-4 w-4" />
          <span className="hidden sm:inline">Search</span>
        </>
      )}
    </Button>
  )
}
