// public/images/ 에 실제로 넣은 파일만 적는다. 없으면 색 카드로 대신 보인다.
export const IMAGES = new Set<string>([
  "hero-home.jpg",
  "hero-wide.jpg",
  "sub-landing.jpg",
  "taste-intro.jpg",
  "bean-ethiopia-yirgacheffe.jpg", "bean-colombia-supremo.jpg", "bean-brazil-dark.jpg",
  "bean-kenya-aa.jpg", "bean-guatemala-antigua.jpg", "bean-decaf-colombia.jpg",
  "taste-bright.jpg", "taste-balanced.jpg", "taste-body.jpg",
  "bean-costa-rica-tarrazu.jpg", "bean-rwanda-bourbon.jpg", "bean-sumatra-mandheling.jpg", "bean-el-salvador-pacamara.jpg", "bean-house-blend.jpg", "bean-ethiopia-guji-natural.jpg", "bean-panama-geisha.jpg", "bean-honduras-marcala.jpg", "bean-nicaragua-jinotega.jpg", "bean-peru-organic.jpg", "bean-mexico-chiapas.jpg", "bean-bolivia-caranavi.jpg", "bean-ecuador-loja.jpg", "bean-jamaica-blue-mountain.jpg", "bean-burundi-kayanza.jpg", "bean-tanzania-peaberry.jpg", "bean-uganda-elgon.jpg", "bean-yemen-mocha.jpg", "bean-vietnam-dalat.jpg", "bean-india-monsoon-malabar.jpg", "bean-png-highlands.jpg", "bean-china-yunnan.jpg", "bean-hawaii-kona.jpg", "bean-decaf-ethiopia.jpg",
  "col-single-origin.jpg", "col-latte.jpg", "col-bright.jpg", "col-iced.jpg", "col-decaf.jpg", "origins-map.jpg",
  "guide-hand-drip.jpg", "guide-espresso.jpg", "guide-moka-pot.jpg", "guide-aeropress.jpg", "guide-french-press.jpg", "guide-cold-brew.jpg",
]);
export const beanImg = (id?: string) => `bean-${id}.jpg`;
