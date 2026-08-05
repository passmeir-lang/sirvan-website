import type { BlogPost } from "../blog"
import { kafiKhodrobarChist } from "./kafi-khodrobar-chist"
import { hamlKhodroBaKafiDarTehran } from "./haml-khodro-ba-kafi-dar-tehran"
import { hazineKafiKhodrobar } from "./hazine-kafi-khodrobar"
import { hamlKhodroLuxBaKafi } from "./haml-khodro-lux-ba-kafi"
import { tahvilKhodroSefrNemayandegi } from "./tahvil-khodro-sefr-nemayandegi"

/**
 * مقالات کامل مجله — هر مقاله در یک فایل جداگانه.
 * برای افزودن مقاله جدید: فایل جدید بسازید، ایمپورت کنید و به آرایه زیر اضافه کنید.
 */
export const articles: BlogPost[] = [
  kafiKhodrobarChist,
  hamlKhodroBaKafiDarTehran,
  hazineKafiKhodrobar,
  hamlKhodroLuxBaKafi,
  tahvilKhodroSefrNemayandegi,
]
