import {type ReactNode} from 'react';
import {cn} from '@/src/lib/cn';

export function AuthPageLayout({
  title,
  children,
  widthClassName = 'max-w-[390px]',
}: {
  title: string;
  children: ReactNode;
  widthClassName?: string;
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#102b60] px-4 py-8">
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(110deg,#10285b_0%,#244c89_45%,#f58a38_100%)]" />
        <div className="absolute right-[8%] top-[15%] h-64 w-64 rounded-full bg-orange-400/50 blur-[90px]" />
        <div className="absolute right-[13%] top-[35%] h-32 w-48 rounded-full bg-amber-400/50 blur-[70px]" />
        <div className="absolute inset-0 opacity-50 bg-[radial-gradient(circle_at_15%_15%,white_1px,transparent_2px),radial-gradient(circle_at_35%_25%,white_1px,transparent_2px),radial-gradient(circle_at_55%_12%,white_1px,transparent_2px),radial-gradient(circle_at_75%_20%,white_1px,transparent_2px),radial-gradient(circle_at_90%_12%,white_1px,transparent_2px)]" />
        <div
          className="absolute bottom-[34%] left-[-5%] h-[48%] w-[65%] bg-gradient-to-br from-[#234b87] to-[#102653]"
          style={{
            clipPath: 'polygon(0 100%, 30% 12%, 43% 45%, 65% 0, 100% 100%)',
          }}
        />
        <div
          className="absolute bottom-[34%] right-[-5%] h-[55%] w-[65%] bg-gradient-to-br from-[#244b86] to-[#102653]"
          style={{
            clipPath: 'polygon(0 100%, 35% 10%, 50% 48%, 72% 0, 100% 100%)',
          }}
        />
        <div
          className="absolute bottom-[34%] left-[10%] h-[30%] w-[35%] bg-[#7ca8e7]/70"
          style={{clipPath: 'polygon(0 100%, 55% 0, 75% 40%, 100% 100%)'}}
        />
        <div className="absolute -bottom-[8%] left-[-10%] h-[42%] w-[75%] rounded-[50%] bg-gradient-to-b from-[#6595dc] to-[#274c89]" />
        <div className="absolute -bottom-[12%] right-[-15%] h-[48%] w-[75%] rounded-[50%] bg-gradient-to-b from-[#477dc5] to-[#193968]" />
        <div className="absolute bottom-[19%] left-[-5%] h-[12%] w-[110%] rounded-[50%] bg-[#9bc1f0]/80 blur-sm" />
        <div className="absolute bottom-[30%] left-[8%] text-7xl text-[#10234d] opacity-90">
          ♠
        </div>
        <div className="absolute bottom-[28%] left-[17%] text-6xl text-[#132952] opacity-90">
          ♠
        </div>
        <div className="absolute bottom-[30%] right-[10%] text-8xl text-[#10234d] opacity-90">
          ♠
        </div>
        <div className="absolute bottom-[31%] right-[22%] text-6xl text-[#10234d] opacity-90">
          ♠
        </div>
        <div className="absolute inset-0 bg-[#071a39]/20" />
      </div>

      <section
        className={cn(
          'relative z-10 w-full animate-in fade-in zoom-in-95 duration-700',
          widthClassName
        )}
      >
        <div className="rounded-[24px] border border-white/25 bg-[#102b60]/75 p-6 shadow-[0_25px_80px_rgba(0,0,0,0.45)] backdrop-blur-2xl sm:p-9">
          <h1 className="mb-8 text-center text-3xl font-extrabold tracking-tight text-white">
            {title}
          </h1>
          {children}
        </div>
      </section>
    </main>
  );
}
