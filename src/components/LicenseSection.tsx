import {ProximityTitle} from "./ProximityTitle";
import {money} from "../lib/catalog";

export function LicenseSection({page = false}: {page?: boolean}) {
  return (
    <section className={page ? "wrap lic license-page" : "wrap lic"} id="litsenz">
          <ProximityTitle as={page ? "h1" : "h2"} className="h2">Лиценз</ProximityTitle>
          <ol>
            <li>
              <span className="s">Нээлттэй лицензтэй фонтыг чөлөөтэй тат</span>
              <span className="price">{money(0)}</span>
            </li>
            <li>
              <span className="s">
                Монгол дизайнерын зохиогчийн фонтыг хувийн ажилдаа хэрэглэ
              </span>
              <span className="price">{money(45000)}</span>
            </li>
            <li>
              <span className="s">Мөн фонтыг арилжааны лицензтэй ав</span>
              <span className="price">{money(180000)}</span>
            </li>
            <li>
              <span className="s">
                Фонтын бүтэн гэр бүлийг бүх зузаантай нь ав
              </span>
              <span className="price">{money(320000)}</span>
            </li>
          </ol>
          <p className="note">
            Одоо санд байгаа фонтууд бүгд нээлттэй лицензтэй. Лицензийн
            асуултад Даваа–Баасан 10:00–19:00 хариулна.
          </p>
        </section>
  );
}
