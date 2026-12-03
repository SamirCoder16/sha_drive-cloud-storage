import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import underConstruction from "../../assets/images/Under construction-bro.png";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      hasError: false,
    };
  }

  // update state when child component throws an error
  static getDerivedStateFromError(error) {
    return {
      hasError: true,
    };
  }

  // Log the error
  componentDidCatch(error, errorInfo) {
    console.error("Error caught by boundary:", error);
    console.error("Error details:", errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <section
          className="grid min-h-[65vh] place-items-center overflow-hidden rounded-3xl border border-slate-200 bg-[radial-gradient(ellipse_at_82%_18%,rgba(255,237,213,0.65),transparent_36%),linear-gradient(145deg,#fff,#f8fafc)] p-4 sm:p-8"
          role="alert"
        >
          <div className="grid w-full max-w-5xl items-center gap-8 rounded-2xl border border-slate-200/80 bg-white/90 p-6 backdrop-blur-xl sm:p-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:p-14">
            <div className="max-w-lg">
              <span className="inline-flex items-center gap-2 text-sm font-bold tracking-wide text-orange-700">
                <AlertCircle aria-hidden="true" className="size-4" />A little
                interruption
              </span>
              <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl">
                Oops, something went off track.
              </h1>
              <p className="mt-4 max-w-md text-base leading-7 text-slate-500">
                We couldn't load this part of your workspace. Your files are
                safe — give it another try or head back to your drive.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-orange-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
                  onClick={this.handleRetry}
                  type="button"
                >
                  <RotateCcw aria-hidden="true" className="size-4" />
                  Try again
                </button>
              </div>

              <p className="mt-5 text-sm text-slate-400">
                If this keeps happening, try refreshing the page.
              </p>
            </div>

            <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-orange-200/70 bg-linear-to-br from-orange-50 to-orange-100/80 p-5 sm:min-h-80">
              <span className="self-start rounded-full border border-orange-200/70 bg-white/70 px-3 py-1.5 text-xs font-bold text-orange-800">
                We’re working on it
              </span>
              <img
                className="my-2 max-h-72 w-full object-contain"
                src={underConstruction}
                alt="A person working on a construction project"
              />
              <span className="text-sm font-semibold text-orange-800">
                Thanks for your patience
              </span>
            </div>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
