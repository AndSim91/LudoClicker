/**
 * Consuma una lista temporanea in ordine di priorità. Il chiamante può fermarsi
 * dopo pochi elementi. Per mantenere l'ordine a parità di merito, il confronto
 * deve includere l'indice originale.
 */
export function* drainByPriority<T>(
  heap: T[],
  compare: (left: T, right: T) => number,
): Generator<T> {
  const first = (left: number, right: number) => compare(heap[left], heap[right]) < 0;
  const siftDown = (from: number) => {
    for (let index = from; ;) {
      const left = index * 2 + 1;
      let best = index;
      if (left < heap.length && first(left, best)) best = left;
      if (left + 1 < heap.length && first(left + 1, best)) best = left + 1;
      if (best === index) return;
      const item = heap[index];
      heap[index] = heap[best];
      heap[best] = item;
      index = best;
    }
  };
  for (let index = Math.floor(heap.length / 2) - 1; index >= 0; index--) siftDown(index);
  while (heap.length) {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      siftDown(0);
    }
    yield top;
  }
}
