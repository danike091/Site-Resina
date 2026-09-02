import {
  dist_exports8 as dist_exports
} from "./chunk-QJGH2NWF.js";
import {
  cn,
  require_jsx_runtime
} from "./chunk-DRE5VB34.js";
import {
  __toESM
} from "./chunk-IWXS4Z3P.js";

// src/components/ui/progress.tsx
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function Progress({
  className,
  value,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    dist_exports.Root,
    {
      "data-slot": "progress",
      className: cn(
        "bg-muted h-1.5 rounded-full relative flex w-full items-center overflow-x-hidden",
        className
      ),
      ...props,
      children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        dist_exports.Indicator,
        {
          "data-slot": "progress-indicator",
          className: "bg-primary size-full flex-1 transition-all",
          style: { transform: `translateX(-${100 - (value || 0)}%)` }
        }
      )
    }
  );
}

export {
  Progress
};
