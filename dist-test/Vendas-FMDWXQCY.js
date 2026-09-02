import {
  ScrollArea
} from "./chunk-ZM6JEEHO.js";
import {
  Textarea
} from "./chunk-NJZ6DE5B.js";
import {
  require_dist
} from "./chunk-UPDDN5RL.js";
import {
  Card,
  CardContent
} from "./chunk-PHFODL7F.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "./chunk-PK23LZUI.js";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "./chunk-5JLCSIKG.js";
import {
  Label
} from "./chunk-MEENMYEL.js";
import {
  Input
} from "./chunk-GD7MM4TJ.js";
import {
  Button,
  Content,
  Overlay,
  Portal,
  Primitive,
  Root,
  composeRefs,
  cva,
  dist_exports7 as dist_exports,
  useId
} from "./chunk-QJGH2NWF.js";
import {
  useApp
} from "./chunk-NK4XTXE4.js";
import {
  cn,
  require_jsx_runtime,
  require_lucide_react,
  require_react
} from "./chunk-DRE5VB34.js";
import "./chunk-N4P3GZ6L.js";
import {
  __toESM
} from "./chunk-IWXS4Z3P.js";

// src/pages/Vendas.tsx
var import_react2 = __toESM(require_react(), 1);
var import_react_router_dom = __toESM(require_dist(), 1);

