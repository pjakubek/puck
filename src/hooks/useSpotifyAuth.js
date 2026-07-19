import { useCallback, useEffect, useState } from 'react'

const CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID
const REDIRECT_URI = import.meta.env.VITE_SPOTIFY_REDIRECT_URI
const AUTHORIZE_ENDPOINT = 'https://accounts.spotify.com/authorize'
const TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token'

const SCOPES = [
  'streaming',
  'user-read-playback-state',
  'user-modify-playback-state',
  'playlist-read-private',
  'user-read-email',
  'user-read-private',
]

const STORAGE_KEYS = {
  verifier: 'puck_code_verifier',
  state: 'puck_auth_state',
  accessToken: 'puck_access_token',
  refreshToken: 'puck_refresh_token',
  expiresAt: 'puck_expires_at',
}

function generateRandomString(length) {
  const possible =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'
  const randomValues = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(randomValues, (value) => possible[value % possible.length]).join('')
}

async function generateCodeChallenge(verifier) {
  const data = new TextEncoder().encode(verifier)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function readStoredTokens() {
  const accessToken = localStorage.getItem(STORAGE_KEYS.accessToken)
  const refreshToken = localStorage.getItem(STORAGE_KEYS.refreshToken)
  const expiresAt = Number(localStorage.getItem(STORAGE_KEYS.expiresAt))

  if (!accessToken || !expiresAt) return null
  return { accessToken, refreshToken, expiresAt }
}

function storeTokens({ access_token, refresh_token, expires_in }) {
  const expiresAt = Date.now() + expires_in * 1000
  localStorage.setItem(STORAGE_KEYS.accessToken, access_token)
  if (refresh_token) localStorage.setItem(STORAGE_KEYS.refreshToken, refresh_token)
  localStorage.setItem(STORAGE_KEYS.expiresAt, String(expiresAt))
  return { accessToken: access_token, refreshToken: refresh_token, expiresAt }
}

function clearStoredTokens() {
  localStorage.removeItem(STORAGE_KEYS.accessToken)
  localStorage.removeItem(STORAGE_KEYS.refreshToken)
  localStorage.removeItem(STORAGE_KEYS.expiresAt)
  localStorage.removeItem(STORAGE_KEYS.verifier)
  localStorage.removeItem(STORAGE_KEYS.state)
}

export function useSpotifyAuth() {
  const [tokens, setTokens] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const login = useCallback(async () => {
    const verifier = generateRandomString(128)
    const state = generateRandomString(16)
    const challenge = await generateCodeChallenge(verifier)

    localStorage.setItem(STORAGE_KEYS.verifier, verifier)
    localStorage.setItem(STORAGE_KEYS.state, state)

    const params = new URLSearchParams({
      client_id: CLIENT_ID,
      response_type: 'code',
      redirect_uri: REDIRECT_URI,
      code_challenge_method: 'S256',
      code_challenge: challenge,
      state,
      scope: SCOPES.join(' '),
    })

    window.location.href = `${AUTHORIZE_ENDPOINT}?${params.toString()}`
  }, [])

  const logout = useCallback(() => {
    clearStoredTokens()
    setTokens(null)
  }, [])

  useEffect(() => {
    async function exchangeCodeForToken(code) {
      const verifier = localStorage.getItem(STORAGE_KEYS.verifier)
      if (!verifier) throw new Error('Missing PKCE code verifier')

      const body = new URLSearchParams({
        client_id: CLIENT_ID,
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
        code_verifier: verifier,
      })

      const response = await fetch(TOKEN_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      })

      if (!response.ok) {
        throw new Error(`Token exchange failed: ${response.status}`)
      }

      const data = await response.json()
      localStorage.removeItem(STORAGE_KEYS.verifier)
      localStorage.removeItem(STORAGE_KEYS.state)
      return storeTokens(data)
    }

    async function init() {
      const url = new URL(window.location.href)
      const code = url.searchParams.get('code')
      const returnedState = url.searchParams.get('state')
      const authError = url.searchParams.get('error')

      if (authError) {
        setError(authError)
        setIsLoading(false)
        return
      }

      if (code) {
        const expectedState = localStorage.getItem(STORAGE_KEYS.state)
        if (!expectedState || returnedState !== expectedState) {
          setError('State mismatch — possible CSRF, aborting token exchange')
          clearStoredTokens()
          setIsLoading(false)
          return
        }

        try {
          const newTokens = await exchangeCodeForToken(code)
          setTokens(newTokens)
          url.searchParams.delete('code')
          url.searchParams.delete('state')
          window.history.replaceState({}, '', url.pathname + url.search)
        } catch (err) {
          setError(err.message)
        } finally {
          setIsLoading(false)
        }
        return
      }

      setTokens(readStoredTokens())
      setIsLoading(false)
    }

    init()
  }, [])

  return {
    isLoading,
    isAuthenticated: Boolean(tokens?.accessToken),
    accessToken: tokens?.accessToken ?? null,
    error,
    login,
    logout,
  }
}
