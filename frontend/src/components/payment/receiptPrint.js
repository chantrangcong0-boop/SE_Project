// The receipt on screen may be older than a void made in another session, so it is read again right before
// printing. Nothing is printed when the read fails or the modal has moved on in the meantime.
export async function printFreshReceipt({ paymentId, load, show, print, signal }) {
  const receipt = await load(paymentId, { signal })
  if (signal.aborted) return
  show(receipt) // must update the page before returning, so the printout carries the void stamp
  print()
}
