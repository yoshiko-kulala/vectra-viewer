import { useCallback, useEffect, useMemo, useState } from 'react'
import { DEFAULT_GAMEPAD_MAPPING, sanitizeGamepadMapping, type GamepadMapping } from './gamepad'

export type ConnectedGamepad = {
  index: number
  id: string
  axes: number
  buttons: number
}

const STORAGE_KEY = 'vectra-viewer.gamepad-settings.v1'

function readStoredSettings(): { selectedId: string; mapping: GamepadMapping } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return { selectedId: '', mapping: DEFAULT_GAMEPAD_MAPPING }
    const parsed = JSON.parse(raw) as { selectedId?: unknown; mapping?: unknown }
    return {
      selectedId: typeof parsed.selectedId === 'string' ? parsed.selectedId : '',
      mapping: sanitizeGamepadMapping(parsed.mapping),
    }
  } catch {
    return { selectedId: '', mapping: DEFAULT_GAMEPAD_MAPPING }
  }
}

function listGamepads(): ConnectedGamepad[] {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return []
  return Array.from(navigator.getGamepads())
    .filter((gamepad): gamepad is Gamepad => gamepad !== null && gamepad.connected)
    .map((gamepad) => ({
      index: gamepad.index,
      id: gamepad.id,
      axes: gamepad.axes.length,
      buttons: gamepad.buttons.length,
    }))
}

export function gamepadDeviceKey(device: Pick<ConnectedGamepad, 'index' | 'id'>): string {
  return `${device.index}:${device.id}`
}

export function useGamepadSettings() {
  const initial = useMemo(() => readStoredSettings(), [])
  const [devices, setDevices] = useState<ConnectedGamepad[]>(() => listGamepads())
  const [selectedId, setSelectedId] = useState(initial.selectedId)
  const [mapping, setMapping] = useState(initial.mapping)

  const refresh = useCallback(() => {
    setDevices(listGamepads())
  }, [])

  useEffect(() => {
    const interval = window.setInterval(refresh, 1000)
    window.addEventListener('gamepadconnected', refresh)
    window.addEventListener('gamepaddisconnected', refresh)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('gamepadconnected', refresh)
      window.removeEventListener('gamepaddisconnected', refresh)
    }
  }, [refresh])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ selectedId, mapping }))
  }, [mapping, selectedId])

  const selectedDevice = devices.find((device) => gamepadDeviceKey(device) === selectedId) ?? null

  return {
    devices,
    selectedId,
    selectedDevice,
    selectedGamepadIndex: selectedDevice?.index ?? null,
    mapping,
    setSelectedId,
    setMapping,
    refresh,
  }
}
