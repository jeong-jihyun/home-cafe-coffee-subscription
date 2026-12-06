import { IMAGES } from "@/data/images";

// 사용자가 이미지를 주면 public/images/에 넣고 src/data/images.ts 목록에 파일명을 추가한다.
export default function BeanImage({ file, label, className = "bean-thumb", style }: { file: string; label: string; className?: string; style?: React.CSSProperties }) {
  if (IMAGES.has(file)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/images/${file}`} alt={label} className={className} style={{ objectFit: "cover", width: "100%", padding: 0, ...style }} />;
  }
  return <div className={className} role="img" aria-label={label} style={style}>{label}</div>;
}
