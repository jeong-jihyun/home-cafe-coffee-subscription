// public/images/ 에 실제로 넣은 파일만 적는다. 없으면 색 카드로 대신 보인다.
export const IMAGES = new Set<string>([]);
export const beanImg = (id?: string) => `bean-${id}.jpg`;
