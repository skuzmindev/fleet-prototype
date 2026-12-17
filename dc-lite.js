// dc-lite: renders this prototype's pages in the browser ({{holes}}, sc-for, sc-if, onClick).
// shortcut: no dc-import or editor features; enough for a static prototype, replace if pages become an app.
class DCLogic { constructor(props) { this.props = props || {}; this.state = {}; }
  setState(p) { Object.assign(this.state, p); render(); } }
let tpl, comp;
const get = (scope, path) => path.trim().split('.').reduce((o, k) => o == null ? o : o[k], scope);
const lit = (s, scope) => { s = s.trim(); if (s === 'true') return true; if (s === 'false') return false; if (/^-?\d+(\.\d+)?$/.test(s)) return +s; return get(scope, s); };
const interp = (str, scope) => {
  const whole = str.match(/^\s*\{\{([^}]+)\}\}\s*$/);
  if (whole) return lit(whole[1], scope);
  return str.replace(/\{\{([^}]+)\}\}/g, (_, p) => { const v = lit(p, scope); return v == null ? '' : v; });
};
function walk(node, scope, out) {
  if (node.nodeType === 3) { out.appendChild(document.createTextNode(interp(node.textContent, scope))); return; }
  if (node.nodeType !== 1) return;
  const tag = node.tagName.toLowerCase();
  if (tag === 'sc-for') {
    const list = interp(node.getAttribute('list'), scope) || []; const as = node.getAttribute('as');
    list.forEach((item, i) => node.childNodes.forEach(c => walk(c, { ...scope, [as]: item, $index: i }, out))); return;
  }
  if (tag === 'sc-if') { if (interp(node.getAttribute('value'), scope)) node.childNodes.forEach(c => walk(c, scope, out)); return; }
  if (tag === 'helmet') { node.childNodes.forEach(c => document.head.appendChild(c.cloneNode(true))); return; }
  const el = node.namespaceURI === "http://www.w3.org/1999/xhtml" ? document.createElement(node.localName) : document.createElementNS(node.namespaceURI, node.localName);
  for (const a of node.attributes) {
    if (a.name.startsWith('hint-')) continue;
    const v = interp(a.value, scope);
    if (/^on[a-z]+$/i.test(a.name) && typeof v === 'function') { el.addEventListener(a.name.slice(2).toLowerCase(), v); continue; }
    el.setAttribute(a.name, v);
  }
  node.childNodes.forEach(c => walk(c, scope, el)); out.appendChild(el);
}
function render() {
  const root = document.getElementById('__root'); root.innerHTML = '';
  tpl.childNodes.forEach(c => walk(c, comp.renderVals(), root));
}
window.addEventListener('DOMContentLoaded', () => {
  const x = document.querySelector('x-dc'); tpl = x.cloneNode(true); x.remove();
  const code = document.querySelector('script[data-dc-script]').textContent;
  const Component = new Function('DCLogic', code + '; return Component;')(DCLogic);
  comp = new Component({});
  const root = document.createElement('div'); root.id = '__root'; document.body.appendChild(root);
  render();
});
