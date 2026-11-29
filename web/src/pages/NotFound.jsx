import React from "react";
import { ArrowLeft, ArrowRight, CircleHelp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import notFoundImage from "../assets/images/not_found.png";
import { Button } from "../components/ui/Button";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-8 sm:px-6 lg:py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-32 size-80 rounded-full bg-orange-100/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-24 size-96 rounded-full bg-amber-100/60 blur-3xl"
      />

      <section className="animate-fade-in relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white md:grid-cols-2">
        <div className="flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:px-14">
          <div className="mb-7 inline-flex w-fit items-center gap-2 rounded-full border border-orange-100 bg-orange-50 px-3 py-1.5 text-sm font-semibold text-orange-700">
            <CircleHelp aria-hidden="true" className="size-4" />
            <span>Page not found</span>
          </div>

          <p className="mb-3 text-sm font-bold tracking-[0.2em] text-orange-600">
            ERROR 404
          </p>
          <h1 className="max-w-md text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Looks like this page wandered off.
          </h1>
          <p className="mt-4 max-w-md text-base leading-7 text-slate-500 sm:text-lg">
            The link may be broken, or the page may have moved. Let’s get you
            back to your files.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button
              onClick={() => navigate("/")}
              icon={ArrowRight}
              className="min-h-11 w-full sm:w-auto"
            >
              Back to my Drive
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate(-1)}
              icon={ArrowLeft}
              className="min-h-11 w-full sm:w-auto"
            >
              Go back
            </Button>
          </div>
        </div>

        <div className="relative flex min-h-64 items-center justify-center overflow-hidden bg-gradient-to-br from-orange-50 via-amber-50 to-slate-100 px-8 py-10 sm:min-h-96 sm:px-10">
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full border border-orange-200/60 sm:size-72"
          />
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 size-40 -translate-x-1/2 -translate-y-1/2 rounded-full border border-orange-200/40 sm:size-56"
          />
          <img
            src={notFoundImage}
            alt="An illustration for a missing page"
            className="relative z-10 h-56 w-full max-w-sm object-contain sm:h-72"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-5 right-5 rounded-xl border border-white/80 bg-white/80 px-3 py-1.5 text-xs font-bold tracking-widest text-orange-600 sm:bottom-8 sm:right-8"
          >
            LOST IN SPACE
          </span>
        </div>
      </section>
    </main>
  );
};

export default NotFound;
