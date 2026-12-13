export type Matrix = number[][]

const EPSILON = 1e-9

export function resizeMatrix(matrix: Matrix, rows: number, cols: number): Matrix {
  return Array.from({ length: rows }, (_, row) => Array.from({ length: cols }, (_, col) => matrix[row]?.[col] ?? (row === col ? 1 : 0)))
}

export function rref(input: Matrix) {
  const matrix = input.map(row => [...row])
  let pivotRow = 0
  for (let col = 0; col < (matrix[0]?.length ?? 0) && pivotRow < matrix.length; col++) {
    let best = pivotRow
    for (let row = pivotRow + 1; row < matrix.length; row++) if (Math.abs(matrix[row][col]) > Math.abs(matrix[best][col])) best = row
    if (Math.abs(matrix[best][col]) < EPSILON) continue
    ;[matrix[pivotRow], matrix[best]] = [matrix[best], matrix[pivotRow]]
    const pivot = matrix[pivotRow][col]
    matrix[pivotRow] = matrix[pivotRow].map(value => value / pivot)
    for (let row = 0; row < matrix.length; row++) {
      if (row === pivotRow) continue
      const factor = matrix[row][col]
      matrix[row] = matrix[row].map((value, index) => value - factor * matrix[pivotRow][index])
    }
    pivotRow++
  }
  return { matrix: clean(matrix), rank: pivotRow }
}

export function determinantOf(input: Matrix) {
  if (!input.length || input.length !== input[0].length) return null
  const matrix = input.map(row => [...row])
  let result = 1
  for (let col = 0; col < matrix.length; col++) {
    let pivot = col
    for (let row = col + 1; row < matrix.length; row++) if (Math.abs(matrix[row][col]) > Math.abs(matrix[pivot][col])) pivot = row
    if (Math.abs(matrix[pivot][col]) < EPSILON) return 0
    if (pivot !== col) { ;[matrix[pivot], matrix[col]] = [matrix[col], matrix[pivot]]; result *= -1 }
    result *= matrix[col][col]
    for (let row = col + 1; row < matrix.length; row++) {
      const factor = matrix[row][col] / matrix[col][col]
      for (let next = col + 1; next < matrix.length; next++) matrix[row][next] -= factor * matrix[col][next]
    }
  }
  return result
}

export function inverse(input: Matrix): Matrix | null {
  if (!input.length || input.length !== input[0].length) return null
  const size = input.length
  const augmented = input.map((row, index) => [...row, ...Array.from({ length: size }, (_, col) => index === col ? 1 : 0)])
  const reduced = rref(augmented)
  if (reduced.rank < size) return null
  const left = reduced.matrix.map(row => row.slice(0, size))
  if (left.some((row, i) => row.some((value, j) => Math.abs(value - (i === j ? 1 : 0)) > 1e-6))) return null
  return reduced.matrix.map(row => row.slice(size))
}

export type LinearSystemResult =
  | { status: 'none'; reduced: Matrix }
  | { status: 'unique'; solution: number[]; reduced: Matrix }
  | { status: 'infinite'; particular: number[]; basis: number[][]; freeColumns: number[]; reduced: Matrix }

export function solveLinearSystem(coefficients: Matrix, rightSide: number[]): LinearSystemResult {
  const rowCount = coefficients.length
  const colCount = coefficients[0]?.length ?? 0
  const augmented = coefficients.map((row, index) => [...row, rightSide[index] ?? 0])
  const pivotColumns: number[] = []
  let pivotRow = 0

  for (let col = 0; col < colCount && pivotRow < rowCount; col++) {
    let best = pivotRow
    for (let row = pivotRow + 1; row < rowCount; row++) if (Math.abs(augmented[row][col]) > Math.abs(augmented[best][col])) best = row
    if (Math.abs(augmented[best][col]) < EPSILON) continue
    ;[augmented[pivotRow], augmented[best]] = [augmented[best], augmented[pivotRow]]
    const pivot = augmented[pivotRow][col]
    augmented[pivotRow] = augmented[pivotRow].map(value => value / pivot)
    for (let row = 0; row < rowCount; row++) {
      if (row === pivotRow) continue
      const factor = augmented[row][col]
      augmented[row] = augmented[row].map((value, index) => value - factor * augmented[pivotRow][index])
    }
    pivotColumns.push(col)
    pivotRow++
  }

  const reduced = clean(augmented)
  const inconsistent = reduced.some(row => row.slice(0, colCount).every(value => Math.abs(value) < EPSILON) && Math.abs(row[colCount]) >= EPSILON)
  if (inconsistent) return { status: 'none', reduced }

  const freeColumns = Array.from({ length: colCount }, (_, index) => index).filter(col => !pivotColumns.includes(col))
  const particular = Array(colCount).fill(0)
  pivotColumns.forEach((col, row) => { particular[col] = reduced[row][colCount] })
  if (!freeColumns.length) return { status: 'unique', solution: particular, reduced }

  const basis = freeColumns.map(freeCol => {
    const vector = Array(colCount).fill(0)
    vector[freeCol] = 1
    pivotColumns.forEach((pivotCol, row) => { vector[pivotCol] = -reduced[row][freeCol] })
    return vector
  })
  return { status: 'infinite', particular, basis, freeColumns, reduced }
}

