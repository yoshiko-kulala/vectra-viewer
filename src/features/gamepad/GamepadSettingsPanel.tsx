import type { ConnectedGamepad } from './useGamepadSettings'
import { gamepadDeviceKey } from './useGamepadSettings'
import type { GamepadMapping } from './gamepad'

type Props = {
  open: boolean
  devices: ConnectedGamepad[]
  selectedId: string
  selectedDevice: ConnectedGamepad | null
  mapping: GamepadMapping
  onClose: () => void
  onSelectedIdChange: (id: string) => void
  onMappingChange: (mapping: GamepadMapping) => void
}

export function GamepadSettingsPanel({
  open,
  devices,
  selectedId,
  selectedDevice,
  mapping,
  onClose,
  onSelectedIdChange,
  onMappingChange,
}: Props) {
  if (open === false) return null
  const axisCount = Math.max(selectedDevice?.axes ?? 0, 4)
  const buttonCount = Math.max(selectedDevice?.buttons ?? 0, 1)
  const update = <Key extends keyof GamepadMapping>(key: Key, value: GamepadMapping[Key]) =>
    onMappingChange({ ...mapping, [key]: value })

  return (
    <section className="gamepad-settings" aria-label="Controller settings">
      <div className="gamepad-settings-header">
        <h2>Controller Settings (Ubuntu)</h2>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
      <p className="gamepad-help">
        コントローラのボタンまたはスティックを一度操作するとブラウザに認識されます。
      </p>
      <label htmlFor="gamepad-device">Device</label>
      <select
        id="gamepad-device"
        value={selectedId}
        onChange={(event) => onSelectedIdChange(event.target.value)}
      >
        <option value="">None</option>
        {devices.map((device) => (
          <option key={gamepadDeviceKey(device)} value={gamepadDeviceKey(device)}>
            {device.id} (index {device.index})
          </option>
        ))}
      </select>
      {devices.length === 0 ? <p className="gamepad-warning">No controller detected.</p> : null}

      <div className="gamepad-mapping-grid">
        <MappingSelect
          label="Forward / Back"
          value={mapping.moveAxis}
          count={axisCount}
          onChange={(value) => update('moveAxis', value)}
        />
        <InvertToggle
          checked={mapping.invertMove}
          label="Invert move"
          onChange={(value) => update('invertMove', value)}
        />
        <MappingSelect
          label="Strafe Left / Right"
          value={mapping.strafeAxis}
          count={axisCount}
          onChange={(value) => update('strafeAxis', value)}
        />
        <InvertToggle
          checked={mapping.invertStrafe}
          label="Invert strafe"
          onChange={(value) => update('invertStrafe', value)}
        />
        <MappingSelect
          label="Yaw"
          value={mapping.yawAxis}
          count={axisCount}
          onChange={(value) => update('yawAxis', value)}
        />
        <InvertToggle
          checked={mapping.invertYaw}
          label="Invert yaw"
          onChange={(value) => update('invertYaw', value)}
        />
        <MappingSelect
          label="Pitch"
          value={mapping.pitchAxis}
          count={axisCount}
          onChange={(value) => update('pitchAxis', value)}
        />
        <InvertToggle
          checked={mapping.invertPitch}
          label="Invert pitch"
          onChange={(value) => update('invertPitch', value)}
        />
        <MappingSelect
          label="Roll left (L)"
          value={mapping.rollLeftButton}
          count={buttonCount}
          prefix="Button"
          onChange={(value) => update('rollLeftButton', value)}
        />
        <MappingSelect
          label="Roll right (R)"
          value={mapping.rollRightButton}
          count={buttonCount}
          prefix="Button"
          onChange={(value) => update('rollRightButton', value)}
        />
        <MappingSelect
          label="Boost button"
          value={mapping.boostButton}
          count={buttonCount}
          prefix="Button"
          onChange={(value) => update('boostButton', value)}
        />
        <label className="gamepad-deadzone">
          Deadzone ({mapping.deadzone.toFixed(2)})
          <input
            type="range"
            min="0"
            max="0.5"
            step="0.01"
            value={mapping.deadzone}
            onChange={(event) => update('deadzone', Number(event.target.value))}
          />
        </label>
      </div>
    </section>
  )
}

function MappingSelect({
  label,
  value,
  count,
  prefix = 'Axis',
  onChange,
}: {
  label: string
  value: number
  count: number
  prefix?: string
  onChange: (value: number) => void
}) {
  return (
    <label>
      {label}
      <select
        value={Math.min(value, count - 1)}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {Array.from({ length: count }, (_, index) => (
          <option key={index} value={index}>
            {prefix} {index}
          </option>
        ))}
      </select>
    </label>
  )
}

function InvertToggle({
  checked,
  label,
  onChange,
}: {
  checked: boolean
  label: string
  onChange: (value: boolean) => void
}) {
  return (
    <label className="gamepad-invert">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  )
}
