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

function multiply(left: Matrix, right: Matrix): Matrix {
  return left.map(row => right[0].map((_, col) => row.reduce((sum, value, index) => sum + value * right[index][col], 0)))
}

function qrDecompose(matrix: Matrix) {
  const q = gramSchmidt(matrix)
  if (!q) return null
  const transpose = q[0].map((_, col) => q.map(row => row[col]))
  return { q, r: multiply(transpose, matrix) }
}

export function approximateEigenvalues(input: Matrix): number[] | null {
  if (!input.length || input.length !== input[0].length) return null
  if (input.length === 2) {
    const trace = input[0][0] + input[1][1]
    const det = input[0][0] * input[1][1] - input[0][1] * input[1][0]
    const delta = trace * trace - 4 * det
    if (delta < 0) return null
    return [(trace + Math.sqrt(delta)) / 2, (trace - Math.sqrt(delta)) / 2]
  }
  let current = input.map(row => [...row])
  for (let step = 0; step < 100; step++) {
    const qr = qrDecompose(current)
    if (!qr) return null
    current = multiply(qr.r, qr.q)
  }
  return current.map((row, index) => row[index])
}

function clean(matrix: Matrix) {
  return matrix.map(row => row.map(value => Math.abs(value) < EPSILON ? 0 : value))
}
