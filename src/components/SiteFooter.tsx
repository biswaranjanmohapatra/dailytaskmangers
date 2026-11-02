import { APP_NAME } from "@/lib/brand";

export const CONTACT_EMAIL = "biswaranjanmohapatra371@gmail.com";

/** Contact details and copyright, shown at the bottom of every page. */
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-10 border-t border-gray-200 pt-5 text-xs text-gray-600 dark:border-zinc-800 dark:text-zinc-400">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-5 w-5 items-center justify-center rounded-md bg-blue-600 font-mono text-[8px] font-extrabold text-white"
          >
            {"</>"}
          </span>
          <span>
            © {year} {APP_NAME}. All rights reserved.
          </span>
        </p>
        <p>
          Contact:{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-bold text-blue-700 underline-offset-2 hover:underline dark:text-blue-400"
          >
            {CONTACT_EMAIL}
          </a>
        </p>
      </div>
    </footer>
  );
}
