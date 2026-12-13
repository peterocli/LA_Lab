import test from 'node:test'
import assert from 'node:assert/strict'
import { approximateEigenvalues, determinantOf, inverse, gramSchmidt, rref, solveLinearSystem } from '../src/utils/generalMatrix.ts'
import { formatNumber, svd2, multiplyVector } from '../src/utils/matrix.ts'
import { solveModularSystem, modPrime } from '../src/utils/secretSharing.ts'

function close(actual, expected) {
  assert.equal(actual.length, expected.length)
  actual.forEach((x, i) => assert.ok(Math.abs(x - expected[i]) < 1e-8, actual + ' vs ' + expected))
}

test('pivoting, singular matrices and small nonzero results', () => {
  const a = [[0, 2], [1, 0]]
  assert.equal(determinantOf(a), -2)
  close(inverse(a).flat(), [0, 1, .5, 0])
  assert.equal(inverse([[1, 2], [2, 4]]), null)
  assert.equal(rref([[1, 2, 3], [2, 4, 6]]).rank, 1)
  assert.equal(formatNumber(0.00001), '0.00001')
})

test('overdetermined, inconsistent, underdetermined and zero systems', () => {
  close(solveLinearSystem([[1,0],[0,1],[1,1]], [2,3,5]).solution, [2,3])
  assert.equal(solveLinearSystem([[1],[1],[1]], [1,2,3]).status, 'none')
  const result = solveLinearSystem([[1,2,3],[0,1,2]], [4,3])
  close(result.particular, [-2,3,0])
  close(result.basis[0], [1,-2,1])
  assert.equal(solveLinearSystem([[0,0]], [0]).basis.length, 2)
})

test('orthonormal columns and rank deficiency', () => {
  const q = gramSchmidt([[1,1],[1,0],[1,2]])
  close([0,1].flatMap(i => [0,1].map(j => q.reduce((s,row) => s + row[i]*row[j],0))), [1,0,0,1])
  assert.equal(gramSchmidt([[1,2],[2,4]]),null)
})

test('real eigenvalues, singular QR steps and complex pairs', () => {
  close(approximateEigenvalues([[3]]), [3])
  close(approximateEigenvalues([[0,1,0],[1,0,0],[0,0,2]]), [2,1,-1])
  close(approximateEigenvalues([[1,1,1],[1,1,1],[1,1,1]]), [3,0,0])
  close(approximateEigenvalues([[2,1,0],[1,2,1],[0,1,2]]), [2+Math.SQRT2,2,2-Math.SQRT2])
  assert.equal(approximateEigenvalues([[0,-1,0],[1,0,0],[0,0,2]]), null)
})

test('SVD and direct transformation agree, including reflections and rank loss', () => {
  for (const a of [[[0,0],[0,0]], [[1,2],[2,4]], [[0,1],[2,0]], [[3,-5],[1,7]], [[1,1e-8],[0,1e-9]]]) {
    const {U, sigma, Vt} = svd2(a)
    for (const v of [[1,0],[0,1],[3,-4]]) {
      close(multiplyVector(U, multiplyVector(sigma, multiplyVector(Vt,v))), multiplyVector(a,v))
    }
  }
})

test('all ten 3-of-5 share selections recover the same secret modulo 97', () => {
  for(let i=1;i<=3;i++) for(let j=i+1;j<=4;j++) for(let k=j+1;k<=5;k++) {
    const xs=[i,j,k]
    const values=xs.map(x=>modPrime(42+17*x+9*x*x))
    assert.deepEqual(solveModularSystem(xs.map(x=>[1,x,x*x]),values),[42,17,9])
  }
})
