import type { Matrix2, Vector2 } from '../types'

export function multiplyVector(matrix: Matrix2, vector: Vector2): Vector2 {
  return [
    matrix[0][0] * vector[0] + matrix[0][1] * vector[1],
    matrix[1][0] * vector[0] + matrix[1][1] * vector[1],
  ]
}

export function determinant([[a, b], [c, d]]: Matrix2) {
  return a * d - b * c
}

export function formatNumber(value: number) {
  const rounded = Math.abs(value) < 0.0001 ? 0 : value
  return Number(rounded.toFixed(2)).toString()
}
