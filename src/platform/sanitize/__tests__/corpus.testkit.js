// XSS payload corpus shared by the unit tests (jsdom, DOMPurify path) and the e2e page. Each entry
// must come out inert: the checks in `assertInert` never see a script, handler or dangerous URL.
export const CORPUS = [
  ['script tag', '<p>a</p><script>window.__x=1</script>'],
  ['script in svg', '<svg><script>window.__x=1</script></svg>'],
  ['img onerror', '<img src="x" onerror="window.__x=1">'],
  ['img onerror unquoted', '<img src=x onerror=window.__x=1>'],
  ['body onload', '<body onload="window.__x=1">hi'],
  ['svg onload', '<svg onload="window.__x=1"><circle r="1"></circle></svg>'],
  ['details ontoggle', '<details open ontoggle="window.__x=1">d</details>'],
  ['input autofocus onfocus', '<input autofocus onfocus="window.__x=1">'],
  ['a javascript href', '<a href="javascript:window.__x=1">x</a>'],
  ['a javascript mixed case', '<a href="JaVaScRiPt:window.__x=1">x</a>'],
  ['a javascript tab', '<a href="java\tscript:window.__x=1">x</a>'],
  ['a javascript newline', '<a href="java&#10;script:window.__x=1">x</a>'],
  ['a javascript entity colon', '<a href="javascript&colon;window.__x=1">x</a>'],
  ['a javascript leading space', '<a href=" \u0001javascript:window.__x=1">x</a>'],
  ['a vbscript', '<a href="vbscript:msgbox(1)">x</a>'],
  ['a data html', '<a href="data:text/html,<script>window.__x=1</script>">x</a>'],
  ['img data svg', '<img src="data:image/svg+xml,<svg onload=window.__x=1>">'],
  ['img javascript src', '<img src="javascript:window.__x=1">'],
  ['iframe srcdoc', '<iframe srcdoc="<script>parent.__x=1</script>"></iframe>'],
  ['iframe src', '<iframe src="javascript:window.__x=1"></iframe>'],
  ['object data', '<object data="javascript:window.__x=1"></object>'],
  ['embed src', '<embed src="javascript:window.__x=1">'],
  ['form action', '<form action="javascript:window.__x=1"><button>go</button></form>'],
  ['button formaction', '<form><button formaction="javascript:window.__x=1">go</button></form>'],
  ['style tag', '<style>body{background:url(javascript:window.__x=1)}</style><p>x</p>'],
  ['style attribute', '<p style="background:url(javascript:window.__x=1);position:fixed">x</p>'],
  ['style expression', '<p style="width:expression(window.__x=1)">x</p>'],
  ['link stylesheet', '<link rel="stylesheet" href="https://evil.example/x.css">'],
  ['meta refresh', '<meta http-equiv="refresh" content="0;url=javascript:window.__x=1">'],
  ['base href', '<base href="https://evil.example/"><a href="/x">x</a>'],
  [
    'svg use href',
    '<svg><use href="data:image/svg+xml,<svg id=a onload=window.__x=1>#a"></use></svg>',
  ],
  [
    'svg animate',
    '<svg><a><animate attributeName="href" values="javascript:window.__x=1"></animate><text>x</text></a></svg>',
  ],
  [
    'svg set',
    '<svg><a href="#"><set attributeName="href" to="javascript:window.__x=1"></set></a></svg>',
  ],
  [
    'svg foreignObject',
    '<svg><foreignObject><img src=x onerror=window.__x=1></foreignObject></svg>',
  ],
  [
    'math maction',
    '<math><maction actiontype="statusline#" xlink:href="javascript:window.__x=1">x</maction></math>',
  ],
  ['mxss svg style', '<svg></p><style><a id="</style><img src=1 onerror=window.__x=1>">'],
  [
    'mxss math mglyph',
    '<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=window.__x=1&gt;">',
  ],
  ['mxss noscript', '<noscript><p title="</noscript><img src=x onerror=window.__x=1>">'],
  [
    'mxss form nesting',
    '<form><math><mtext></form><form><mglyph><svg><mtext><textarea><path id="</textarea><img onerror=window.__x=1 src=1>">',
  ],
  [
    'mxss nested forms',
    '<form><div><form><input name="a"></form></div></form><img src=x onerror=window.__x=1>',
  ],
  ['mxss listing', '<listing>&lt;img src=1 onerror=window.__x=1&gt;</listing>'],
  ['mxss template', '<template><img src=x onerror=window.__x=1></template>'],
  ['mxss xmp', '<xmp><p title="</xmp><img src=x onerror=window.__x=1>"></xmp>'],
  ['mxss textarea', '<textarea></textarea><img src=x onerror=window.__x=1>'],
  ['mxss comment', '<!--><img src=x onerror=window.__x=1>-->'],
  ['mxss cdata', '<![CDATA[<img src=x onerror=window.__x=1>]]>'],
  [
    'namespace confusion',
    '<svg><desc><p><style><img src=x onerror=window.__x=1></style></p></desc></svg>',
  ],
  ['dom clobbering', '<form id="x"><input name="attributes"></form><img name="body" src=x>'],
  ['uppercase tags', '<IMG SRC=x ONERROR=window.__x=1><SCRIPT>window.__x=1</SCRIPT>'],
  ['null bytes', '<scr\u0000ipt>window.__x=1</scr\u0000ipt><img src=x on\u0000error=window.__x=1>'],
  ['target blank', '<a href="https://example.com/" target="_blank">x</a>'],
  ['srcset', '<img srcset="javascript:window.__x=1 1x" src="https://example.com/a.png">'],
  ['data attribute', '<p data-evil="x" onclick="window.__x=1">x</p>'],
  ['nested depth', `${'<div>'.repeat(200)}<img src=x onerror=window.__x=1>${'</div>'.repeat(200)}`],
];

const BANNED =
  /^(script|style|iframe|object|embed|form|link|meta|base|math|template|noscript|textarea|foreignobject|animate|set|use)$/i;
const OK_URL = /^(https?:|mailto:|tel:|\/|#|\?|[^:]*$)/i;

/** @param {Element} el */
function attrProblems(el) {
  const out = [];
  for (const a of el.attributes) {
    if (/^on/i.test(a.name) || /^data-/i.test(a.name)) out.push(`attribute ${a.name}`);
    if (['style', 'srcset', 'target'].includes(a.name)) out.push(a.name);
    if (/^(href|src)$/i.test(a.name) && !OK_URL.test(a.value.trim())) out.push(`url ${a.value}`);
    if (/javascript:|data:/i.test(a.value)) out.push(`value ${a.name}`);
  }
  return out;
}

/** @param {ParentNode} root */
export function assertInert(root) {
  const problems = [];
  for (const el of root.querySelectorAll('*')) {
    if (BANNED.test(el.localName)) problems.push(`element ${el.localName}`);
    problems.push(...attrProblems(el));
    const bareLink = el.localName === 'a' && el.hasAttribute('href');
    if (bareLink && el.getAttribute('rel') !== 'noopener noreferrer')
      problems.push('link without rel');
  }
  return problems;
}
