// QĐ-V2-07 · F-16, F-17: after "Tải lại dữ liệu mới", a form keeps only what its user changed
// and takes everything else from the server, so the next save does not undo someone else's change.
export function feeFormValues(fee) {
  return {
    name: fee?.name ?? '',
    calculationMethod: fee?.calculationMethod ?? 'fixed',
    active: String(fee?.active ?? true),
  }
}

export function feeFormAfterReload(form, opened, fresh) {
  const before = feeFormValues(opened)
  const after = feeFormValues(fresh)
  return Object.fromEntries(Object.entries(form).map(
    ([field, value]) => [field, value === before[field] ? after[field] : value],
  ))
}

export const scopeOf = (period) => new Map(period?.fees.map((fee) => [fee.id, fee.targets.map(({ id }) => id)]))

const without = (ids, excluded) => ids.filter((id) => !excluded.includes(id))

// Applies the apartments the user ticked and unticked since `base` to the scope now on the server.
export function mergeScope(mine, base, fresh) {
  const merged = new Map()
  for (const feeId of new Set([...fresh.keys(), ...mine.keys()])) {
    if (base.has(feeId) && !mine.has(feeId)) continue // The user unticked this fee.
    const before = base.get(feeId) ?? []
    const chosen = mine.get(feeId) ?? before
    const current = fresh.get(feeId) ?? []
    const added = without(without(chosen, before), current)
    const targets = [...without(current, without(before, chosen)), ...added]
    // Someone else removed the fee and the user added nothing to it.
    if (base.has(feeId) && !fresh.has(feeId) && !targets.length) continue
    merged.set(feeId, targets)
  }
  return merged
}

function codesLabel(targets) {
  const shown = targets.slice(0, 10).map(({ code }) => code).join(', ')
  return targets.length > 10 ? `${shown} và ${targets.length - 10} căn khác` : shown
}

// What someone else changed between two reads of a period, for example "DIEN thêm A103; NUOC bỏ A101".
export function scopeChangesLabel(before, after) {
  const fees = new Map([...before.fees, ...after.fees].map((fee) => [fee.id, fee.code]))
  const targetsIn = (period, feeId) => period.fees.find((fee) => fee.id === feeId)?.targets ?? []
  const missingFrom = (targets, others) => targets.filter(({ id }) => !others.some((other) => other.id === id))
  return [...fees].flatMap(([feeId, code]) => {
    const old = targetsIn(before, feeId)
    const now = targetsIn(after, feeId)
    const added = missingFrom(now, old)
    const removed = missingFrom(old, now)
    return [added.length && `${code} thêm ${codesLabel(added)}`, removed.length && `${code} bỏ ${codesLabel(removed)}`]
      .filter(Boolean)
  }).join('; ')
}
