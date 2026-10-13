import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import { Breadcrumbs } from "@/components/shared/Breadcrumbs"
import { site } from "@/config/site"

export const metadata: Metadata = pageMetadata({
  title: "حریم خصوصی | خودروبر سیروان",
  description: "سیاست حریم خصوصی وب‌سایت خودروبر سیروان.",
  path: "/privacy/",
  noindex: true,
})

export default function PrivacyPage() {
  return (
    <>
      <Breadcrumbs items={[{ name: "حریم خصوصی", href: "/privacy/" }]} />
      <div className="mx-auto max-w-content px-4 py-8 md:px-0">
        <h1 className="text-3xl md:text-4xl">حریم خصوصی</h1>
        <div className="mt-6 space-y-4 text-primary-500">
          <p>
            وب‌سایت {site.name} حساب کاربری عمومی و پرداخت آنلاین ندارد. اگر فرم
            «درخواست تماس» را ارسال کنید، شماره موبایل و اطلاعاتی که خودتان وارد
            کرده‌اید برای پیگیری همان درخواست ذخیره می‌شود. تکمیل فرم اختیاری است.
          </p>
          <p>
            درخواست‌های فرم در زیرساخت Cloudflare و پنل خصوصی تیم پاسخگویی حداکثر
            ۱۸۰ روز نگهداری می‌شوند. اگر اعلان تیم فعال باشد، مشخصات درخواست به
            گفت‌وگوی تلگرامِ تعیین‌شده برای تیم نیز ارسال می‌شود. برای پیگیری یا
            درخواست حذف اطلاعاتتان می‌توانید با ما تماس بگیرید. لینک‌های واتساپ و
            اینستاگرام شما را به سرویس‌های مستقلی با سیاست حریم خصوصی خودشان می‌برند.
          </p>
          <p>
            آمار بازدید، کلیک روی تماس و واتساپ و ثبت فرم به‌صورت شمارش روزانه در
            دامنه همین سایت ثبت می‌شود و حداکثر ۴۰۰ روز نگهداری می‌شود. برای این
            شمارش، شماره تلفن، متن پیام، IP یا شناسه فردی ذخیره نمی‌شود. منبع ورود
            (مانند گوگل یا لینک تبلیغ) تا پایان نشست در sessionStorage مرورگر حفظ
            می‌شود. کلیک روی تماس یا واتساپ به معنی برقراری تماس یا ارسال پیام نیست.
          </p>
        </div>
      </div>
    </>
  )
}
