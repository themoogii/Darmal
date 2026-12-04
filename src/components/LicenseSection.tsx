import {ProximityTitle} from "./ProximityTitle";
import {money} from "../lib/catalog";

export function LicenseSection({page = false}: {page?: boolean}) {
  return (
    <section className={page ? "wrap lic license-page" : "wrap lic"} id="litsenz">
          <ProximityTitle as={page ? "h1" : "h2"} className="h2">Лиценз</ProximityTitle>
          <p className="f-lead">Нээлттэй фонтууд үнэгүй. Зохиогчийн фонтын лицензийг хэрэглээгээр сонгоно.</p>
          <ol>
            <li>
              <span className="s">Нээлттэй лиценз</span>
              <span className="price">{money(0)}</span>
            </li>
            <li>
              <span className="s">
                Хувийн хэрэглээ
              </span>
              <span className="price">{money(45000)}</span>
            </li>
            <li>
              <span className="s">Арилжааны хэрэглээ</span>
              <span className="price">{money(180000)}</span>
            </li>
            <li>
              <span className="s">
                Бүтэн фонтын гэр бүл
              </span>
              <span className="price">{money(320000)}</span>
            </li>
          </ol>
          <p className="note">
            Ашиглах эрх, үнэ нь фонт бүрийн мэдээлэлд байна.
          </p>
        </section>
  );
}
