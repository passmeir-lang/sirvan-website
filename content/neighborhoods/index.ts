import type { City } from "../cities"
import { sharghNeighborhoods } from "./shargh"
import { shomalNeighborhoods } from "./shomal"
import { gharbNeighborhoods } from "./gharb"
import { jonubNeighborhoods } from "./jonub"

/**
 * ۱۲ صفحهٔ محله‌ای تهران زیر /coverage/[slug]/؛ هر کدام فرزند یکی از چهار صفحهٔ منطقه (parent).
 * قواعد ضد doorway (در scripts/comments-seo-tests.mts بررسی می‌شود): متن محلی یکتا با خیابان و بزرگراه واقعی،
 * سه موقعیت رایج، مثال کرایه که مبلغش در صفحه از تعرفهٔ زنده حساب می‌شود (اینجا فقط کیلومتر)،
 * زمان رسیدن یکسان با صفحات منطقه و هیچ ادعایی دربارهٔ حضور دائم ناوگان در محله.
 */
export const tehranNeighborhoods: City[] = [
  ...sharghNeighborhoods,
  ...shomalNeighborhoods,
  ...gharbNeighborhoods,
  ...jonubNeighborhoods,
]
