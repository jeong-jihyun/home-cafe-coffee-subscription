import type { Bean } from "@/lib/engine";

// 스타일별 구독 컬렉션(추천형 구독의 원두 후보를 테마로 좁힌다)
export interface Collection { id: string; title: string; desc: string; img: string; match: (b: Bean) => boolean }
export const COLLECTIONS: Collection[] = [
  { id: "single-origin", title: "싱글오리진 탐험", img: "col-single-origin.jpg", desc: "회차마다 다른 산지의 개성 있는 원두", match: (b) => b.origin !== "블렌드" && !b.decaf },
  { id: "latte", title: "라떼·우유와 함께", img: "col-latte.jpg", desc: "묵직하고 고소해 우유와 잘 어울리는 원두", match: (b) => b.body >= 4 && !b.decaf },
  { id: "bright", title: "산뜻한 과일 산미", img: "col-bright.jpg", desc: "꽃·베리·시트러스 향의 밝은 원두", match: (b) => b.acidity >= 4 && !b.decaf },
  { id: "iced", title: "아이스·콜드브루", img: "col-iced.jpg", desc: "찬 커피로 마시기 좋은 원두", match: (b) => b.methods.includes("콜드브루") && !b.decaf },
  { id: "decaf", title: "저녁엔 디카페인", img: "col-decaf.jpg", desc: "카페인 부담 없이 즐기는 원두", match: (b) => !!b.decaf },
];
export const collectionById = (id?: string | null) => COLLECTIONS.find((c) => c.id === id);
