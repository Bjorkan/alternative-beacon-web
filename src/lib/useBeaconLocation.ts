import { useCallback, useMemo } from "react";
import { createSearchParams, useLocation, useNavigate, type NavigateOptions, type NavigateFunction, type To, type SetURLSearchParams } from "react-router-dom";
import { beaconLocation, readBeaconParams } from "./beacon-location";

// All route writes use the same path serializer. Keep fragments (e.g. auth tokens)
// and React Router's navigation state untouched.
export function useBeaconSearchParams(): [URLSearchParams, SetURLSearchParams] {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useMemo(() => readBeaconParams(location), [location]);
  const setParams = useCallback<SetURLSearchParams>((nextInit, options) => {
    const next = createSearchParams(typeof nextInit === "function" ? nextInit(new URLSearchParams(params)) : nextInit);
    void navigate({ ...beaconLocation(next, location.pathname), hash: location.hash }, options);
  }, [params, navigate, location.pathname, location.hash]);
  return [params, setParams];
}

export function useBeaconNavigate(): NavigateFunction {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback((to: To | number, options?: NavigateOptions) => {
    if (typeof to === "number") return navigate(to);
    if (typeof to === "object" && to.pathname === undefined && to.search !== undefined) {
      return navigate({ ...to, ...beaconLocation(new URLSearchParams(to.search), pathname) }, options);
    }
    return navigate(to, options);
  }, [navigate, pathname]) as NavigateFunction;
}
