import Link from 'next/link'

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center min-h-screen bg-stone-50 px-4 py-16">
      <div className="w-full max-w-sm space-y-12 text-center">

        {/* Logo / Title */}
        <div className="space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-indigo-100 text-3xl mb-2">
            📁
          </div>
          <h1 className="text-3xl font-bold text-stone-800 tracking-tight">
            fakwainaijai
          </h1>
          <p className="text-stone-400 text-sm font-light">ฝากไว้ในใจ</p>
        </div>

        {/* Pain point */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-5 text-left space-y-3">
          <p className="text-xs font-semibold text-amber-600 uppercase tracking-widest">เคยเจอปัญหานี้ไหม?</p>
          <p className="text-stone-700 text-sm leading-relaxed">
            ต้องไปปริ้นเอกสาร แต่ต้องล็อกอิน Google Drive หรือ LINE
            บนคอมร้านที่ไม่รู้จัก แล้วก็ <span className="font-semibold text-rose-500">ลืม logout</span> ออก...
          </p>
          <p className="text-stone-500 text-xs leading-relaxed">
            ข้อมูลส่วนตัวอาจรั่วไหลได้ง่ายมาก
          </p>
        </div>

        {/* Solution */}
        <div className="space-y-4 text-left">
          <p className="text-xs font-semibold text-indigo-500 uppercase tracking-widest text-center">วิธีแก้ปัญหา</p>
          <div className="space-y-3">
            {[
              { icon: '🔒', text: 'อัปโหลดไฟล์และรับรหัส 6 หลัก — ไม่ต้องมีบัญชี' },
              { icon: '🖨️', text: 'ที่ร้านปริ้น กรอกรหัสเพื่อดึงไฟล์ได้เลย' },
              { icon: '🛡️', text: 'ไม่ต้องล็อกอินบัญชีส่วนตัวบนคอมสาธารณะ' },
              { icon: '💾', text: 'พื้นที่สูงสุด 25 GB · รองรับหลายคนเข้าถึงพร้อมกัน' },
            ].map(({ icon, text }) => (
              <div key={text} className="flex items-start gap-3">
                <span className="text-lg leading-none mt-0.5">{icon}</span>
                <p className="text-stone-600 text-sm leading-relaxed">{text}</p>
              </div>
            ))}
          </div>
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
            เข้าร่วมด้วยรหัส
          </Link>
        </div>

      </div>
    </div>
  )
}
