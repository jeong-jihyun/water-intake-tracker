// 서비스 워커를 한 파일로 묶는다. 화면과 같은 계산·저장 코드(lib)를 함께 쓴다
import { build } from 'esbuild';
await build({ entryPoints: ['sw/index.ts'], outfile: 'public/sw.js', bundle: true, minify: true, format: 'iife', target: 'es2022' });
