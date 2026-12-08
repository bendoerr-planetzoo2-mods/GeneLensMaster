// The tests' stand-in for innerHTML: parses the badge's own HTML (nested <div class="…" style="…">text</div>, with
// &amp; &lt; &gt; &quot;) into fake elements made by make(className), appended to root.
const UNESC = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' };
const unesc = s => s.replace(/&(amp|lt|gt|quot);/g, m => UNESC[m]);

export function parseInto(root, html, make) {
    const re = /<div class="([^"]*)"(?: style="([^"]*)")?>|<\/div>|([^<]+)/g;
    const stack = [root];
    let m;
    while ((m = re.exec(html))) {
        const top = stack[stack.length - 1];
        if (m[0] === '</div>') {
            stack.pop();
        } else if (m[3] !== undefined) {
            top.textContent = unesc(m[3]);
        } else {
            const e = make(m[1]);
            for (const d of (m[2] || '').split(';')) {
                const i = d.indexOf(':');
                if (i > 0) e.style[d.slice(0, i).trim()] = d.slice(i + 1).trim();
            }
            top.appendChild(e);
            stack.push(e);
        }
    }
    if (stack.length !== 1) throw new Error(`unbalanced HTML: ${html}`);
}
