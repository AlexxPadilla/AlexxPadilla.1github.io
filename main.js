const validacion = /^[\da-zA-Z+\-*/() \t]+$/;
const $ = s => document.querySelector(s);
const btn = $("#btn_generar"), arbol = $("#contenido_arbol");

// Estilos LeaderLine
const estilos = {
  color: '#b7f00c',
  outline: false,
  endPlugOutline: false,
  endPlugSize: 1,
  startPlug: 'behind',
  endPlug: 'behind',
  path: 'straight',
  size: 2
};

// Plantillas de nodos
const nodo = (v, id) =>
  `<div class='col-2 align-self-end'>
     <span id="${id}" class='btn btn-success rounded-circle'>${v}</span>
   </div>`;

const nodo2 = (v, id) =>
  `<div class='col-2'>
     <span id="${id}" class='btn btn-warning rounded-circle'>${v}</span>
   </div>`;

// Posición de nodo
const pos = (id, x, y) => {
  const s = document.getElementById(id).parentElement;
  s.style.position = 'absolute';
  s.style.left = x + 'px';
  s.style.top = y + 'px';
};

// Limpiar líneas previas
const clean = () => {
  (window.__lines || []).forEach(l => l.remove());
  window.__lines = [];
};

// Helpers
const prec = o => (o === '+' || o === '-') ? 1 : (o === '*' || o === '/') ? 2 : 0;
const isVal = t => /^\d+$/.test(t) || /^[a-zA-Z]+$/.test(t); // ✅ acepta números y letras
const isOp = t => /[+\-*/]/.test(t);
const last = arr => arr.at(-1);

// Tokenizador
function tok(expr) {
  const tokens = (expr.replace(/\s+/g, '').match(/(\d+|[a-zA-Z]+|\+|\-|\*|\/|\(|\))/g) || []);
  const out = [];

  for (let i = 0; i < tokens.length; i++) {
    const c = tokens[i], p = out.at(-1);
    const un = (c === '+' || c === '-') && (i === 0 || p === '(' || isOp(p));
    if (un && c === '+') continue;
    if (un && c === '-') out.push('0', '-');
    else out.push(c);
  }
  return out;
}

// Validaciones
function parenOK(tk) {
  let d = 0;
  for (const t of tk) {
    if (t === '(') d++;
    else if (t === ')' && --d < 0) return false;
  }
  return d === 0;
}

function top1op(tk) {
  let depth = 0, c = 0;
  for (const t of tk) {
    if (t === '(') depth++;
    else if (t === ')') depth--;
    else if (depth === 0 && isOp(t) && ++c > 1) return false;
  }
  return c >= 1;
}

function seqOK(tk) {
  if (!tk.length || isOp(tk[0]) || isOp(last(tk))) return false;

  for (let i = 0; i < tk.length - 1; i++) {
    const a = tk[i], b = tk[i + 1];

    if ((isVal(a) && (isVal(b) || b === '(')) ||
        (a === ')' && (isVal(b) || b === '('))) return false;

    if ((isOp(a) && (isOp(b) || b === ')')) ||
        (a === '(' && (isOp(b) || b === ')'))) return false;
  }
  return true;
}

// Shunting Yard (infix -> RPN)
function toRPN(tk) {
  const out = [], ops = [];
  for (const t of tk) {
    if (isVal(t)) {
      out.push(t);
    } else if (isOp(t)) {
      while (ops.length && isOp(last(ops)) && prec(last(ops)) >= prec(t)) {
        out.push(ops.pop());
      }
      ops.push(t);
    } else if (t === '(') {
      ops.push(t);
    } else {
      while (ops.length && last(ops) !== '(') out.push(ops.pop());
      if (!ops.length) throw Error('Paréntesis desbalanceados');
      ops.pop();
    }
  }
  while (ops.length) {
    const top = ops.pop();
    if (top === '(' || top === ')') throw Error('Paréntesis desbalanceados');
    out.push(top);
  }
  return out;
}

// RPN -> AST
function rpn2ast(r) {
  const s = [];
  for (const t of r) {
    if (isVal(t)) {
      s.push({ t: 'n', v: t, id: 'n' + Math.random() });
    } else {
      const b = s.pop(), a = s.pop();
      if (!a || !b) throw Error('Expresión inválida');
      s.push({ t: 'o', v: t, id: 'n' + Math.random(), l: a, r: b });
    }
  }
  if (s.length !== 1) throw Error('Expresión inválida');
  return s[0];
}

// Posicionar árbol
function place(root) {
  let x = 0;
  const X = 60, Y = 50, W = arbol.clientWidth || 800, C = W / 2;

  (function dfs(n, d = 0) {
    if (!n) return;
    if (n.t === 'o') dfs(n.l, d + 1);
    n.px = C + (x++ - 3) * X;
    n.py = 20 + d * Y;
    if (n.t === 'o') dfs(n.r, d + 1);
  })(root);
}

// Dibujar árbol
function draw(n) {
  arbol.innerHTML += (n.t === 'n' ? nodo : nodo2)(n.v, n.id);
  pos(n.id, n.px, n.py);

  if (n.t === 'o') {
    draw(n.l);
    draw(n.r);
    window.__lines.push(new LeaderLine(document.getElementById(n.id), document.getElementById(n.l.id), estilos));
    window.__lines.push(new LeaderLine(document.getElementById(n.id), document.getElementById(n.r.id), estilos));
  }
}

// Evento click
btn.addEventListener("click", () => {
  const expr = ($("#expresion").value || '').trim();
  if (!validacion.test(expr)) return alert("No es válido.");

  try {
    const tk = tok(expr);
    if (!parenOK(tk)) return alert("Paréntesis desbalanceados.");
    if (!seqOK(tk)) return alert("Secuencia inválida.");
    if (!top1op(tk)) return alert("No se permiten operadores al mismo nivel sin paréntesis.");

    clean();
    arbol.innerHTML = '';

    const ast = rpn2ast(toRPN(tk));
    place(ast);
    draw(ast);
  } catch (e) {
    console.error(e);
    alert("Error: " + e.message);
  }
});