export function gramSchmidt(matrix: Matrix): Matrix | null {
  if (!matrix.length || !matrix[0].length) return null
  const columns = Array.from({ length: matrix[0].length }, (_, col) => matrix.map(row => row[col]))
  const orthonormal: number[][] = []
  for (const column of columns) {
    const vector = [...column]
    for (const basis of orthonormal) {
      const projection = vector.reduce((sum, value, index) => sum + value * basis[index], 0)
      for (let index = 0; index < vector.length; index++) vector[index] -= projection * basis[index]
    }
    const norm = Math.hypot(...vector)
    if (norm < EPSILON) return null
    orthonormal.push(vector.map(value => value / norm))
  }
  return clean(matrix.map((_, row) => orthonormal.map(column => column[row])))
}

// Orthogonal similarity step RQ + shift·I. Householder reflections
// remain defined when A - shift·I is singular (e.g. repeated eigenvalues).
function qrStep(matrix: Matrix, shift: number) {
  const r = matrix.map((row, i) => row.map((x, j) => i === j ? x - shift : x))
  const reflectors: number[][] = []
  for (let k = 0; k < r.length - 1; k++) {
    const v = r.map((row, i) => i < k ? 0 : row[k])
    v[k] += (v[k] >= 0 ? 1 : -1) * Math.hypot(...v)
    const norm = Math.hypot(...v)
    if (!norm) continue
    const u = v.map(x => x / norm)
    reflectors.push(u)
    for (let j = k; j < r.length; j++) {
      const dot = u.reduce((sum, x, i) => sum + x * r[i][j], 0)
      r.forEach((row, i) => { row[j] -= 2 * dot * u[i] })
    }
  }
  for (const u of reflectors) {
    for (const row of r) {
      const dot = u.reduce((sum, x, j) => sum + x * row[j], 0)
      u.forEach((x, j) => { row[j] -= 2 * dot * x })
    }
  }
  r.forEach((row, i) => { row[i] += shift })
  return r
}

export function approximateEigenvalues(input: Matrix): number[] | null {
  if (!input.length || input.some(row => row.length !== input.length)) return null
  const scale = Math.max(...input.flat().map(Math.abs)) || 1
  let a = input.map(row => row.map(x => x / scale))
  const roots: number[] = []
  for (let step = 0; step < 500 && a.length; step++) {
    const i = a.length - 1
    const d = a[i][i]
    if (Math.hypot(...a[i].slice(0, i)) < 1e-13) {
      roots.push(d)
      a = a.slice(0, i).map(row => row.slice(0, i))
      continue
    }
    const mid = (a[i-1][i-1] + d) / 2
    const delta = (mid - d) ** 2 + a[i-1][i] * a[i][i-1]
    const gap = Math.sqrt(Math.max(0, delta))
    // A decoupled 2×2 block must be solved as a pair, not read off the diagonal.
    if (Math.hypot(...a[i].slice(0, i-1), ...a[i-1].slice(0, i-1)) < 1e-13) {
      if (delta < -1e-14) return null
      roots.push(mid + gap, mid - gap)
      a = a.slice(0, i-1).map(row => row.slice(0, i-1))
      continue
    }
    const shift = mid + (d >= mid ? gap : -gap)
    a = qrStep(a, step % 24 === 23 ? d + 0.25 : shift)
  }
  if (a.length || !roots.every(Number.isFinite)) return null
  return roots.map(x => Math.abs(x) < 1e-14 ? 0 : x * scale).sort((x, y) => y - x)
}

function clean(matrix: Matrix) {
  return matrix.map(row => row.map(value => Math.abs(value) < EPSILON ? 0 : value))
}
