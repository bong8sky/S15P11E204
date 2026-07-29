import { useMutation, useQuery } from '@tanstack/react-query'
import { createProfile, getUserProfile } from './api'

export function useUserProfile(userId: number | undefined) {
  return useQuery({
    queryKey: ['users', userId],
    queryFn: () => getUserProfile(userId!),
    enabled: userId !== undefined,
  })
}

export function useCreateProfile() {
  return useMutation({
    mutationFn: createProfile,
  })
}
