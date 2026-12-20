// Tỷ lệ theo phần nghìn (0,1%), làm tròn nửa lên trước khi đổi sang Number để hiển thị.
export function collectionTenths(paidVndExact, dueVndExact) {
  const due = BigInt(dueVndExact)
  return due === 0n ? 0n : (BigInt(paidVndExact) * 1000n + due / 2n) / due
}
