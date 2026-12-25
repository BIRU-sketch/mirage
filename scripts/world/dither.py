"""A periodic sequence of 32 by 32 stratified cloud-ray offsets.

Void-and-cluster ranking with separate interaction between pixels on the
same frame, and between times at the same pixel. No downloaded textures.
"""
from pathlib import Path
import numpy as np

side, frames = 32, 16
shape = (frames, side, side)
total = int(np.prod(shape))


def distances(n):
    x = np.arange(n)
    return np.minimum(x, n-x).astype(np.float64)


def generate(seed=205705):
    rng = np.random.default_rng(seed)
    d = distances(side)
    kernel = np.exp(-.5 * (d[None, :]**2 + d[:, None]**2) / 1.75**2)
    temporal = np.exp(-.5 * (distances(frames)/1.68)**2)
    temporal[0] = 0
    # Precompute only shifts parallel to a slice, never a full N by N matrix.
    spatial = np.array([np.roll(kernel, (y, x), axis=(0, 1))
                        for y in range(side) for x in range(side)])
    time = np.array([np.roll(temporal, i) for i in range(frames)])
    energy = np.zeros(shape)
    state = np.zeros(shape, dtype=bool)

    def assign(index, value):
        t, xy = divmod(int(index), side*side)
        y, x = divmod(xy, side)
        assert state[t, y, x] != value
        state[t, y, x] = value
        sign = 1 if value else -1
        energy[t] += sign * spatial[xy]
        energy[:, y, x] += sign * time[t]

    def cluster():
        return np.argmax(np.where(state, energy, -1.))

    def void():
        return np.argmin(np.where(state, 1.e6, energy))

    initial = total // 10
    for i in rng.choice(total, initial, replace=False):
        assign(i, True)
    for _ in range(2 * total):
        high = cluster()
        assign(high, False)
        low = void()
        assign(low, True)
        if high == low:
            break

    saved = state.copy(), energy.copy()
    rank = np.full(total, -1, dtype=np.int32)
    for v in range(initial-1, -1, -1):
        i = cluster()
        assign(i, False)
        rank[i] = v
    state, energy = saved
    for v in range(initial, total//2):
        i = void()
        assign(i, True)
        rank[i] = v
    state = ~state
    energy = kernel.sum() + temporal.sum() - energy
    for v in range(total//2, total):
        i = cluster()
        assign(i, False)
        rank[i] = v
    assert np.array_equal(np.sort(rank), np.arange(total))
    return (rank * 256 // total).astype('uint8').reshape(shape)


if __name__ == '__main__':
    offsets = generate()
    print('Dither frequencies', offsets.shape, np.bincount(offsets.ravel()).min())
    Path('public/art/offsets.bin').write_bytes(offsets.tobytes())
