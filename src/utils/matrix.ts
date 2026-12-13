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
  if (Math.abs(value) < 1e-14) return "0"
  if (Math.abs(value) < 0.01) return Number(value.toPrecision(3)).toString()
  return Number(value.toFixed(2)).toString()
}

type SvdResult = { U: Matrix2; sigma: Matrix2; Vt: Matrix2; sigma1: number; sigma2: number }

export function svd2(matrix: Matrix2): SvdResult {
  const [[a, b], [c, d]] = matrix
  // Diagonalize AᵀA with a rotation. Use the determinant for the small
  // singular value and a perpendicular vector for singular matrices.
  const angle = Math.atan2(2 * (a*b + c*d), a*a + c*c - b*b - d*d) / 2
  const v1: Vector2 = [Math.cos(angle), Math.sin(angle)]
  const v2: Vector2 = [-v1[1], v1[0]]
  const [x, y] = multiplyVector(matrix, v1)
  const sigma1 = Math.hypot(x, y)
  const det = determinant(matrix)
  const sigma2 = sigma1 ? Math.abs(det) / sigma1 : 0
  const u1: Vector2 = sigma1 ? [x / sigma1, y / sigma1] : [1, 0]
  const sign = det < 0 ? -1 : 1
  const U: Matrix2 = [[u1[0], -sign * u1[1]], [u1[1], sign * u1[0]]]
  return { U, sigma: [[sigma1, 0], [0, sigma2]], Vt: [v1, v2], sigma1, sigma2 }
}