// node_modules/cmdk/dist/chunk-NZJY6EH4.mjs
var U = 1;
var Y = 0.9;
var H = 0.8;
var J = 0.17;
var p = 0.1;
var u = 0.999;
var $ = 0.9999;
var k = 0.99;
var m = /[\\\/_+.#"@\[\(\{&]/;
var B = /[\\\/_+.#"@\[\(\{&]/g;
var K = /[\s-]/;
var X = /[\s-]/g;
function G(_, C, h, P2, A, f, O) {
  if (f === C.length) return A === _.length ? U : k;
  var T2 = `${A},${f}`;
  if (O[T2] !== void 0) return O[T2];
  for (var L2 = P2.charAt(f), c = h.indexOf(L2, A), S = 0, E, N2, R, M; c >= 0; ) E = G(_, C, h, P2, c + 1, f + 1, O), E > S && (c === A ? E *= U : m.test(_.charAt(c - 1)) ? (E *= H, R = _.slice(A, c - 1).match(B), R && A > 0 && (E *= Math.pow(u, R.length))) : K.test(_.charAt(c - 1)) ? (E *= Y, M = _.slice(A, c - 1).match(X), M && A > 0 && (E *= Math.pow(u, M.length))) : (E *= J, A > 0 && (E *= Math.pow(u, c - A))), _.charAt(c) !== C.charAt(f) && (E *= $)), (E < p && h.charAt(c - 1) === P2.charAt(f + 1) || P2.charAt(f + 1) === P2.charAt(f) && h.charAt(c - 1) !== P2.charAt(f)) && (N2 = G(_, C, h, P2, c + 1, f + 2, O), N2 * p > E && (E = N2 * p)), E > S && (S = E), c = h.indexOf(L2, c + 1);
  return O[T2] = S, S;
}
function D(_) {
  return _.toLowerCase().replace(X, " ");
}
function W(_, C, h) {
  return _ = h && h.length > 0 ? `${_ + " " + h.join(" ")}` : _, G(_, C, D(_), D(C), 0, 0, {});
}

// node_modules/cmdk/dist/index.mjs
var t = __toESM(require_react(), 1);
var N = '[cmdk-group=""]';
var Y2 = '[cmdk-group-items=""]';
var be = '[cmdk-group-heading=""]';
var le = '[cmdk-item=""]';
var ce = `${le}:not([aria-disabled="true"])`;
var Z = "cmdk-item-select";
var T = "data-value";
var Re = (r, o, n) => W(r, o, n);
var ue = t.createContext(void 0);
var K2 = () => t.useContext(ue);
var de = t.createContext(void 0);
var ee = () => t.useContext(de);
var fe = t.createContext(void 0);
var me = t.forwardRef((r, o) => {
  let n = L(() => {
    var e, a;
    return { search: "", value: (a = (e = r.value) != null ? e : r.defaultValue) != null ? a : "", selectedItemId: void 0, filtered: { count: 0, items: /* @__PURE__ */ new Map(), groups: /* @__PURE__ */ new Set() } };
  }), u2 = L(() => /* @__PURE__ */ new Set()), c = L(() => /* @__PURE__ */ new Map()), d = L(() => /* @__PURE__ */ new Map()), f = L(() => /* @__PURE__ */ new Set()), p2 = pe(r), { label: b, children: m2, value: R, onValueChange: x, filter: C, shouldFilter: S, loop: A, disablePointerSelection: ge = false, vimBindings: j = true, ...O } = r, $2 = useId(), q = useId(), _ = useId(), I = t.useRef(null), v = ke();
  k2(() => {
    if (R !== void 0) {
      let e = R.trim();
      n.current.value = e, E.emit();
    }
  }, [R]), k2(() => {
    v(6, ne);
  }, []);
  let E = t.useMemo(() => ({ subscribe: (e) => (f.current.add(e), () => f.current.delete(e)), snapshot: () => n.current, setState: (e, a, s) => {
    var i, l, g, y;
    if (!Object.is(n.current[e], a)) {
      if (n.current[e] = a, e === "search") J2(), z(), v(1, W2);
      else if (e === "value") {
        if (document.activeElement.hasAttribute("cmdk-input") || document.activeElement.hasAttribute("cmdk-root")) {
          let h = document.getElementById(_);
          h ? h.focus() : (i = document.getElementById($2)) == null || i.focus();
        }
        if (v(7, () => {
          var h;
          n.current.selectedItemId = (h = M()) == null ? void 0 : h.id, E.emit();
        }), s || v(5, ne), ((l = p2.current) == null ? void 0 : l.value) !== void 0) {
          let h = a != null ? a : "";
          (y = (g = p2.current).onValueChange) == null || y.call(g, h);
          return;
        }
      }
      E.emit();
    }
  }, emit: () => {
    f.current.forEach((e) => e());
  } }), []), U2 = t.useMemo(() => ({ value: (e, a, s) => {
    var i;
    a !== ((i = d.current.get(e)) == null ? void 0 : i.value) && (d.current.set(e, { value: a, keywords: s }), n.current.filtered.items.set(e, te(a, s)), v(2, () => {
      z(), E.emit();
    }));
  }, item: (e, a) => (u2.current.add(e), a && (c.current.has(a) ? c.current.get(a).add(e) : c.current.set(a, /* @__PURE__ */ new Set([e]))), v(3, () => {
    J2(), z(), n.current.value || W2(), E.emit();
  }), () => {
    d.current.delete(e), u2.current.delete(e), n.current.filtered.items.delete(e);
    let s = M();
    v(4, () => {
      J2(), (s == null ? void 0 : s.getAttribute("id")) === e && W2(), E.emit();
    });
  }), group: (e) => (c.current.has(e) || c.current.set(e, /* @__PURE__ */ new Set()), () => {
    d.current.delete(e), c.current.delete(e);
  }), filter: () => p2.current.shouldFilter, label: b || r["aria-label"], getDisablePointerSelection: () => p2.current.disablePointerSelection, listId: $2, inputId: _, labelId: q, listInnerRef: I }), []);
  function te(e, a) {
    var i, l;
    let s = (l = (i = p2.current) == null ? void 0 : i.filter) != null ? l : Re;
    return e ? s(e, n.current.search, a) : 0;
  }
  function z() {
    if (!n.current.search || p2.current.shouldFilter === false) return;
    let e = n.current.filtered.items, a = [];
    n.current.filtered.groups.forEach((i) => {
      let l = c.current.get(i), g = 0;
      l.forEach((y) => {
        let h = e.get(y);
        g = Math.max(h, g);
      }), a.push([i, g]);
    });
    let s = I.current;
    V().sort((i, l) => {
      var h, F;
      let g = i.getAttribute("id"), y = l.getAttribute("id");
      return ((h = e.get(y)) != null ? h : 0) - ((F = e.get(g)) != null ? F : 0);
    }).forEach((i) => {
      let l = i.closest(Y2);
      l ? l.appendChild(i.parentElement === l ? i : i.closest(`${Y2} > *`)) : s.appendChild(i.parentElement === s ? i : i.closest(`${Y2} > *`));
    }), a.sort((i, l) => l[1] - i[1]).forEach((i) => {
      var g;
      let l = (g = I.current) == null ? void 0 : g.querySelector(`${N}[${T}="${encodeURIComponent(i[0])}"]`);
      l == null || l.parentElement.appendChild(l);
    });
  }
  function W2() {
    let e = V().find((s) => s.getAttribute("aria-disabled") !== "true"), a = e == null ? void 0 : e.getAttribute(T);
    E.setState("value", a || void 0);
  }
  function J2() {
    var a, s, i, l;
    if (!n.current.search || p2.current.shouldFilter === false) {
      n.current.filtered.count = u2.current.size;
      return;
    }
    n.current.filtered.groups = /* @__PURE__ */ new Set();
    let e = 0;
    for (let g of u2.current) {
      let y = (s = (a = d.current.get(g)) == null ? void 0 : a.value) != null ? s : "", h = (l = (i = d.current.get(g)) == null ? void 0 : i.keywords) != null ? l : [], F = te(y, h);
      n.current.filtered.items.set(g, F), F > 0 && e++;
    }
    for (let [g, y] of c.current) for (let h of y) if (n.current.filtered.items.get(h) > 0) {
      n.current.filtered.groups.add(g);
      break;
    }
    n.current.filtered.count = e;
  }
  function ne() {
    var a, s, i;
    let e = M();
    e && (((a = e.parentElement) == null ? void 0 : a.firstChild) === e && ((i = (s = e.closest(N)) == null ? void 0 : s.querySelector(be)) == null || i.scrollIntoView({ block: "nearest" })), e.scrollIntoView({ block: "nearest" }));
  }
  function M() {
    var e;
    return (e = I.current) == null ? void 0 : e.querySelector(`${le}[aria-selected="true"]`);
  }
  function V() {
    var e;
    return Array.from(((e = I.current) == null ? void 0 : e.querySelectorAll(ce)) || []);
  }
  function X3(e) {
    let s = V()[e];
    s && E.setState("value", s.getAttribute(T));
  }
  function Q(e) {
    var g;
    let a = M(), s = V(), i = s.findIndex((y) => y === a), l = s[i + e];
    (g = p2.current) != null && g.loop && (l = i + e < 0 ? s[s.length - 1] : i + e === s.length ? s[0] : s[i + e]), l && E.setState("value", l.getAttribute(T));
  }
  function re(e) {
    let a = M(), s = a == null ? void 0 : a.closest(N), i;
    for (; s && !i; ) s = e > 0 ? we(s, N) : De(s, N), i = s == null ? void 0 : s.querySelector(ce);
    i ? E.setState("value", i.getAttribute(T)) : Q(e);
  }
  let oe = () => X3(V().length - 1), ie = (e) => {
    e.preventDefault(), e.metaKey ? oe() : e.altKey ? re(1) : Q(1);
  }, se = (e) => {
    e.preventDefault(), e.metaKey ? X3(0) : e.altKey ? re(-1) : Q(-1);
  };
  return t.createElement(Primitive.div, { ref: o, tabIndex: -1, ...O, "cmdk-root": "", onKeyDown: (e) => {
    var s;
    (s = O.onKeyDown) == null || s.call(O, e);
    let a = e.nativeEvent.isComposing || e.keyCode === 229;
    if (!(e.defaultPrevented || a)) switch (e.key) {
      case "n":
      case "j": {
        j && e.ctrlKey && ie(e);
        break;
      }
      case "ArrowDown": {
        ie(e);
        break;
      }
      case "p":
      case "k": {
        j && e.ctrlKey && se(e);
        break;
      }
      case "ArrowUp": {
        se(e);
        break;
      }
      case "Home": {
        e.preventDefault(), X3(0);
        break;
      }
      case "End": {
        e.preventDefault(), oe();
        break;
      }
      case "Enter": {
        e.preventDefault();
        let i = M();
        if (i) {
          let l = new Event(Z);
          i.dispatchEvent(l);
        }
      }
    }
  } }, t.createElement("label", { "cmdk-label": "", htmlFor: U2.inputId, id: U2.labelId, style: Te }, b), B2(r, (e) => t.createElement(de.Provider, { value: E }, t.createElement(ue.Provider, { value: U2 }, e))));
});
var he = t.forwardRef((r, o) => {
  var _, I;
  let n = useId(), u2 = t.useRef(null), c = t.useContext(fe), d = K2(), f = pe(r), p2 = (I = (_ = f.current) == null ? void 0 : _.forceMount) != null ? I : c == null ? void 0 : c.forceMount;
  k2(() => {
    if (!p2) return d.item(n, c == null ? void 0 : c.id);
  }, [p2]);
  let b = ve(n, u2, [r.value, r.children, u2], r.keywords), m2 = ee(), R = P((v) => v.value && v.value === b.current), x = P((v) => p2 || d.filter() === false ? true : v.search ? v.filtered.items.get(n) > 0 : true);
  t.useEffect(() => {
    let v = u2.current;
    if (!(!v || r.disabled)) return v.addEventListener(Z, C), () => v.removeEventListener(Z, C);
  }, [x, r.onSelect, r.disabled]);
  function C() {
    var v, E;
    S(), (E = (v = f.current).onSelect) == null || E.call(v, b.current);
  }
  function S() {
    m2.setState("value", b.current, true);
  }
  if (!x) return null;
  let { disabled: A, value: ge, onSelect: j, forceMount: O, keywords: $2, ...q } = r;
  return t.createElement(Primitive.div, { ref: composeRefs(u2, o), ...q, id: n, "cmdk-item": "", role: "option", "aria-disabled": !!A, "aria-selected": !!R, "data-disabled": !!A, "data-selected": !!R, onPointerMove: A || d.getDisablePointerSelection() ? void 0 : S, onClick: A ? void 0 : C }, r.children);
});
var Ee = t.forwardRef((r, o) => {
  let { heading: n, children: u2, forceMount: c, ...d } = r, f = useId(), p2 = t.useRef(null), b = t.useRef(null), m2 = useId(), R = K2(), x = P((S) => c || R.filter() === false ? true : S.search ? S.filtered.groups.has(f) : true);
  k2(() => R.group(f), []), ve(f, p2, [r.value, r.heading, b]);
  let C = t.useMemo(() => ({ id: f, forceMount: c }), [c]);
  return t.createElement(Primitive.div, { ref: composeRefs(p2, o), ...d, "cmdk-group": "", role: "presentation", hidden: x ? void 0 : true }, n && t.createElement("div", { ref: b, "cmdk-group-heading": "", "aria-hidden": true, id: m2 }, n), B2(r, (S) => t.createElement("div", { "cmdk-group-items": "", role: "group", "aria-labelledby": n ? m2 : void 0 }, t.createElement(fe.Provider, { value: C }, S))));
});
var ye = t.forwardRef((r, o) => {
  let { alwaysRender: n, ...u2 } = r, c = t.useRef(null), d = P((f) => !f.search);
  return !n && !d ? null : t.createElement(Primitive.div, { ref: composeRefs(c, o), ...u2, "cmdk-separator": "", role: "separator" });
});
var Se = t.forwardRef((r, o) => {
  let { onValueChange: n, ...u2 } = r, c = r.value != null, d = ee(), f = P((m2) => m2.search), p2 = P((m2) => m2.selectedItemId), b = K2();
  return t.useEffect(() => {
    r.value != null && d.setState("search", r.value);
  }, [r.value]), t.createElement(Primitive.input, { ref: o, ...u2, "cmdk-input": "", autoComplete: "off", autoCorrect: "off", spellCheck: false, "aria-autocomplete": "list", role: "combobox", "aria-expanded": true, "aria-controls": b.listId, "aria-labelledby": b.labelId, "aria-activedescendant": p2, id: b.inputId, type: "text", value: c ? r.value : f, onChange: (m2) => {
    c || d.setState("search", m2.target.value), n == null || n(m2.target.value);
  } });
});
var Ce = t.forwardRef((r, o) => {
  let { children: n, label: u2 = "Suggestions", ...c } = r, d = t.useRef(null), f = t.useRef(null), p2 = P((m2) => m2.selectedItemId), b = K2();
  return t.useEffect(() => {
    if (f.current && d.current) {
      let m2 = f.current, R = d.current, x, C = new ResizeObserver(() => {
        x = requestAnimationFrame(() => {
          let S = m2.offsetHeight;
          R.style.setProperty("--cmdk-list-height", S.toFixed(1) + "px");
        });
      });
      return C.observe(m2), () => {
        cancelAnimationFrame(x), C.unobserve(m2);
      };
    }
  }, []), t.createElement(Primitive.div, { ref: composeRefs(d, o), ...c, "cmdk-list": "", role: "listbox", tabIndex: -1, "aria-activedescendant": p2, "aria-label": u2, id: b.listId }, B2(r, (m2) => t.createElement("div", { ref: composeRefs(f, b.listInnerRef), "cmdk-list-sizer": "" }, m2)));
});
var xe = t.forwardRef((r, o) => {
  let { open: n, onOpenChange: u2, overlayClassName: c, contentClassName: d, container: f, ...p2 } = r;
  return t.createElement(Root, { open: n, onOpenChange: u2 }, t.createElement(Portal, { container: f }, t.createElement(Overlay, { "cmdk-overlay": "", className: c }), t.createElement(Content, { "aria-label": r.label, "cmdk-dialog": "", className: d }, t.createElement(me, { ref: o, ...p2 }))));
});
var Ie = t.forwardRef((r, o) => P((u2) => u2.filtered.count === 0) ? t.createElement(Primitive.div, { ref: o, ...r, "cmdk-empty": "", role: "presentation" }) : null);
var Pe = t.forwardRef((r, o) => {
  let { progress: n, children: u2, label: c = "Loading...", ...d } = r;
  return t.createElement(Primitive.div, { ref: o, ...d, "cmdk-loading": "", role: "progressbar", "aria-valuenow": n, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": c }, B2(r, (f) => t.createElement("div", { "aria-hidden": true }, f)));
});
var _e = Object.assign(me, { List: Ce, Item: he, Input: Se, Group: Ee, Separator: ye, Dialog: xe, Empty: Ie, Loading: Pe });
function we(r, o) {
  let n = r.nextElementSibling;
  for (; n; ) {
    if (n.matches(o)) return n;
    n = n.nextElementSibling;
  }
}
function De(r, o) {
  let n = r.previousElementSibling;
  for (; n; ) {
    if (n.matches(o)) return n;
    n = n.previousElementSibling;
  }
}
function pe(r) {
  let o = t.useRef(r);
  return k2(() => {
    o.current = r;
  }), o;
}
var k2 = typeof window == "undefined" ? t.useEffect : t.useLayoutEffect;
function L(r) {
  let o = t.useRef();
  return o.current === void 0 && (o.current = r()), o;
}
function P(r) {
  let o = ee(), n = () => r(o.snapshot());
  return t.useSyncExternalStore(o.subscribe, n, n);
}
function ve(r, o, n, u2 = []) {
  let c = t.useRef(), d = K2();
  return k2(() => {
    var b;
    let f = (() => {
      var m2;
      for (let R of n) {
        if (typeof R == "string") return R.trim();
        if (typeof R == "object" && "current" in R) return R.current ? (m2 = R.current.textContent) == null ? void 0 : m2.trim() : c.current;
      }
    })(), p2 = u2.map((m2) => m2.trim());
    d.value(r, f, p2), (b = o.current) == null || b.setAttribute(T, f), c.current = f;
  }), c;
}
var ke = () => {
  let [r, o] = t.useState(), n = L(() => /* @__PURE__ */ new Map());
  return k2(() => {
    n.current.forEach((u2) => u2()), n.current = /* @__PURE__ */ new Map();
  }, [r]), (u2, c) => {
    n.current.set(u2, c), o({});
  };
};
function Me(r) {
  let o = r.type;
  return typeof o == "function" ? o(r.props) : "render" in o ? o.render(r.props) : r;
}
function B2({ asChild: r, children: o }, n) {
  return r && t.isValidElement(o) ? t.cloneElement(Me(o), { ref: o.ref }, n(o.props.children)) : n(o);
}
var Te = { position: "absolute", width: "1px", height: "1px", padding: "0", margin: "-1px", overflow: "hidden", clip: "rect(0, 0, 0, 0)", whiteSpace: "nowrap", borderWidth: "0" };

// src/components/ui/input-group.tsx
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function InputGroup({ className, ...props }) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "div",
    {
      "data-slot": "input-group",
      role: "group",
      className: cn(
        "border-input dark:bg-input/30 has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[[data-slot][aria-invalid=true]]:border-destructive dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 h-9 rounded-md border shadow-xs transition-[color,box-shadow] has-[[data-slot=input-group-control]:focus-visible]:ring-[3px] has-[[data-slot][aria-invalid=true]]:ring-[3px] has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pr-1.5 has-[>[data-align=inline-start]]:[&>input]:pl-1.5 [[data-slot=combobox-content]_&]:focus-within:border-inherit [[data-slot=combobox-content]_&]:focus-within:ring-0 group/input-group relative flex w-full min-w-0 items-center outline-none has-[>textarea]:h-auto",
        className
      ),
      ...props
    }
  );
}
var inputGroupAddonVariants = cva(
  "text-muted-foreground h-auto gap-2 py-1.5 text-sm font-medium group-data-[disabled=true]/input-group:opacity-50 [&>kbd]:rounded-[calc(var(--radius)-5px)] [&>svg:not([class*='size-'])]:size-4 flex cursor-text items-center justify-center select-none",
  {
    variants: {
      align: {
        "inline-start": "pl-2 has-[>button]:ml-[-0.25rem] has-[>kbd]:ml-[-0.15rem] order-first",
        "inline-end": "pr-2 has-[>button]:mr-[-0.25rem] has-[>kbd]:mr-[-0.15rem] order-last",
        "block-start": "px-2.5 pt-2 group-has-[>input]/input-group:pt-2 [.border-b]:pb-2 order-first w-full justify-start",
        "block-end": "px-2.5 pb-2 group-has-[>input]/input-group:pb-2 [.border-t]:pt-2 order-last w-full justify-start"
      }
    },
    defaultVariants: {
      align: "inline-start"
    }
  }
);
function InputGroupAddon({
  className,
  align = "inline-start",
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "div",
    {
      role: "group",
      "data-slot": "input-group-addon",
      "data-align": align,
      className: cn(inputGroupAddonVariants({ align }), className),
      onClick: (e) => {
        if (e.target.closest("button")) {
          return;
        }
        e.currentTarget.parentElement?.querySelector("input")?.focus();
      },
      ...props
    }
  );
}
var inputGroupButtonVariants = cva(
  "gap-2 text-sm shadow-none flex items-center",
  {
    variants: {
      size: {
        xs: "h-6 gap-1 rounded-[calc(var(--radius)-5px)] px-1.5 [&>svg:not([class*='size-'])]:size-3.5",
        sm: "",
        "icon-xs": "size-6 rounded-[calc(var(--radius)-5px)] p-0 has-[>svg]:p-0",
        "icon-sm": "size-8 p-0 has-[>svg]:p-0"
      }
    },
    defaultVariants: {
      size: "xs"
    }
  }
);

// src/components/ui/command.tsx
var import_lucide_react = __toESM(require_lucide_react(), 1);
var import_jsx_runtime2 = __toESM(require_jsx_runtime(), 1);
function Command({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    _e,
    {
      "data-slot": "command",
      className: cn(
        "bg-popover text-popover-foreground rounded-xl! p-1 flex size-full flex-col overflow-hidden",
        className
      ),
      ...props
    }
  );
}
function CommandInput({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { "data-slot": "command-input-wrapper", className: "p-1 pb-0", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(InputGroup, { className: "bg-input/30 border-input/30 h-8! rounded-lg! shadow-none! *:data-[slot=input-group-addon]:pl-2!", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      _e.Input,
      {
        "data-slot": "command-input",
        className: cn(
          "w-full text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
          className
        ),
        ...props
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(InputGroupAddon, { children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.SearchIcon, { className: "size-4 shrink-0 opacity-50" }) })
  ] }) });
}
function CommandList({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    _e.List,
    {
      "data-slot": "command-list",
      className: cn(
        "no-scrollbar max-h-72 scroll-py-1 outline-none overflow-x-hidden overflow-y-auto",
        className
      ),
      ...props
    }
  );
}
function CommandEmpty({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    _e.Empty,
    {
      "data-slot": "command-empty",
      className: cn("py-6 text-center text-sm", className),
      ...props
    }
  );
}
function CommandGroup({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
    _e.Group,
    {
      "data-slot": "command-group",
      className: cn("text-foreground [&_[cmdk-group-heading]]:text-muted-foreground overflow-hidden p-1 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium", className),
      ...props
    }
  );
}
function CommandItem({
  className,
  children,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
    _e.Item,
    {
      "data-slot": "command-item",
      className: cn(
        "data-selected:bg-muted data-selected:text-foreground data-selected:**:[svg]:text-foreground relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none [&_svg:not([class*='size-'])]:size-4 [[data-slot=dialog-content]_&]:rounded-lg! group/command-item data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
        className
      ),
      ...props,
      children: [
        children,
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_lucide_react.CheckIcon, { className: "ml-auto opacity-0 group-has-[[data-slot=command-shortcut]]/command-item:hidden group-data-[checked=true]/command-item:opacity-100" })
      ]
    }
  );
}

