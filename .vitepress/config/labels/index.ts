import cart from './cart.ts'
import product from './product.ts'
import search from './search.ts'
import wishlist from './wishlist.ts'

const labels = new Map<
  string,
  {
    label: string
    features?: Readonly<Record<string, string>>
  }
>([
  ['product', product],
  ['cart', cart],
  ['search', search],
  ['wishlist', wishlist],
  ['unclassified', { label: '未分类' }],
])

export function categoryLabel(category: string): string {
  return labels.get(category)?.label ?? category
}

export function featureLabel(category: string, feature: string): string {
  const features = labels.get(category)?.features
  return features && Object.hasOwn(features, feature)
    ? features[feature]
    : feature
}
