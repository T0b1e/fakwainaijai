import Link from 'next/link'

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stone-50 px-4">
      <div className="w-full max-w-xs space-y-10 text-center">

        {/* Logo / Title */}
        <div className="space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-indigo-100 text-3xl mb-2">
            📁
          </div>
          <h1 className="text-3xl font-bold text-stone-800 tracking-tight">
            fakwainaijai
          </h1>
          <p className="text-stone-400 text-sm font-light leading-relaxed">
            สร้างห้องหรือเข้าร่วมเพื่อแชร์ไฟล์กับเพื่อน
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <Link
            href="/create"
            className="flex h-13 items-center justify-center rounded-2xl bg-indigo-500 px-6 text-base font-semibold text-white shadow-md shadow-indigo-200 hover:bg-indigo-600 active:scale-95 transition-all"
          >
            สร้างห้องใหม่
          </Link>
          <Link
            href="/join"
            className="flex h-13 items-center justify-center rounded-2xl bg-white border border-stone-200 px-6 text-base font-semibold text-stone-700 shadow-sm hover:bg-stone-50 active:scale-95 transition-all"
          >
            เข้าร่วมห้อง
          </Link>
        </div>

      </div>
    </div>
  )
}