// src/components/ui/popover.tsx
var import_jsx_runtime3 = __toESM(require_jsx_runtime(), 1);
function Popover({
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(dist_exports.Root, { "data-slot": "popover", ...props });
}
function PopoverTrigger({
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(dist_exports.Trigger, { "data-slot": "popover-trigger", ...props });
}
function PopoverContent({
  className,
  align = "center",
  sideOffset = 4,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(dist_exports.Portal, { children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    dist_exports.Content,
    {
      "data-slot": "popover-content",
      align,
      sideOffset,
      className: cn(
        "bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 ring-foreground/10 flex flex-col gap-4 rounded-md p-4 text-sm shadow-md ring-1 duration-100 z-50 w-72 origin-(--radix-popover-content-transform-origin) outline-hidden",
        className
      ),
      ...props
    }
  ) });
}

// src/components/VendasCalendar.tsx
var import_react = __toESM(require_react(), 1);
var import_lucide_react2 = __toESM(require_lucide_react(), 1);
var import_jsx_runtime4 = __toESM(require_jsx_runtime(), 1);
var DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "S\xE1b"];
var MESES = ["Janeiro", "Fevereiro", "Mar\xE7o", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
function formatCurrency(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}
function parseMonth(ym) {
  const [y, m2] = ym.split("-").map(Number);
  return { year: y, month: m2 - 1 };
}
function VendasCalendar({ vendas, selectedMonth, onPrev, onNext, onToday, onOrderClick }) {
  const { year, month } = parseMonth(selectedMonth);
  const pedidosPorDia = (0, import_react.useMemo)(() => {
    const map = /* @__PURE__ */ new Map();
    vendas.forEach((v) => {
      if (!v.dataEntrega) return;
      if (v.dataEntrega.slice(0, 7) !== selectedMonth) return;
      const day = Number(v.dataEntrega.slice(8, 10));
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(v);
    });
    map.forEach((lista) => lista.sort((a, b) => b.valorTotal - a.valorTotal));
    return map;
  }, [vendas, selectedMonth]);
  const celulas = (0, import_react.useMemo)(() => {
    const primeiroDiaSemana = new Date(year, month, 1).getDay();
    const diasNoMes = new Date(year, month + 1, 0).getDate();
    const arr = [];
    for (let i = 0; i < primeiroDiaSemana; i++) arr.push(null);
    for (let d = 1; d <= diasNoMes; d++) arr.push(d);
    while (arr.length % 7 !== 0 || arr.length < 42) arr.push(null);
    return arr.slice(0, 42);
  }, [year, month]);
  const hoje = /* @__PURE__ */ new Date();
  const isMesAtual = hoje.getFullYear() === year && hoje.getMonth() === month;
  const hojeDia = isMesAtual ? hoje.getDate() : -1;
  const totalPedidosMes = Array.from(pedidosPorDia.values()).reduce((s, l) => s + l.length, 0);
  const faturamentoMes = Array.from(pedidosPorDia.values()).flat().reduce((s, v) => s + v.valorTotal, 0);
  const diasComEntrega = pedidosPorDia.size;
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "bg-card rounded-xl border border-border overflow-hidden", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-border bg-muted/30", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_lucide_react2.CalendarDays, { className: "w-5 h-5 text-primary" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("h2", { className: "text-lg font-bold text-foreground leading-tight", children: [
            MESES[month],
            " ",
            year
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("p", { className: "text-xs text-muted-foreground", children: [
            totalPedidosMes,
            " pedido",
            totalPedidosMes === 1 ? "" : "s",
            " \xB7 ",
            diasComEntrega,
            " dia",
            diasComEntrega === 1 ? "" : "s",
            " com entrega \xB7 ",
            formatCurrency(faturamentoMes)
          ] })
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(Button, { variant: "outline", size: "sm", onClick: onToday, children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_lucide_react2.CalendarDays, { className: "w-3.5 h-3.5 mr-1.5" }),
          " Hoje"
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex items-center", children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { variant: "outline", size: "icon", className: "h-8 w-8 rounded-r-none", onClick: onPrev, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_lucide_react2.ChevronLeft, { className: "w-4 h-4" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Button, { variant: "outline", size: "icon", className: "h-8 w-8 rounded-l-none border-l-0", onClick: onNext, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_lucide_react2.ChevronRight, { className: "w-4 h-4" }) })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "grid grid-cols-7 border-b border-border bg-muted/20", children: DIAS_SEMANA.map((d, i) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
      "div",
      {
        className: `px-2 py-2 text-[11px] font-semibold uppercase tracking-wide text-center ${i === 0 || i === 6 ? "text-muted-foreground" : "text-muted-foreground"}`,
        children: d
      },
      d
    )) }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "grid grid-cols-7 auto-rows-fr", children: celulas.map((dia, idx) => {
      const isWeekend = idx % 7 === 0 || idx % 7 === 6;
      if (dia === null) {
        return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: `min-h-[120px] border-b border-r border-border/60 ${isWeekend ? "bg-muted/10" : ""}` }, idx);
      }
      const pedidos = pedidosPorDia.get(dia) || [];
      const isToday = dia === hojeDia;
      const maxVisiveis = 3;
      const extras = pedidos.length - maxVisiveis;
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
        "div",
        {
          className: `min-h-[120px] border-b border-r border-border/60 p-1.5 flex flex-col gap-1 transition-colors group ${isWeekend ? "bg-muted/10" : ""} ${isToday ? "bg-primary/5" : ""} hover:bg-muted/20`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex items-center justify-between", children: [
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
                "span",
                {
                  className: `flex items-center justify-center text-xs font-semibold w-6 h-6 rounded-full ${isToday ? "bg-primary text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"}`,
                  children: dia
                }
              ),
              pedidos.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full", children: pedidos.length })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex flex-col gap-1 overflow-hidden", children: [
              pedidos.slice(0, maxVisiveis).map((v) => /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                "button",
                {
                  onClick: () => onOrderClick(v),
                  className: "text-left w-full bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-md px-1.5 py-1 transition-colors",
                  title: `${v.clienteNome} \xB7 ${formatCurrency(v.valorTotal)}`,
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "flex items-center gap-1 min-w-0", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_lucide_react2.Truck, { className: "w-2.5 h-2.5 text-primary shrink-0" }),
                      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "text-[11px] font-semibold text-primary truncate leading-tight", children: v.clienteNome })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("p", { className: "text-[10px] font-medium text-foreground/70 leading-tight", children: [
                      formatCurrency(v.valorTotal),
                      " \xB7 ",
                      (v.totalKg / 1e3).toFixed(1),
                      "t"
                    ] })
                  ]
                },
                v.id
              )),
              extras > 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
                "button",
                {
                  onClick: () => pedidos[0] && onOrderClick(pedidos[0]),
                  className: "text-[10px] font-medium text-muted-foreground hover:text-foreground px-1.5 text-center",
                  children: [
                    "+ ",
                    extras,
                    " outro",
                    extras === 1 ? "" : "s"
                  ]
                }
              ),
              pedidos.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "flex-1 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_lucide_react2.Building2, { className: "w-3.5 h-3.5 text-muted-foreground/40" }) })
            ] })
          ]
        },
        idx
      );
    }) })
  ] });
}

