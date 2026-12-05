import { useEffect } from 'react';

/**
 * 這一頁是蓋住頁首、底部導覽與頁尾的全螢幕(票 28vsz),但被蓋住的那些還在頁上,
 * 鍵盤 Tab 會走進去、焦點落在看不見的連結上(票 35vsz,決策 23vsz-1 第 6 點④)。
 * 掛上時把從 ref 往上到 #root 為止、沿路每一層的兄弟元素設成 inert(不能聚焦、不能點),卸下時還原。
 * #root 本身與它的兄弟(登入小視窗之類的 portal)不動:出 401 時登入小視窗照樣能用。
 * 原本就帶 inert 的不記、不還原。
 */
export default function useInertOutside(ref) {
  useEffect(() => {
    const touched = [];
    let el = ref.current;
    while (el && el.parentElement && el.parentElement !== document.body && el.id !== 'root') {
      for (const sibling of el.parentElement.children) {
        if (sibling !== el && !sibling.hasAttribute('inert')) {
          sibling.setAttribute('inert', '');
          touched.push(sibling);
        }
      }
      el = el.parentElement;
    }
    return () => touched.forEach((sibling) => sibling.removeAttribute('inert'));
  }, [ref]);
}
