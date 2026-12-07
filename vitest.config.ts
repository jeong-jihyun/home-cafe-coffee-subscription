import { defineConfig } from "vitest/config";
import path from "node:path";
export default defineConfig({
  test: { fileParallelism: false }, // DB 시험 파일끼리 테이블을 비우므로 순서대로
  resolve: { alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "src/test/empty.ts") } },
});
