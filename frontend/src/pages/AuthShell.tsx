import type { ReactNode } from 'react';
import { Logo } from '../components/Layout';

/** Auth pages present the form as an admission ticket: the form is the body, "Admit one" is the stub. */
export function AuthShell({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-ink px-4 py-10">
      <div className="w-full max-w-lg">
        <Logo className="mb-6 text-white" />
        <section className="ticket grid-cols-1! sm:grid-cols-[1fr_7rem]!" aria-labelledby="auth-title">
          <div className="p-6 sm:p-8">
            <h1 id="auth-title" className="font-display text-3xl font-bold">
              {title}
            </h1>
            <div className="mt-6">{children}</div>
            <p className="mt-6 text-sm text-muted">{footer}</p>
          </div>
          <div className="ticket-stub hidden flex-col items-center justify-center bg-marigold sm:flex" aria-hidden="true">
            <span className="font-display text-2xl font-extrabold [writing-mode:vertical-rl] rotate-180">Admit one</span>
          </div>
        </section>
      </div>
    </main>
  );
}
