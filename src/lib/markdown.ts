// The twin of private/lib/Markdown.php, for the admin's live preview. tests/fixtures/markdown.json proves they agree.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const bold = (s: string) => s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const rtrim = (s: string) => s.replace(/[ \t]+$/, '');
const trim = (s: string) => rtrim(s).replace(/^[ \t]+/, '');

export function inline(s: string): string {
  const links: string[] = [];
  s = s.replace(/\[([^[\]]+)\]\(([^() \t<>"]+)\)/g, (all, text: string, url: string) => {
    if (!/^(?:https:\/\/|mailto:|tel:|\/(?!\/))/.test(url)) return all;
    links.push(`<a href="${esc(url)}"${url.startsWith('https:') ? ' rel="noopener"' : ''}>${bold(esc(text))}</a>`);
    return `\x01${links.length - 1}\x01`;
  });
  return bold(esc(s)).replace(/\x01([0-9]+)\x01/g, (_, n: string) => links[+n] ?? '');
}
const cells = (line: string) => trim(line).replace(/^\|+|\|+$/g, '').split('|').map(trim);

export function markdown(md: string, profile: 'product' | 'news'): string {
  const news = profile === 'news';
  const lines = md.replace(/\uFEFF/g, '').replace(/\r\n?/g, '\n').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').split('\n');
  const out: string[] = [];
  let para: string[] = [];
  const flush = () => { if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`); para = []; };
  const run = (re: RegExp, i: number) => { const items: string[] = []; let m; while (i < lines.length && (m = re.exec(lines[i]))) { items.push(rtrim(lines[i].slice(m[0].length))); i++; } return { items, i: i - 1 }; };
  const li = (items: string[]) => items.map((x) => `<li>${inline(x)}</li>`).join('');
  for (let i = 0; i < lines.length; i++) {
    const line = rtrim(lines[i]);
    let m;
    if (line === '') { flush(); continue; }
    if (line.startsWith('## ')) { flush(); const t = news ? 'h2' : 'h3'; out.push(`<${t}>${inline(line.slice(3))}</${t}>`); continue; }
    if (line.startsWith('- ')) { flush(); const r = run(/^- /, i); i = r.i; out.push(`<ul>${li(r.items)}</ul>`); continue; }
    if (news) {
      if (line.startsWith('### ')) { flush(); out.push(`<h3>${inline(line.slice(4))}</h3>`); continue; }
      if (/^[0-9]{1,3}\. /.test(line)) { flush(); const r = run(/^[0-9]{1,3}\. /, i); i = r.i; out.push(`<ol>${li(r.items)}</ol>`); continue; }
      if (line.startsWith('> ')) { flush(); const r = run(/^> /, i); i = r.i; out.push(`<blockquote><p>${inline(r.items.join(' '))}</p></blockquote>`); continue; }
      if (line === '```') { flush(); const pre: string[] = []; for (i++; i < lines.length && rtrim(lines[i]) !== '```'; i++) pre.push(lines[i]); out.push(`<pre tabindex="0"><code>${esc(pre.join('\n'))}</code></pre>`); continue; }
      if (line[0] === '|' && lines[i + 1] !== undefined && /^\|[ |:-]+\|[ \t]*$/.test(lines[i + 1])) {
        flush();
        let html = `<thead><tr>${cells(line).map((c) => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>`;
        for (i += 2; i < lines.length && lines[i][0] === '|'; i++) html += `<tr>${cells(lines[i]).map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`;
        i--;
        out.push(`<div class="pub-scroll" tabindex="0" role="region" aria-label="Table"><table>${html}</tbody></table></div>`);
        continue;
      }
      if ((m = /^!\[([^\]]*)\]\((\/(?:assets|uploads)\/[A-Za-z0-9._/-]+)\)\{([0-9]{1,5})×([0-9]{1,5})\}$/.exec(line))) {
        flush();
        out.push(`<figure class="pub-figure"><img src="${esc(m[2])}" alt="${esc(m[1])}" width="${m[3]}" height="${m[4]}" loading="lazy" decoding="async"></figure>`);
        continue;
      }
    }
    para.push(line);
  }
  flush();
  return out.join('\n');
}
