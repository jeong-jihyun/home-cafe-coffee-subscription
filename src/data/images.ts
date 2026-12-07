// public/images/ 에 실제로 넣은 파일만 적는다. 없으면 색 카드로 대신 보인다.
export const IMAGES = new Set<string>([
  "hero-home.jpg",
  "bean-ethiopia-yirgacheffe.jpg", "bean-colombia-supremo.jpg", "bean-brazil-dark.jpg",
  "bean-kenya-aa.jpg", "bean-guatemala-antigua.jpg", "bean-decaf-colombia.jpg",
  "taste-bright.jpg", "taste-balanced.jpg", "taste-body.jpg",
  "col-single-origin.jpg", "col-latte.jpg", "col-bright.jpg", "col-iced.jpg", "col-decaf.jpg", "origins-map.jpg",
  "guide-hand-drip.jpg", "guide-espresso.jpg", "guide-moka-pot.jpg", "guide-aeropress.jpg", "guide-french-press.jpg", "guide-cold-brew.jpg",
]);
export const beanImg = (id?: string) => `bean-${id}.jpg`;
