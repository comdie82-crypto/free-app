// 화면 공통 도우미. 사용자 입력·서버 문자열은 모두 textContent로만 넣는다 (innerHTML 금지).

/** 요소를 만든다. text는 textContent로 들어간다. */
export function el(tag, { text, className, attrs } = {}, children = []) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  if (attrs) for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const child of children) node.append(child);
  return node;
}

export const $ = (selector) => document.querySelector(selector);

export function showMessage(node, text, kind = 'error') {
  node.textContent = text || '';
  node.className = 'message' + (text ? ' ' + kind : '');
}

/** 화면 섹션 중 하나만 보이게 한다. */
export function showOnly(sections, visible) {
  for (const s of sections) s.hidden = s !== visible;
}
