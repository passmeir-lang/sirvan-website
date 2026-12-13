import { practicalGuides } from "./guides-practical"
import { tehranGuides } from "./tehran-guides"
import type { BlogPost } from "../blog"
import { kafiKhodrobarChist } from "./kafi-khodrobar-chist"
import { hamlKhodroBaKafiDarTehran } from "./haml-khodro-ba-kafi-dar-tehran"
import { hazineKafiKhodrobar } from "./hazine-kafi-khodrobar"
import { hamlKhodroLuxBaKafi } from "./haml-khodro-lux-ba-kafi"
import { tahvilKhodroSefrNemayandegi } from "./tahvil-khodro-sefr-nemayandegi"
import { cheraGhablAzTahvilKarshenasi } from "./chera-ghabl-az-tahvil-karshenasi"
import { cheklistTahvilKhodro } from "./cheklist-tahvil-khodro"
import { tafavotKarshenasiSefrVaKarkarde } from "./tafavot-karshenasi-sefr-va-karkarde"
import { mazayaHamlKhodroHamrahKarshenas } from "./mazaya-haml-khodro-hamrah-karshenas"
import { khodroRaGhablAzHamlKarshenasiKonim } from "./khodro-ra-ghabl-az-haml-karshenasi-konim"
import { rahnamaKharidKhodroAzShahrDigar } from "./rahnama-kharid-khodro-az-shahr-digar"
import { rahnamaKharidKhodroAzNamayeshgah } from "./rahnama-kharid-khodro-az-namayeshgah"
import { eshtebahatRayejTahvilKhodro } from "./eshtebahat-rayej-tahvil-khodro"
import { hamlKhodroTasadofiBaKafi } from "./haml-khodro-tasadofi-ba-kafi"
import { khodrobarShabaneRooziTehran } from "./khodrobar-shabane-roozi-tehran"
import { hamlKhodroBarghiHybrid } from "./haml-khodro-barghi-hybrid"
import { barnameBimeHamlKhodro } from "./barname-bime-haml-khodro"
import { rahnamaEntekhabKhodrobarMotabar } from "./rahnama-entekhab-khodrobar-motabar"
import { hamlShasiBolandPickupBaKafi } from "./haml-shasi-boland-pickup-ba-kafi"
import { khodrobarParkingZirzaminiFazayeMahdood } from "./khodrobar-parking-zirzamini-fazaye-mahdood"
import { madarekVoroodKhodroBeKish } from "./madarek-vorood-khodro-be-kish"

/**
 * مقالات کامل مجله — هر مقاله در یک فایل جداگانه.
 * برای افزودن مقاله جدید: فایل جدید بسازید، ایمپورت کنید و به آرایه زیر اضافه کنید.
 */
export const articles: BlogPost[] = [
  ...practicalGuides,
  ...tehranGuides,
  madarekVoroodKhodroBeKish,
  rahnamaEntekhabKhodrobarMotabar,
  hamlShasiBolandPickupBaKafi,
  khodrobarParkingZirzaminiFazayeMahdood,
  hamlKhodroTasadofiBaKafi,
  khodrobarShabaneRooziTehran,
  hamlKhodroBarghiHybrid,
  barnameBimeHamlKhodro,
  kafiKhodrobarChist,
  hamlKhodroBaKafiDarTehran,
  hazineKafiKhodrobar,
  hamlKhodroLuxBaKafi,
  tahvilKhodroSefrNemayandegi,
  // خوشه‌ی «همراه با کارشناس»
  cheraGhablAzTahvilKarshenasi,
  cheklistTahvilKhodro,
  tafavotKarshenasiSefrVaKarkarde,
  mazayaHamlKhodroHamrahKarshenas,
  khodroRaGhablAzHamlKarshenasiKonim,
  rahnamaKharidKhodroAzShahrDigar,
  rahnamaKharidKhodroAzNamayeshgah,
  eshtebahatRayejTahvilKhodro,
]
