
import { LoaderCircle, Package } from "lucide-react";

function Loader({ message = "Loading..." }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-5 px-4">

      {/* Animated logo */}
      <div className="relative flex h-24 w-24 items-center justify-center">
        <div className="absolute inset-0 animate-pulse rounded-full bg-violet-100/80" />

        <LoaderCircle
          size={76}
          strokeWidth={1.8}
          className="absolute animate-spin text-violet-600"
        />

        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-800 to-violet-600 text-white shadow-lg shadow-violet-500/20">
          <Package size={27} />
        </div>
      </div>

      {/* Loading text */}
      <div className="text-center">
        <p className="font-bold text-[#17153B]">
          {message}
        </p>

        <p className="mt-2 text-sm text-slate-400">
          Please wait a moment...
        </p>
      </div>

      {/* Loading indicators */}
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-2 animate-bounce rounded-full bg-indigo-700" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-violet-600 [animation-delay:150ms]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-[#FF6B61] [animation-delay:300ms]" />
      </div>
    </div>
  );
}

export default Loader;
