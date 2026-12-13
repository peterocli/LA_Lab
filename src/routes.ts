import type { Page } from './types'

export const pathMap: Record<Page, string> = {
  home: '/',
  calculator: '/calculator',
  experiments: '/visualizations',
  matrix: '/experiments/matrix-transform',
  'vector-combination': '/experiments/vector-combination',
  eigenvectors: '/experiments/eigenvectors',
  'linear-system-geometry': '/experiments/linear-systems',
  'orthogonal-projection': '/experiments/orthogonal-projection',
  'svd-geometry': '/experiments/svd-geometry',
  'isomorphic-vector-space': '/experiments/isomorphic-vector-space',
  applications: '/applications',
  'case-graphics': '/applications/graphics',
  'case-pca': '/applications/pca',
  'case-search': '/applications/search',
  'case-least-squares': '/applications/least-squares',
  'case-markov': '/applications/markov',
  'case-svd': '/applications/svd',
  'case-secret-sharing': '/applications/secret-sharing',
}
