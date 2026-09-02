import {
  dist_exports6 as dist_exports
} from "./chunk-QJGH2NWF.js";
import {
  cn,
  require_jsx_runtime
} from "./chunk-DRE5VB34.js";
import {
  __toESM
} from "./chunk-IWXS4Z3P.js";

// src/components/ui/label.tsx
var import_jsx_runtime = __toESM(require_jsx_runtime(), 1);
function Label({
  className,
  ...props
}) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    dist_exports.Root,
    {
      "data-slot": "label",
      className: cn(
        "gap-2 text-sm leading-none font-medium group-data-[disabled=true]:opacity-50 peer-disabled:opacity-50 flex items-center select-none group-data-[disabled=true]:pointer-events-none peer-disabled:cursor-not-allowed",
        className
      ),
      ...props
    }
  );
}

export {
  Label
};