// src/pages/Vendas.tsx
var import_lucide_react3 = __toESM(require_lucide_react(), 1);
var import_jsx_runtime5 = __toESM(require_jsx_runtime(), 1);
var MATERIAIS = ["LINEAR", "CONVENCIONAL", "METALOCENO", "INDUSTRIAL", "ALTA", "CRISTAL", "LEITOSO", "COLORIDO", "EVA", "PP", "STRETCH", "PIGMENTO", "CANELA"];
var MESES2 = ["Janeiro", "Fevereiro", "Mar\xE7o", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
function monthKeyOf(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
var CURRENT_MONTH_KEY = monthKeyOf(/* @__PURE__ */ new Date());
function formatMonthLabel(ym) {
  const [y, m2] = ym.split("-");
  return `${MESES2[Number(m2) - 1]} ${y}`;
}
function formatCurrency2(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}
function isImage(url) {
  return /\.(jpg|jpeg|png|webp|gif)$/i.test(url);
}
var IPI = 0.05;
function calcTotal(mats) {
  return mats.reduce((s, m2) => s + m2.quantidade * m2.valorKg, 0);
}
function calcKg(mats) {
  return mats.reduce((s, m2) => s + m2.quantidade, 0);
}
function Vendas() {
  const { currentUser, data, addVenda, deleteVenda, updateVenda } = useApp();
  const location = (0, import_react_router_dom.useLocation)();
  const [confirmDeleteId, setConfirmDeleteId] = (0, import_react2.useState)(null);
  const [formOpen, setFormOpen] = (0, import_react2.useState)(() => {
    const s = location.state;
    return !!(s?.openForm && s.leadId);
  });
  const [editingVenda, setEditingVenda] = (0, import_react2.useState)(null);
  const [search, setSearch] = (0, import_react2.useState)("");
  const [filterVendedor, setFilterVendedor] = (0, import_react2.useState)("");
  const [previewVenda, setPreviewVenda] = (0, import_react2.useState)(null);
  const [selectedFile, setSelectedFile] = (0, import_react2.useState)(null);
  const [uploading, setUploading] = (0, import_react2.useState)(false);
  const [empresaPopoverOpen, setEmpresaPopoverOpen] = (0, import_react2.useState)(false);
  const fileInputRef = (0, import_react2.useRef)(null);
  const [selectedMonth, setSelectedMonth] = (0, import_react2.useState)(CURRENT_MONTH_KEY);
  const [view, setView] = (0, import_react2.useState)("tabela");
  const [calendarPedido, setCalendarPedido] = (0, import_react2.useState)(null);
  const emptyForm = () => ({
    leadId: "",
    clienteId: "",
    clienteNome: "",
    dataEmissao: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
    dataEntrega: "",
    prazoPagamento: "30 DDL",
    materiais: [],
    observacoes: "",
    vendedorId: currentUser?.id || ""
  });
  const [form, setForm] = (0, import_react2.useState)(() => {
    const state = location.state;
    const base = emptyForm();
    if (state?.openForm && state.leadId) {
      return { ...base, leadId: state.leadId, clienteNome: state.empresa || "", prazoPagamento: state.condicaoPagamento || base.prazoPagamento };
    }
    return base;
  });
  (0, import_react2.useEffect)(() => {
    const state = location.state;
    if (state?.openForm) {
      window.history.replaceState({}, document.title);
    }
  }, []);
  const valorBase = calcTotal(form.materiais);
  const valorIPI = valorBase * IPI;
  const valorTotal = valorBase + valorIPI;
  const totalKg = calcKg(form.materiais);
  const isAdmin = currentUser?.role === "gestor";
  const vendas = isAdmin ? data.vendas.filter((v) => filterVendedor ? v.vendedorId === filterVendedor : true) : data.vendas.filter((v) => v.vendedorId === currentUser?.id);
  const monthOptions = (0, import_react2.useMemo)(() => {
    const set = /* @__PURE__ */ new Set();
    set.add(CURRENT_MONTH_KEY);
    const now = /* @__PURE__ */ new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      set.add(monthKeyOf(d));
    }
    data.vendas.forEach((v) => {
      if (v.dataEmissao) set.add(v.dataEmissao.slice(0, 7));
    });
    return Array.from(set).sort().reverse();
  }, [data.vendas]);
  const filteredVendas = vendas.filter((v) => {
    const q = search.toLowerCase();
    const matchesSearch = !search || v.clienteNome.toLowerCase().includes(q);
    const matchesMonth = v.dataEmissao ? v.dataEmissao.slice(0, 7) === selectedMonth : false;
    return matchesSearch && matchesMonth;
  });
  const totalReais = filteredVendas.reduce((s, v) => s + v.valorTotal, 0);
  const totalKgAll = filteredVendas.reduce((s, v) => s + v.totalKg, 0);
  const shiftMonth = (delta) => {
    const [y, m2] = selectedMonth.split("-").map(Number);
    const d = new Date(y, m2 - 1 + delta, 1);
    setSelectedMonth(monthKeyOf(d));
  };
  const goToToday = () => setSelectedMonth(CURRENT_MONTH_KEY);
  const vendasCalendario = vendas.filter(
    (v) => !!v.dataEntrega && (!search || v.clienteNome.toLowerCase().includes(search.toLowerCase()))
  );
  const addMaterial = () => {
    setForm((f) => ({ ...f, materiais: [...f.materiais, { material: "LINEAR", quantidade: 0, valorKg: 0 }] }));
  };
  const removeMaterial = (idx) => {
    setForm((f) => ({ ...f, materiais: f.materiais.filter((_, i) => i !== idx) }));
  };
  const updateMaterial = (idx, field, value) => {
    setForm((f) => ({
      ...f,
      materiais: f.materiais.map(
        (m2, i) => i === idx ? { ...m2, [field]: field === "material" ? value : Number(value) } : m2
      )
    }));
  };
  const STATUS_VENDA = ["qualificado", "negociacao", "negociacao_perdida"];
  const leadsDisponiveis = data.leads.filter(
    (l) => STATUS_VENDA.includes(l.status) && (isAdmin ? true : l.responsavelId === currentUser?.id)
  );
  const handleClienteChange = (leadId) => {
    const lead = leadsDisponiveis.find((l) => l.id === leadId);
    setForm((f) => ({
      ...f,
      leadId,
      clienteId: "",
      clienteNome: lead?.empresa || "",
      prazoPagamento: lead?.condicaoPagamento || f.prazoPagamento
    }));
  };
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      alert("Apenas PDF e imagens (JPG, PNG, WEBP, GIF) s\xE3o permitidos.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      alert("O arquivo deve ter no m\xE1ximo 20 MB.");
      return;
    }
    setSelectedFile(file);
  };
  const handleSave = async () => {
    if (!form.leadId && !form.clienteNome) return;
    setUploading(true);
    await addVenda(
      {
        ...form,
        valorTotal,
        totalKg,
        vendedorId: isAdmin ? form.vendedorId || currentUser?.id || "" : currentUser?.id || ""
      },
      selectedFile || void 0
    );
    setUploading(false);
    setFormOpen(false);
    resetForm();
  };
  const handleEditSave = async () => {
    if (!editingVenda) return;
    setUploading(true);
    await updateVenda(
      editingVenda.id,
      {
        clienteNome: form.clienteNome,
        dataEmissao: form.dataEmissao,
        dataEntrega: form.dataEntrega,
        prazoPagamento: form.prazoPagamento,
        materiais: form.materiais,
        observacoes: form.observacoes,
        valorTotal,
        totalKg,
        vendedorId: isAdmin ? form.vendedorId || currentUser?.id || "" : currentUser?.id || ""
      },
      selectedFile || void 0
    );
    setUploading(false);
    setEditingVenda(null);
    resetForm();
  };
  const openEditDialog = (v) => {
    setEditingVenda(v);
    setForm({
      leadId: "",
      clienteId: v.clienteId || "",
      clienteNome: v.clienteNome,
      dataEmissao: v.dataEmissao,
      dataEntrega: v.dataEntrega || "",
      prazoPagamento: v.prazoPagamento,
      materiais: v.materiais.map((m2) => ({
        material: m2.material,
        quantidade: m2.quantidade,
        valorKg: m2.valorKg ?? 0
      })),
      observacoes: v.observacoes || "",
      vendedorId: v.vendedorId
    });
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };
  const resetForm = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setForm(emptyForm());
  };
  const getVendedorName = (id) => data.users.find((u2) => u2.id === id)?.name.split(" ")[0] || id;
  const renderFormContent = (isEdit = false) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(ScrollArea, { className: "max-h-[75vh]", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-5 pr-4", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-1", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Label, { className: "text-xs", children: "Empresa *" }),
      isEdit ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        Input,
        {
          value: form.clienteNome,
          onChange: (e) => setForm((f) => ({ ...f, clienteNome: e.target.value })),
          placeholder: "Nome da empresa"
        }
      ) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Popover, { open: empresaPopoverOpen, onOpenChange: setEmpresaPopoverOpen, children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PopoverTrigger, { asChild: true, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          Button,
          {
            variant: "outline",
            role: "combobox",
            "aria-expanded": empresaPopoverOpen,
            className: "w-full justify-between font-normal",
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: form.clienteNome ? "text-foreground" : "text-muted-foreground", children: form.clienteNome || "Pesquisar empresa..." }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.ChevronsUpDown, { className: "w-4 h-4 shrink-0 text-muted-foreground" })
            ]
          }
        ) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(PopoverContent, { className: "w-full p-0", align: "start", style: { width: "var(--radix-popover-trigger-width)" }, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Command, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(CommandInput, { placeholder: "Digite para pesquisar..." }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(CommandList, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(CommandEmpty, { children: "Nenhuma empresa encontrada." }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(CommandGroup, { children: leadsDisponiveis.map((l) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
              CommandItem,
              {
                value: l.empresa,
                onSelect: () => {
                  handleClienteChange(l.id);
                  setEmpresaPopoverOpen(false);
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Check, { className: `mr-2 h-4 w-4 ${form.leadId === l.id ? "opacity-100" : "opacity-0"}` }),
                  l.empresa
                ]
              },
              l.id
            )) })
          ] })
        ] }) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "grid grid-cols-3 gap-3", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Label, { className: "text-xs", children: "Data de Emiss\xE3o" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { type: "date", value: form.dataEmissao, onChange: (e) => setForm((f) => ({ ...f, dataEmissao: e.target.value })) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Label, { className: "text-xs", children: "Data de Entrega" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { type: "date", value: form.dataEntrega, onChange: (e) => setForm((f) => ({ ...f, dataEntrega: e.target.value })) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Label, { className: "text-xs", children: "Prazo de Pagamento" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { placeholder: "30 DDL, \xC0 vista...", value: form.prazoPagamento, onChange: (e) => setForm((f) => ({ ...f, prazoPagamento: e.target.value })) })
      ] })
    ] }),
    isAdmin && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-1", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Label, { className: "text-xs", children: "Vendedor" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Select, { value: form.vendedorId, onValueChange: (v) => setForm((f) => ({ ...f, vendedorId: v })), children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectValue, { placeholder: "Selecionar..." }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectContent, { children: data.users.map((u2) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectItem, { value: u2.id, children: u2.name }, u2.id)) })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Label, { className: "text-xs", children: "Materiais, Quantidades e Valor por KG" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Button, { type: "button", variant: "outline", size: "sm", onClick: addMaterial, children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Plus, { className: "w-3.5 h-3.5 mr-1" }),
          " Adicionar"
        ] })
      ] }),
      form.materiais.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "grid grid-cols-[1fr_100px_110px_28px] gap-2 px-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "text-[11px] text-muted-foreground font-medium", children: "Material" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "text-[11px] text-muted-foreground font-medium", children: "Quantidade (KG)" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "text-[11px] text-muted-foreground font-medium", children: "Valor por KG (R$)" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", {})
      ] }),
      form.materiais.map((m2, idx) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "grid grid-cols-[1fr_100px_110px_28px] gap-2 items-center", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Select, { value: m2.material, onValueChange: (v) => updateMaterial(idx, "material", v), children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectTrigger, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectValue, {}) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectContent, { children: MATERIAIS.map((mat) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectItem, { value: mat, children: mat }, mat)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          Input,
          {
            type: "number",
            placeholder: "0",
            value: m2.quantidade || "",
            onChange: (e) => updateMaterial(idx, "quantidade", e.target.value)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
          Input,
          {
            type: "number",
            placeholder: "0,00",
            step: "0.01",
            value: m2.valorKg || "",
            onChange: (e) => updateMaterial(idx, "valorKg", e.target.value)
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { type: "button", variant: "ghost", size: "icon", className: "h-7 w-7", onClick: () => removeMaterial(idx), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.X, { className: "w-3.5 h-3.5" }) })
      ] }, idx)),
      form.materiais.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "bg-muted rounded-lg px-4 py-3 space-y-2 mt-1", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex gap-6", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-[11px] text-muted-foreground", children: "Total KG" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "text-sm font-bold text-foreground", children: [
                totalKg.toLocaleString(),
                " kg"
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-[11px] text-muted-foreground", children: "Subtotal" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-sm font-medium text-foreground", children: formatCurrency2(valorBase) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-[11px] text-muted-foreground", children: "IPI (5%)" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "text-sm font-medium text-foreground", children: [
                "+ ",
                formatCurrency2(valorIPI)
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "text-right", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-[11px] text-muted-foreground font-medium", children: "Total com IPI" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-base font-bold text-primary", children: formatCurrency2(valorTotal) })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "border-t border-border/50 pt-2 flex items-center justify-between", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-[11px] text-muted-foreground", children: "Pre\xE7o m\xE9dio/KG (sem IPI)" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-xs font-medium text-foreground", children: totalKg > 0 ? `R$ ${(valorBase / totalKg).toFixed(2)}` : "\u2014" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-1", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Label, { className: "text-xs", children: "Observa\xE7\xF5es" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Textarea, { rows: 2, value: form.observacoes, onChange: (e) => setForm((f) => ({ ...f, observacoes: e.target.value })) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-1", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Label, { className: "text-xs", children: isEdit ? "Substituir Arquivo do Pedido (opcional)" : "Arquivo do Pedido" }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "div",
        {
          className: "border-2 border-dashed border-border rounded-xl p-5 flex flex-col items-center gap-2 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors",
          onClick: () => fileInputRef.current?.click(),
          children: selectedFile ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex items-center gap-3 w-full", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0", children: selectedFile.type === "application/pdf" ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.FileText, { className: "w-4 h-4 text-primary" }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Image, { className: "w-4 h-4 text-primary" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex-1 min-w-0", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-sm font-medium text-foreground truncate", children: selectedFile.name }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "text-xs text-muted-foreground", children: [
                (selectedFile.size / 1024).toFixed(0),
                " KB"
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              "button",
              {
                type: "button",
                className: "shrink-0 text-muted-foreground hover:text-destructive transition-colors",
                onClick: (e) => {
                  e.stopPropagation();
                  setSelectedFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                },
                children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.X, { className: "w-4 h-4" })
              }
            )
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(import_jsx_runtime5.Fragment, { children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-10 h-10 rounded-xl bg-muted flex items-center justify-center", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Upload, { className: "w-5 h-5 text-muted-foreground" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "text-center", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-sm font-medium text-foreground", children: isEdit ? "Clique para substituir o arquivo" : "Clique para anexar o pedido" }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-xs text-muted-foreground mt-0.5", children: "PDF ou imagem \xB7 m\xE1x. 20 MB" })
            ] })
          ] })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "input",
        {
          ref: fileInputRef,
          type: "file",
          accept: "application/pdf,image/jpeg,image/png,image/webp,image/gif",
          className: "hidden",
          onChange: handleFileChange
        }
      )
    ] })
  ] }) });
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "p-6 space-y-5", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex items-center justify-between", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("h1", { className: "text-2xl font-bold text-foreground", children: "Vendas" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "text-muted-foreground text-sm mt-0.5", children: [
          filteredVendas.length,
          " pedido",
          filteredVendas.length === 1 ? "" : "s",
          " em ",
          formatMonthLabel(selectedMonth)
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Button, { onClick: () => {
        resetForm();
        setFormOpen(true);
      }, children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Plus, { className: "w-4 h-4 mr-1.5" }),
        " Registrar Venda"
      ] })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-4", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(CardContent, { className: "p-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-xs text-muted-foreground", children: "Faturamento" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-xl font-bold text-foreground mt-1", children: formatCurrency2(totalReais) })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(CardContent, { className: "p-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-xs text-muted-foreground", children: "Total KG" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "text-xl font-bold text-foreground mt-1", children: [
          (totalKgAll / 1e3).toFixed(1),
          "t"
        ] })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(CardContent, { className: "p-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-xs text-muted-foreground", children: "Pedidos" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-xl font-bold text-foreground mt-1", children: filteredVendas.length })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(CardContent, { className: "p-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-xs text-muted-foreground", children: "Ticket M\xE9dio" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-xl font-bold text-foreground mt-1", children: filteredVendas.length ? formatCurrency2(totalReais / filteredVendas.length) : "R$ 0" })
      ] }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex flex-wrap gap-2", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Select, { value: selectedMonth, onValueChange: setSelectedMonth, children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(SelectTrigger, { className: "w-44", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Calendar, { className: "w-3.5 h-3.5 mr-1" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectValue, { placeholder: "M\xEAs" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectContent, { children: monthOptions.map((ym) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectItem, { value: ym, children: formatMonthLabel(ym) }, ym)) })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "relative flex-1 min-w-48", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Search, { className: "absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Input, { placeholder: "Buscar por empresa...", value: search, onChange: (e) => setSearch(e.target.value), className: "pl-9" })
      ] }),
      isAdmin && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Select, { value: filterVendedor || "all", onValueChange: (v) => setFilterVendedor(v === "all" ? "" : v), children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(SelectTrigger, { className: "w-44", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Filter, { className: "w-3.5 h-3.5 mr-1" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectValue, { placeholder: "Todos vendedores" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(SelectContent, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectItem, { value: "all", children: "Todos" }),
          data.users.map((u2) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(SelectItem, { value: u2.id, children: u2.name }, u2.id))
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "ml-auto flex items-center bg-muted rounded-lg p-0.5 border border-border", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "button",
          {
            onClick: () => setView("tabela"),
            className: `flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${view === "tabela" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Table2, { className: "w-3.5 h-3.5" }),
              " Tabela"
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
          "button",
          {
            onClick: () => setView("calendario"),
            className: `flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${view === "calendario" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`,
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.CalendarDays, { className: "w-3.5 h-3.5" }),
              " Calend\xE1rio"
            ]
          }
        )
      ] })
    ] }),
    view === "calendario" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
      VendasCalendar,
      {
        vendas: vendasCalendario,
        selectedMonth,
        onPrev: () => shiftMonth(-1),
        onNext: () => shiftMonth(1),
        onToday: goToToday,
        onOrderClick: (v) => setCalendarPedido(v)
      }
    ),
    view === "tabela" && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "bg-card rounded-xl border border-border overflow-hidden", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "overflow-x-auto", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("table", { className: "w-full text-sm", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("tr", { className: "border-b border-border bg-muted/40", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("th", { className: "text-left px-4 py-3 text-xs font-semibold text-muted-foreground", children: "Empresa" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("th", { className: "text-left px-4 py-3 text-xs font-semibold text-muted-foreground", children: "Materiais" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("th", { className: "text-left px-4 py-3 text-xs font-semibold text-muted-foreground", children: "Total KG" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("th", { className: "text-left px-4 py-3 text-xs font-semibold text-muted-foreground", children: "Valor" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("th", { className: "text-left px-4 py-3 text-xs font-semibold text-muted-foreground", children: "Emiss\xE3o" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("th", { className: "text-left px-4 py-3 text-xs font-semibold text-muted-foreground", children: "Entrega" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("th", { className: "text-left px-4 py-3 text-xs font-semibold text-muted-foreground", children: "Pagamento" }),
        isAdmin && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("th", { className: "text-left px-4 py-3 text-xs font-semibold text-muted-foreground", children: "Vendedor" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("th", { className: "text-left px-4 py-3 text-xs font-semibold text-muted-foreground", children: "Arquivo" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("th", { className: "px-4 py-3" })
      ] }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("tbody", { className: "divide-y divide-border", children: [
        filteredVendas.map((v) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("tr", { className: "hover:bg-muted/30 transition-colors", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("td", { className: "px-4 py-3", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Building2, { className: "w-3.5 h-3.5 text-primary" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "font-medium text-foreground", children: v.clienteNome })
          ] }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("td", { className: "px-4 py-3", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "flex flex-wrap gap-1", children: v.materiais.map((m2, i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded", children: m2.material }, i)) }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("td", { className: "px-4 py-3 font-medium text-foreground", children: [
            (v.totalKg / 1e3).toFixed(1),
            "t"
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("td", { className: "px-4 py-3 font-bold text-foreground", children: formatCurrency2(v.valorTotal) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("td", { className: "px-4 py-3 text-muted-foreground", children: v.dataEmissao }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("td", { className: "px-4 py-3 text-muted-foreground", children: v.dataEntrega || "\u2014" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("td", { className: "px-4 py-3 text-muted-foreground", children: v.prazoPagamento }),
          isAdmin && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("td", { className: "px-4 py-3 text-muted-foreground", children: getVendedorName(v.vendedorId) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("td", { className: "px-4 py-3", children: v.arquivo ? /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
            Button,
            {
              variant: "ghost",
              size: "sm",
              className: "h-7 px-2 gap-1.5 text-primary hover:text-primary hover:bg-primary/10",
              onClick: () => setPreviewVenda(v),
              children: [
                isImage(v.arquivo) ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Image, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.FileText, { className: "w-3.5 h-3.5" }),
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Eye, { className: "w-3 h-3" })
              ]
            }
          ) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "text-muted-foreground text-xs", children: "\u2014" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("td", { className: "px-4 py-3", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex items-center gap-1", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              Button,
              {
                variant: "ghost",
                size: "icon",
                className: "h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted",
                onClick: () => openEditDialog(v),
                children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Pencil, { className: "w-3.5 h-3.5" })
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              Button,
              {
                variant: "ghost",
                size: "icon",
                className: "h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10",
                onClick: () => setConfirmDeleteId(v.id),
                children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Trash2, { className: "w-3.5 h-3.5" })
              }
            )
          ] }) })
        ] }, v.id)),
        filteredVendas.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("td", { colSpan: isAdmin ? 10 : 9, className: "px-4 py-12 text-center text-muted-foreground", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.ShoppingCart, { className: "w-8 h-8 mx-auto mb-2 opacity-40" }),
          "Nenhuma venda registrada"
        ] }) })
      ] })
    ] }) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Dialog, { open: !!calendarPedido, onOpenChange: () => setCalendarPedido(null), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(DialogContent, { className: "max-w-md", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.CalendarDays, { className: "w-4 h-4 text-primary" }),
        "Pedido de Entrega"
      ] }) }),
      calendarPedido && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-4", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Building2, { className: "w-5 h-5 text-primary" }) }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "min-w-0", children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "font-semibold text-foreground truncate", children: calendarPedido.clienteNome }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "text-xs text-muted-foreground", children: [
              "Entrega em ",
              (/* @__PURE__ */ new Date(calendarPedido.dataEntrega + "T00:00:00")).toLocaleDateString("pt-BR")
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "grid grid-cols-3 gap-3 bg-muted/40 rounded-lg p-3", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-[11px] text-muted-foreground", children: "Valor" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-sm font-bold text-foreground", children: formatCurrency2(calendarPedido.valorTotal) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-[11px] text-muted-foreground", children: "Total KG" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("p", { className: "text-sm font-bold text-foreground", children: [
              (calendarPedido.totalKg / 1e3).toFixed(1),
              "t"
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-[11px] text-muted-foreground", children: "Emiss\xE3o" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-sm font-medium text-foreground", children: (/* @__PURE__ */ new Date(calendarPedido.dataEmissao + "T00:00:00")).toLocaleDateString("pt-BR") })
          ] })
        ] }),
        calendarPedido.materiais.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-1", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-xs text-muted-foreground font-medium", children: "Materiais" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "flex flex-wrap gap-1.5", children: calendarPedido.materiais.map((m2, i) => /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { className: "text-xs bg-primary/10 text-primary px-2 py-1 rounded-md font-medium", children: [
            m2.material,
            " \xB7 ",
            m2.quantidade.toLocaleString(),
            " kg"
          ] }, i)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "grid grid-cols-2 gap-2 text-sm", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-[11px] text-muted-foreground", children: "Pagamento" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "font-medium text-foreground", children: calendarPedido.prazoPagamento || "\u2014" })
          ] }),
          isAdmin && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-[11px] text-muted-foreground", children: "Vendedor" }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "font-medium text-foreground", children: getVendedorName(calendarPedido.vendedorId) })
          ] })
        ] }),
        calendarPedido.observacoes && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-xs text-muted-foreground font-medium mb-1", children: "Observa\xE7\xF5es" }),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-sm text-foreground bg-muted/30 rounded-md p-2", children: calendarPedido.observacoes })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "flex gap-2 pt-1", children: [
          calendarPedido.arquivo && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
            Button,
            {
              variant: "outline",
              size: "sm",
              className: "flex-1",
              onClick: () => {
                setPreviewVenda(calendarPedido);
                setCalendarPedido(null);
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Eye, { className: "w-3.5 h-3.5 mr-1.5" }),
                " Ver arquivo"
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
            Button,
            {
              variant: "outline",
              size: "sm",
              className: "flex-1",
              onClick: () => {
                const v = calendarPedido;
                setCalendarPedido(null);
                if (v) openEditDialog(v);
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Pencil, { className: "w-3.5 h-3.5 mr-1.5" }),
                " Editar"
              ]
            }
          )
        ] })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Dialog, { open: !!confirmDeleteId, onOpenChange: () => setConfirmDeleteId(null), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(DialogContent, { className: "max-w-sm", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(DialogTitle, { children: "Excluir venda" }) }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("p", { className: "text-sm text-muted-foreground", children: "Tem certeza que deseja excluir esta venda? Esta a\xE7\xE3o n\xE3o pode ser desfeita." }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(DialogFooter, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { variant: "outline", onClick: () => setConfirmDeleteId(null), children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { variant: "destructive", onClick: () => {
          if (confirmDeleteId) deleteVenda(confirmDeleteId);
          setConfirmDeleteId(null);
        }, children: "Excluir" })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Dialog, { open: !!previewVenda, onOpenChange: () => setPreviewVenda(null), children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(DialogContent, { className: "max-w-3xl", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(DialogTitle, { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.Paperclip, { className: "w-4 h-4" }),
        "Arquivo do Pedido \u2014 ",
        previewVenda?.clienteNome
      ] }) }),
      previewVenda?.arquivo && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "space-y-3", children: [
        isImage(previewVenda.arquivo) ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "rounded-lg overflow-hidden border border-border bg-muted/20 flex items-center justify-center max-h-[60vh]", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("img", { src: previewVenda.arquivo, alt: "Arquivo do pedido", className: "max-w-full max-h-[60vh] object-contain" }) }) : /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "rounded-lg border border-border overflow-hidden", style: { height: "60vh" }, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("iframe", { src: previewVenda.arquivo, className: "w-full h-full", title: "PDF do pedido" }) }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "flex justify-end", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(Button, { variant: "outline", size: "sm", onClick: () => window.open(previewVenda.arquivo, "_blank"), children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_lucide_react3.ExternalLink, { className: "w-3.5 h-3.5 mr-1.5" }),
          " Abrir em nova aba"
        ] }) })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Dialog, { open: formOpen, onOpenChange: (v) => {
      if (!v) resetForm();
      setFormOpen(v);
    }, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(DialogContent, { className: "max-w-2xl", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(DialogTitle, { children: "Registrar Venda" }) }),
      renderFormContent(false),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(DialogFooter, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { variant: "outline", onClick: () => {
          resetForm();
          setFormOpen(false);
        }, children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: handleSave, disabled: !form.leadId && !form.clienteNome || form.materiais.length === 0 || uploading, children: uploading ? "Enviando..." : "Registrar Venda" })
      ] })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Dialog, { open: !!editingVenda, onOpenChange: (v) => {
      if (!v) {
        setEditingVenda(null);
        resetForm();
      }
    }, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(DialogContent, { className: "max-w-2xl", children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(DialogTitle, { children: [
        "Editar Venda \u2014 ",
        editingVenda?.clienteNome
      ] }) }),
      renderFormContent(true),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(DialogFooter, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { variant: "outline", onClick: () => {
          setEditingVenda(null);
          resetForm();
        }, children: "Cancelar" }),
        /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Button, { onClick: handleEditSave, disabled: !form.clienteNome || form.materiais.length === 0 || uploading, children: uploading ? "Salvando..." : "Salvar Altera\xE7\xF5es" })
      ] })
    ] }) })
  ] });
}
export {
  Vendas as default
};
