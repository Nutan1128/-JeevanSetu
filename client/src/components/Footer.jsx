import { ShieldAlert } from 'lucide-react';

const currentYear = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#B91C1C]/20 bg-[#FFF1F2] p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-[#B91C1C]"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed text-[#1F2937] sm:text-sm">
              <strong className="font-semibold text-[#B91C1C]">
                Coordination Platform Notice:
              </strong>{' '}
              JeevanSetu connects patients, voluntary donors, and organisations for
              coordination purposes only. It is not a medical service and does not
              replace emergency medical care, authorised blood banks, or clinical
              compatibility and eligibility testing.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-2 text-xs text-gray-500 sm:flex-row">
          <p>&copy; {currentYear} JeevanSetu. All rights reserved.</p>
          <p>Built with privacy-first blood donation coordination in mind.</p>
        </div>
      </div>
    </footer>
  );
}
