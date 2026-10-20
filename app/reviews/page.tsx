import Link from 'next/link'
import {JsonLd} from '@/components/seo/JsonLd'
import {webPageSchema} from '@/lib/schema'
import {pageMetadata} from '@/lib/seo'
import {Breadcrumbs} from '@/components/shared/Breadcrumbs'
import {CommentSection} from '@/components/comments/CommentSection'
import {CallButton} from '@/components/shared/CallButton'
export const metadata=pageMetadata({title:'دیدگاه‌ها و تجربه کاربران | خودروبر سیروان',description:'پرسش یا تجربه خود از حمل خودرو را با سیروان به اشتراک بگذارید. دیدگاه‌ها پس از بررسی منتشر می‌شوند؛ بدون نمایش شماره تماس یا اطلاعات خصوصی.',path:'/reviews/'})
export default function Page(){return <><JsonLd data={webPageSchema({name:"دیدگاه‌ها و پرسش‌های کاربران سیروان",description:"اطلاعات ثبت و بررسی دیدگاه‌های عمومی درباره حمل خودرو",path:"/reviews/",type:"CollectionPage"})}/><Breadcrumbs items={[{name:'دیدگاه کاربران',href:'/reviews/'}]}/><div className="mx-auto max-w-content px-4 py-10"><h1 className="text-3xl md:text-4xl">تجربه‌ها و پرسش‌های کاربران سیروان</h1><p className="mt-5 leading-8 text-primary-500">از هماهنگی اعزام، هزینه و تحویل خودرو برایمان بنویسید؛ یا پرسشتان را مطرح کنید. دیدگاه‌ها پس از بررسی منتشر می‌شوند.</p><div className="my-7 flex flex-wrap items-center gap-4"><CallButton/><Link href="/contact/" className="min-h-11 py-3 font-bold text-accent-700 underline">پیگیری خصوصی درخواست</Link></div><CommentSection target="experience" title="ثبت پرسش یا تجربه"/></div></>}
