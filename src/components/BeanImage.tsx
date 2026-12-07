import { IMAGES } from "@/data/images";

// 사진 칸은 항상 같은 크기(비율)로 먼저 자리를 잡아서, 사진이 늦게 떠도 화면이 흔들리지 않게 한다.
// 사진이 없으면 같은 크기의 색 카드에 이름만 보여 준다. 사진은 public/images/ + src/data/images.ts에 추가.
export default function BeanImage({ file, label, className = "bean-thumb", style }: { file: string; label: string; className?: string; style?: React.CSSProperties }) {
  const has = IMAGES.has(file);
  return (
    <div className={`${className} img-box`} style={style} role={has ? undefined : "img"} aria-label={has ? undefined : label}>
      {has
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={`/images/${file}`} alt={label} width={600} height={600} loading="lazy" decoding="async" />
        : <span className="img-fallback">{label}</span>}
    </div>
  );
}
