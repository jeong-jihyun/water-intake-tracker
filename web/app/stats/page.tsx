import type { Metadata } from 'next';
export const metadata: Metadata = { title: '통계' };
export default function Page() {
  return <><div className="top"><h1>통계</h1></div><p className="card empty">최근 7일과 한 달 보기는 2단계에서 열려요.</p></>;
}
