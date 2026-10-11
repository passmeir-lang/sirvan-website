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
            وب‌سایت {site.name} یک سایت اطلاع‌رسانی است. ما هیچ فرم ثبت‌نام، حساب کاربری
            یا پرداخت آنلاینی نداریم و اطلاعات شخصی شما را در این سایت جمع‌آوری یا ذخیره
            نمی‌کنیم.
          </p>
          <p>
            ارتباط شما با ما صرفا از طریق تماس تلفنی یا پیام واتس‌اپ انجام می‌شود.
            اطلاعاتی که در تماس یا گفت‌وگو در اختیار ما می‌گذارید (مانند موقعیت خودرو و
            مشخصات آن) فقط برای انجام همان سرویس استفاده می‌شود و در اختیار شخص ثالث قرار
            نمی‌گیرد.
          </p>
          <p>
            این سایت ممکن است از آمار بازدید ناشناس (بدون شناسایی فردی) برای بهبود کیفیت
            خدمات استفاده کند.
          </p>
        </div>
      </div>
    </>
  )
}
