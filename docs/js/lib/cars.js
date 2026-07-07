/* Export presets. iRacing custom-paint templates are flat squares (commonly
 * 2048x2048; some older/lower-detail cars use 1024). This is deliberately a
 * *size* library, not a UV map — see README on why per-car UV placement is out
 * of scope. Rename/extend labels to match your fleet. */

export const CAR_PRESETS = [
  { id: "std2048", label: "Standard car (2048x2048)", size: 2048 },
  { id: "std1024", label: "Lower-detail car (1024x1024)", size: 1024 },
  { id: "preview", label: "Preview / social (1024x1024)", size: 1024 },
];

export function presetById(id) {
  return CAR_PRESETS.find((c) => c.id === id) || CAR_PRESETS[0];
}
