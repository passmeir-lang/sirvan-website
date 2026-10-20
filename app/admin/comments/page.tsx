import type {Metadata} from 'next'
import {CommentsAdmin} from '@/components/admin/CommentsAdmin'
export const metadata:Metadata={title:'مدیریت دیدگاه‌ها | پنل سیروان',robots:{index:false,follow:false,noarchive:true}}
export default function Page(){return <CommentsAdmin/>}
