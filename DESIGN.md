# DESIGN — Дармал

Брэндийн нэр: **Дармал**. Латин бичлэг: **Darmal**. Монгол интерфэйст «Дармал», хуудасны гарчиг болон хуваалцах нэрэнд «Дармал (Darmal)» гэж хэрэглэнэ.

Монгол кирилл фонтын сан. **Сонгосон загвар: 1 — «Том үг».** Энэ файл болон `src/styles/tokens.css` нь төслийн дизайны систем: хуудас бүр зөвхөн эдгээр token-оор загварчлагдана. Зурсан эх нь `public/looks/1.html`.

# 1 · Том үг

Font submissions offer a rounded file-picker panel for one TTF, OTF, WOFF or
WOFF2 file up to 20 MB, with filename, size, replace/remove actions and an
optional external-link alternative. Uploading and validation errors appear
in the form; success follows durable storage and submission creation. The
panel uses existing surface, border, radius, spacing and type tokens.

Anchor: uncut.wtf — саарал дунд зэргийн дэвсгэр, ирмэгээс ирмэг хүрсэн хар аварга үг, 1px хүрээтэй бүтэн дугуй товчнууд, «Тор / Жагсаалт» сэлгүүр, ангиллын том үсэгтэй мөрүүд ба тооны дугуй, арай цайвар бөөрөнхий самбарууд. Зээлээгүй: лого, үг, нэрийн зураг.

## Direction
Bounds: Зоримог, чанга, тоглоомлог эсвэл техникийн нарийн; хэвлэлийн будаг, цаас, дэлгэцийн гэрэл, гудамжны хаягийн эрч. Буруу: нам гүм тансаг, банк шиг албархуу, хээ угалзаар чимсэн — үсэг чимэглэлд дарагдахгүй.
Mood: саармаг саарал дэвсгэр, хүйтэн ч биш дулаан ч биш, хэвлэлийн хар будгийн тод ялгарал; өнгө бараг үгүй, үсэг л ярина.
Эрч хүчтэй, зоримог, сониуч. Scene: Ануджин лого өгөхийн өмнөх орой ширээний компьютер дээрээ «Өгөөж» гэж бичээд фонт сэлгэж суугаа; Тэмүүлэн утсаараа зурагт хуудасныхаа гарчгийг туршиж байгаа. Remember: зочны өөрийнх нь бичсэн үг дэлгэцийн бүтэн өргөнөөр хараар тавигдаж, фонт солиход үсэг үсгээрээ шинэ фонт руу шилждэг. Why this palette fits the trade: саарал дэвсгэр дээрх хар үсэг нь хэвлэлийн сорилын хуудас шиг — фонтын хэлбэрээс өөр юу ч анхаарал татахгүй.
Motion: kinetic type — фонт солиход аварга үгийн үсэг нэг нэгээрээ (42 мс зайтай) шинэ фонт руу шилжиж, үг өргөндөө дахин тааруулагдана; гарчгийн орц: үсэг бүр Literata → JetBrains Mono → сонгосон фонт гэж гурван фонтоор эргэлдээд тогтоно. «Ө Ү» хос харагдах үед нэг удаа мөн адил эргэлдэнэ. Бусад нь хөдлөхгүй.

## Tokens
--bg #BEBEBE · --surface #C8C8C8 · --press #A9A9A9 (идэвхтэй сэлгүүр, hover) · --ink #0A0A0A · --ink-muted #3A3A3A · --line #0A0A0A (1px) · --accent #D93A12 (идэвхтэй switch, Ө/Ү-ийн ✓ тэмдэг, фокусын хүрээ, футерийн хөдөлгөөн) · --accent-ink #FFFFFF · field: --ink #0A0A0A («Ө, Ү шалгалт» хэсэг, дээрх бичвэр #BEBEBE)

Vermilion orange (`--accent`) is Darmal's single chromatic accent. It evokes
printing ink and gives the grey/black typography a clear visual signature.
Active switch and focus colors share this token with footer interactions;
font specimens remain neutral so their shapes remain the subject.

Header navigation pills reveal an orange fill rising inside their rounded
boundary on hover or keyboard focus, using `--nav-accent-duration` .28s
and the existing easing. Labels stay still and white against the accent;
the current section retains its black fill at rest. Reduced motion makes
the state change immediate. The library view selector uses 20px grid/list
icons (`--view-toggle-icon-size`), 44px buttons, orange selected fills,
accessible Mongolian names and small custom hover/focus hints.

Editorial page/section titles carry a small six-spoke orange ink mark.
It turns and settles once on entry over `--title-ink-mark-duration` .7s,
using the existing easing. `--title-ink-mark-size` is clamp(16px, .4em,
32px), with `--title-ink-mark-stroke` 3 and existing `--s3` spacing.
The mark is decorative, silent and hidden from assistive technology;
reduced motion shows it statically. Font samples retain their own shapes
and neutral color, and the footer retains its established layout.
--font-display "Onest" 600/800 · --font-body "Onest" 400/500 · сорьцын фонтууд: Inter 900, Roboto 900, Noto Sans 900, IBM Plex Sans 700, PT Sans 700, PT Serif 700, Noto Serif 900, Literata 900, JetBrains Mono 800, PT Mono 400
Type desktop: аварга үг өргөнд тааруулна (эхлэл 300px, дээд тал 460px) · h2 64px · ангиллын мөр 44px · сорьц 72px · лицензийн мөр 40px · «Ө Ү» хос 280px · хаалтын нэр 300px эхлэл, өргөнд тааруулна · lead 20px · body 17px · label 14–16px/500
Type phone (≤760px): аварга үг эхлэл 110px, өргөнд тааруулна · h2 40px · ангиллын мөр 28px · сорьц 44px · лицензийн мөр 24px · хос 150px · хаалтын нэр 96px эхлэл
Space: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96; хуудасны зах 24px (утсанд 14px); хэсгийн дээд зай 96px, доод 64px
Radius: самбар 24px · товч, оролт, тооны дугуй 999px
Shadow: flat — сүүдэргүй, зөвхөн 1px хар зураас

## Components
button-primary: хар дэвсгэр #0A0A0A, бичвэр #BEBEBE, 44px өндөр (хаалтад 56px), бүтэн дугуй / hover #2A2A2A / focus 2px #D93A12 хүрээ, 2px зайтай
button-secondary: тунгалаг, 1px хар хүрээ, бүтэн дугуй / hover дэвсгэр #A9A9A9 / сонгогдсон: хар дэвсгэр, саарал бичвэр
input: дэвсгэр #C8C8C8, 1px хар хүрээ, бүтэн дугуй, 48px өндөр, 18px/500
nav: брэндийн нэр зүүн талд 22px/800, баруун талд гурван үндсэн дугуй товч; идэвхтэй хэсэг нь хар дүүргэлттэй; утсанд нэг мөрөөр хөндлөн гүйнэ
item (фонтын мөр): сорьц үг өөрийн фонтоор том, доор нь нэр 20px/600 · Ө/Ү дэмжлэгийн тэмдэглэгээ · 0₮ · «Харьцуулалтад нэмэх»; мөр хооронд 1px хар зураас, өөрийн дэвсгэргүй
category row: #C8C8C8 самбар, 24px булан, том үсгээр 44px/400, баруун талд тооны дугуй (нээгдсэн үед хар)
toggle: 1px хүрээтэй дугуй сав, дотор нь хоёр сонголт, идэвхтэй нь #A9A9A9
chip (бэлэн үг, фонтын нэр): button-secondary-тай адил
price: tabular тоо, ₮ тэмдэг тооны ард, лицензийн мөрөнд 800 зузаан

## Sections
1. Аварга үг — цэсний товчнууд, зочны бичсэн үг бүтэн өргөнөөр сонгосон фонтоор, оролт + «Үгээр турших», бэлэн үгс, фонтын сэлгүүр (товч, ← →), фонтын бодит тоо ба Ө/Ү дэмжлэгийн ангилал ба одоогийн фонтын нэр · 0₮ — зураггүй, үсэг өөрөө зураг
2. Фонтын сан — хоёр ангиллын мөр (Кирилл · Ө/Ү-гүй / Кирилл · Ө/Ү-тэй) тооны дугуйтай; нээхэд фонт бүр зочны үгийг өөрөөрөө харуулна; «Тор / Жагсаалт» сэлгүүр — үсгийн сорьц
3. Кирилл ба Ө, Ү — хар талбар, аварга «Ө Ү» хос сонгосон фонтоор, хоёр өгүүлбэр — зураг: хар тугалган үсгийн хайрцаг (1-case.png)
4. Лиценз — дөрвөн том өгүүлбэр, мөр бүрийн төгсгөлд үнэ, хооронд нь 1px зураас — үсгийн мөч
5. Фонт илгээх — өргөн зураг дээрээ, доор нь урилга ба «Фонт илгээх» товч нэг самбарт — зураг: сорилын хуудсыг харандаагаар засаж буй гар (1-proof.png)
6. Хаалт — «Дармал» бүтэн өргөнөөр, «Үгээр турших», дараа нь хаяг, утас, цагийн энгийн мөрүүд

## Do / Don't
Do: үгийг үргэлж өргөнд нь тааруул; өнгийг зөвхөн ✓ тэмдэгт; хүрээ 1px хар; самбарын булан 24px; үнэ бүрт ₮.
Don't: өнгөт талбар, градиент, сүүдэр, хээ чимэглэл; Inter, Roboto-г интерфэйсийн фонт болгох; хүснэгт, үнийн карт; хоёр фонтыг баганаар зэрэгцүүлсэн нүүр; зохиомол тоо, үнэлгээ, лого.



## Апп дахь хэрэгжилт
- Token-ууд: `src/styles/tokens.css` (өнгө, фонт, төрлийн шат, зай, радиус, хяналтын өндөр). Нийтлэг загвар: `src/styles/app.css`; маягт ба админ: `src/styles/forms.css` (`f-`, `adm-` ангиуд).
- Нэмэгдсэн token: `--ink-soft #2A2A2A` (хар товчны hover), `--photo-dark`, `--photo-mid` (зураг ачаалахаас өмнөх дэвсгэр), `--t-meta 15px`, `--t-ui 16px`, `--t-input 18px`, `--t-brand 22px`, `--t-abc 56/32px` (цагаан толгой), `--card-pad 22/14px`, `--line-w 1px`, `--control-h 44px`, `--control-h-lg 48px`, `--control-h-xl 56px`.
- Аварга үг: `FitWord` бүрэлдэхүүн — үгийг өргөнд тааруулж, фонт солигдоход үсэг үсгээр шилжинэ. Харьцуулах хуудсанд бүх мөр ИЖИЛ хэмжээтэй (хамгийн урт мөрөнд тааруулна).
- Цэсний одоогийн хэсэг `--ink` дэвсгэр, `--bg` бичвэртэй. Бусад холбоос хүрээтэй; hover нь `--press`. «Үгээр турших» холбоос зөвхөн `/try` дээр идэвхтэй.
- Хуудсууд: нүүр (танилцуулга, ажлын зам, сангийн жишээ), `/try` (бүтэн туршигч), `/fonts` (каталог/шүүлт), `/compare`, `/font/<slug>`, `/submit`, `/login`, `/admin`.

- Үндсэн ба нэмэлт цэсний холбоосууд тус бүр өөрийн хуудас нээнэ: «Фонтын сан» `/fonts`, «Үгээр турших» `/try`, «Харьцуулах» `/compare`, «Лиценз» `/license`, «Фонт илгээх» `/submit`. Брэндийн нэр нүүр рүү буцаана.
- Шинэ хуудсууд одоогийн үсэг, өнгө, зайны token-уудыг хэрэглэнэ. Сан ба турших хуудас тусдаа бүрэлдэхүүнтэй; үг, фонт, хайлт, харагдах байдал, харьцуулах сонголт, нээлттэй ангилал (`cats`) URL-д хадгалагдана. Цэсээр шилжихэд үг ба сонголтууд дамжина.


## Цэгэн бичигтэй футер
- Хуудасны нийтлэг хөл хэсэг `HalftoneWordmarkFooter`: хотын мөр, холбоо барих мэдээлэл, нарийн зураас, «Дээш буцах ↑» товч, доод ирмэгээрээ тайрагдсан аварга «Дармал» цэгэн бичиг. Том бичигт Монгол нэрийг хэрэглэнэ; жижиг мөрөнд хотыг л бичнэ.
- Дэвсгэр `--bg`, цэг ба бичвэр `--ink`, түлхэгдсэн цэгийн дулаан өнгө `--accent`. Энэ хэсэгт хэвлэлийн нарийн ширхэг болон цэгийн хөдөлгөөнт өнгийг хэрэглэнэ.
- Нэмэгдсэн token: `--footer-height: 560px` (хамгийн бага өндөр), `--footer-word-space: 420px` (доод бичигт нөөцлөх зайны дээд хэмжээ), `--t-footer: 12px`, `--footer-tracking: .12em`, `--footer-rule-opacity: 24%`. Зай, фонт, хүрээ нь одоогийн token-ууд.
- Canvas цэг бүрийг үсгийн бүрхэлтийн хэмжээгээр зурна; заагч ойртоход сарниж буцаж тогтоно, дарахад долгион тархана. Харагдахгүй үед болон амарсан үед хөдөлгөөн зогсоно. Хөдөлгөөн багасгах тохиргоотой үед хөдөлгөөнгүй бичиг ба шууд дээш шилжилт хэрэглэнэ.
- Жижиг дэлгэцэд студийн мөр бүтэн өргөн, холбоосууд хоёр баганатай; футер агуулгадаа тохирч өндөрсөх бөгөөд том бичиг холбоосуудыг халхлахгүй. Хуучин аварга нэртэй хөл хэсгийг орлоно.


## Кирилл фонтын хоёр ангилал
- Санд зөвхөн хоёр сонголт байна: «Кирилл · Ө/Ү-гүй» (`cyrillic`, Ө/ө/Ү/ү-г бүрэн дэмждэггүй) болон «Кирилл · Ө/Ү-тэй» (`mongolian`, дөрвөн үсгийг дэмждэг). Кирилл гэдэг нь үсгийн бичгийн систем: Inter, Roboto зэрэг олон хэлний ерөнхий фонтууд ч багтана. Гротеск/сериф/моно нь сангийн ангилал биш.
- Хоёр ангилал фонтгүй үедээ ч харагдана. Нээлттэй ангилал `cats=cyrillic,mongolian` хэлбэрээр URL-д хадгалагдана. Ө/Ү дэмждэггүй фонтыг хасахгүй; сорьц дахь дутуу үсгийг хөтөч өөр фонтоор орлуулж болохыг тайлбарлана. Бүх фонтыг Ө/Ү шалгалтад тэнцсэн гэж зарлахгүй.
- `fonts.font_group` болон `submissions.font_group` нь шинэ ангиллыг хадгална. Хуучин `category` утгууд хадгалагдана; хуучин илгээлтийн үл мэдэгдэх ангилал админд «Ангилаагүй» гэж харагдана. Шинэ сангийн мөр `font_group`-оо заасан үед нийтэд харагдана. Эзэмшигч фонтын санг өөрөө нөхөн бүрдүүлнэ; энэ өөрчлөлт мөр устгахгүй.
- Нэмэлт өнгө, хэмжээний token шаардаагүй; ангиллын тайлбар, дэмжлэгийн мөр одоогийн body/muted/spacing token-уудтай.


## Монгол дизайнерын сорьцын хэрэгслүүд
- Ө/Ү-ийн үндсэн хоёр ангиллыг хадгална. ₮ (U+20AE), №, « » болон Монгол бичгийн дэмжлэг нь хоорондоо хамааралгүй нэмэлт шүүлт. Хэд хэдийг сонгоход бүгдийг нь хангах, эх файлын шалгалттай фонтууд гарна; шалгаагүй фонт дэмждэг гэж тооцогдохгүй.
- Хяналтууд: хэвтээ/босоо, localized Cyrillic `locl`, tabular figures `tnum`, small caps `smcp`; кирилл хэлний Монгол/Орос/Болгар/Серб хувилбар. Боломжийг тухайн кирилл хэлний OpenType хүснэгтээс авна. Шалгаагүй болон байхгүй боломжийг ялгаж, байхгүй feature-ийг дуурайлгахгүй (`font-synthesis: none`).
- Сорьц нь бүтэн бичвэрийн нэг run: OpenType солилт болон Монгол бичгийн залгалтыг үсэг тус бүрийн span-аар таслахгүй. Монгол бичгийн босоо сорьц `writing-mode: vertical-lr`, `lang=mn-Mong` хэрэглэнэ. Бичиг дэмждэггүй нь батлагдсан үед fallback-аар хуурамч сорьц харуулахгүй.
- Глифийн ойрын сорил: ₮, №, « », Ө/ө, Ү/ү, цифр ба Монгол бичгийн үндсэн үсгүүд; Unicode дугаар, эх файлын дэмжлэг, шалгасан зузаан/огноо, томруулах хоёр түвшин, тоо/кириллийн контекст. Байхгүй глифийг □-өөр тэмдэглэж, хөтчийн орлуулсан дүрсийг native глиф гэж тооцохгүй. Үзлэг нь зураглалын чанарыг автоматаар үнэлэхгүй.
- URL төлөв: `needs=tugrik,numero,quotes,traditional`, `vertical=on`, `locl=off`, `tnum=on`, `smcp=on`, `lang=bg|ru|sr`, `glyph=₮`, `zoom=large`. Үг, сонголт болон эдгээр тохиргоо цэс, фонтыг нээх, харьцуулах холбоосоор дамжина.
- `fonts.capabilities` нь жинхэнэ cmap/OpenType-оос шалгасан metadata; `scripts/inspect-fonts.ts` болон админы «Дэмжлэг дахин шалгах» үйлдэл Google Fonts-ийн эх файлыг шалгана. Монгол бичигт U+1820–U+1842 үндсэн үсэг, init/medi/fina боломж, залгалтын бодит солилтыг шалгана. Бүх U+1800–U+18AF тэмдэгт, хувилбар болон зураглалын чанарыг бүрэн баталгаажуулсан гэсэн үг биш. Бусад эхтэй фонт шалгаагүй хэвээр байна. Автоматаар фонт нэмж, санг дахин бүрдүүлэхгүй.
- Каталогийн Google Fonts мөрүүдийн сорьцын зузааны stylesheet-ийг `useFonts` одоо автоматаар ачаална. `Noto Sans Mongolian` нь зөвхөн Монгол бичгийн глиф сонгох товчны лавлах фонт; сонгосон фонтын сорьцыг орлохгүй.
- Нэмэгдсэн token: `--font-mongolian-reference`, `--t-glyph` 192/144, `--t-glyph-large` 256/216, `--t-glyph-context` 32/24, `--t-vertical` 48, `--glyph-height` 320/280, `--vertical-height` 360, `--vertical-hero-height` 500/420, `--glyph-baseline` 25%, `--inspection-line` (ink 18%). Бусад зай/өнгө/булан одоогийн token-ууд; харагдах хэв нь саарал хэвлэлийн сорьц хэвээр.


## Заагчид ойртох хувьсах гарчиг
- Гол цэсний хуудасны том гарчгууд («Фонтын сан», «Үгээр турших», «Харьцуулах», «Лиценз», «Фонт илгээх») болон нүүрийн сан/лиценз/илгээх хэсгийн гарчигт Onest-ийн бодит `wght` тэнхлэгийг хэрэглэнэ. Заагч ойртох тусам зөвхөн ойрын үсэг нимгэнээс зузаан болно; холдоход жигд буцна.
- Google Fonts-ийн Onest эхийг `wght@100..900` хүрээгээр ачаална. Шинэ token: `--title-weight-rest` 100, `--title-weight-near` 900, `--title-weight-static` 600, `--title-proximity-radius` 240px, `--title-proximity-response` .2. Өнгө, хэмжээ болон зайг өөрчлөхгүй.
- The 240px proximity radius starts title boldening farther from the pointer and spreads the smooth weight falloff across more neighboring letters.
- Хамгийн зузаан төлөвийн үл харагдах хэмжээг үсэг бүрт нөөцөлнө: хөдөлгөөнөөр гарчиг ба хажуугийн товчнууд шилжихгүй. Гарчиг нэг бүтэн нэрээр уншигдаж, харагдах үсгийн хуулбарууд accessibility tree-д давтагдахгүй.
- Touch/coarse заагч болон хөдөлгөөн багасгах тохиргоонд 600 статик зузаантай. Хөдөлгөөн амарсан, таб далд, гарчиг дэлгэцээс гарсан үед animation loop зогсоно. Заагчид тайлбарлах шинэ UI эсвэл товч шаардахгүй.
- Фонтын сорьц, Ө/Ү шалгалт, OpenType/глифийн үзлэг, Монгол бичгийн залгалт ба цэгэн футер энэ эффектэд хамрагдахгүй. `ProximityTitle` нь semantic h1/h2; дахин ашиглах `VariableFontCursorProximity` нь хэрэглэгчийн жишээний props-ийг дэмжинэ. Монгол бичгийн joining текстийг салгахгүй.


## Шүүлт ба цэсний ялгаа
- Нийтийн цэс бүтэн дугуй холбоос хэвээр. Дэмжлэгийн шүүлт бол саарал гадаргуутай, нимгэн хүрээтэй нэг fieldset: дөрвөн дугуй тэмдэгтэй checkbox сонголт, Unicode/дэмжлэгийн жижиг тайлбар, сонгосны тэмдэг, текстэн «Цэвэрлэх» үйлдэл. Дугуй цэсний chip-ээр дүрслэхгүй. Reset нь зөвхөн сонгосон шүүлттэй үед харагдана.
- Сорьцын тохиргоо нь шошготой, зураасаар тусгаарласан мөрүүд. Чиглэл болон хэл дугуйрсан сонголт, OpenType нь switch дүрслэлтэй toggle, сорилын бичвэр дугуйрсан товч. Тохиргоо, навигацын үүргийг харагдах байдлаар ялгана.
- Desktop-д дөрвөн checkbox нэг мөр, утсанд 2×2. OpenType-ийн гурван switch нэг track definition-тэй, утсанд босоо; keyboard focus болон native checkbox semantics хадгалагдана. URL төлөв болон шүүлтийн логик хэвээр.
- Шинэ token: `--filter-checkbox-size` 20px, `--setting-label-width` 112px, `--feature-switch-width` 34px, `--feature-switch-height` 20px, `--feature-switch-inset` 3px. Өнгө, зай, самбарын радиус болон хяналтын өндөр одоогийн token-уудтай.


## Нүүр: нээж олох ба чиглэл сонгох
- `/` нь `HomePage.tsx` тусдаа танилцуулга/нээлтийн хуудас. Гол өгүүлбэр «Монгол үгэнд таарах фонт.»; эхний дэлгэцэд Дармалын зорилго, ₮/Ө/Ү дэмжлэгийн ач холбогдлыг харуулна. Сан болон турших хэрэгсэл дээд цэсэнд нэг удаа байна. Нүүрт редакторын input, шүүлт, OpenType switch, глифийн inspector байхгүй.
- «Ажлаасаа эхэл»: дэлгэц/санхүү → ₮ + №, хэвлэл/редакц → « », Монгол бичиг/брэнд → traditional + vertical гэсэн бодит шүүлт ба сорьцын бичвэртэй холбоосууд. Эдгээр нь хэрэглэх ажлын зам, фонтын шинэ ангилал биш.
- «Сангаас нэг харц» нь сангийн өөрийн дарааллаас эх/дунд/сүүлийн давхцаагүй гурван нийтлэгдсэн фонтыг харуулна. Нэр, native ₮ болон Ө/Ү дэмжлэг нь бодит мөрөөс; алдартай/шинэ/кураторын сонголт гэж зохиохгүй. Хоёр кирилл ангиллын шууд холбоос дагалдана. Лиценз ба илгээх холбоос дээд цэсэнд байна. Хоосон/алдаатай санг бодит төлөвөөр харуулна.
- Нүүрийн санхүү/хашилтын бичвэр нь интерфэйсийн Onest жишээ, Өө/Үү/₮ тууз нь гурван глиф нь өөрт нь байдаг Inter 900 лавлах, Монгол бичгийн мөр нь Noto Sans Mongolian лавлах. Сан дахь фонтын дэмжлэг гэж ойлгуулахгүй. Фонтын гурван жишээнд суурь кирилл «Монгол» үгийг өөрийн фонтоор харуулна.
- `/try` нь бүтэн үг туршигч, `/fonts` нь каталог/шүүлт. `LibraryPage` ба `TesterPage` тус тусдаа дэлгэц бөгөөд жижиг сорьцын бүрэлдэхүүнүүдийг хуваалцана. Цэсээр өмнөх URL тохиргоо дамжина; нүүрийн ерөнхий танилцуулга тэр тохиргооноос өөрчлөгдөхгүй.
- Саарал дэвсгэр, хэвлэлийн хар, аварга үг, нарийн зааг, proportional editor-style мөрүүд хэвээр. Шинэ token: `--t-home-hero: clamp(64px,8.5vw,144px)`, `--t-home-signature: clamp(64px,9vw,144px)`, `--t-home-sample: clamp(24px,3vw,44px)`, `--home-project-action-width: 208px` (давтагдсан мөрийн үйлдлийг нэг шугамд барина). Утсанд баганууд нэг мөрийн урсгалд орно. Гол гарчиг ба хэсгийн нэрүүд proximity эффектийг хадгална.

- Нүүрийн hero нь өөрийн `--home-title-weight-rest: 400` суурьтай, proximity үед 900 хүрнэ. `--font-home-signature` нь Inter. Үндсэн хуудсуудын холбоос дээд цэсэнд нэг удаа байрлана. Нүүрт үндсэн цэсний гурван холбоос энгийн хүрээтэй; нүүрт одоо байгаа хэрэгслийг идэвхтэй мэт харагдуулахгүй.

## Distinct page responsibilities

`PRODUCT.md` defines the page map and navigation contract. `/fonts` is a
library with a labeled name search, the existing checkbox support panel,
fixed common specimens and a removable comparison shortlist. Its search
field and shortlist actions have rounded corners, as do the navigation pills.
The library's script selector filters the catalogue as well as its previews:
vertical traditional Mongolian requires verified joining support; Cyrillic
restores the catalogue with the visitor's existing name/capability filters.
`vertical=on` preserves this selection across refresh and navigation. Empty
script results show one clear message rather than unsupported font cards or
empty category panels. The library has no text editor, OpenType controls or
glyph inspector.

`/try` is a single-font workbench: a prominent selected family, previous/next
controls, text editor, specimen settings and glyph inspection. It has no
catalogue filters or duplicate font list. `/font/<slug>` is a reference sheet
with static specimens, weights, alphabet, coverage and source/license actions.
`/compare` uses only explicitly selected families and links to the library
for additions. Page titles and control labels establish each page’s purpose without repeated instructions.

The library search, shortlist, selected-family row and reference spacing use
existing type, spacing, border, surface and control tokens. No new palette,
size tokens or photographic sections are introduced.

Navigation state follows the page structure: each top-menu link uses the
same filled current-section style. Font references belong to the library
section (`aria-current=location`); exact page matches use `aria-current=page`.
Search parameters do not affect the active section. The footer contains contact information, the halftone wordmark and the secondary license/submission links. Home leaves all three primary links
outlined. Navigation color transitions use the existing pill behavior.

## Compact controls

The library script selector uses the supplied Uiverse switch: a 120×34px
dark-grey/orange track, 26px white circular thumb, 4px inset and 85px travel
with a .4s transition. Its text reads “Кирилл” or “Монгол бичиг”; the longer
checked label is centred at 40% to stay clear of the thumb. These values live
in `--script-switch-*`, `--font-script-switch` (Verdana) and
`--t-script-switch` (10px) tokens, preserving the supplied geometry and motion
while active/focus colors follow the brand accent. A 44px
interactive area, native keyboard input and visible focus ring keep it
accessible. The checked state remains `vertical=on`; script filtering and
other URL choices are preserved. Attribution remains in the component and
its scoped stylesheet. Reduced motion uses an immediate state change.

Catalogue entries use a compact specimen/name/actions row on wide screens
and stack on narrow screens or in grid view. Font names use
`--t-library-name` 32px (28px on phones). Support stickers sit directly with
the name: white paper fills, pill borders and slight alternating rotations
(`--library-sticker-tilt` -3deg, `--library-sticker-counter-tilt` 2deg).
Unsupported and unchecked stickers use dashed neutral fills, × or ? and full
accessible support labels; they never imply verified support. Sticker fill
is `--library-sticker-fill`, using the existing white palette token.
`--library-actions-width` 208px keeps desktop action columns aligned.
Grid columns fit a `--library-grid-width` 360px minimum so the larger names
and stickers wrap naturally rather than squeezing into narrow cards.
Catalogue vertical runs use `--library-vertical-height` 192px (160px on
phones); unsupported script messages reserve only their own content height.
Spacing uses existing tokens and controls retain their 44px touch targets.

The library groups name search, the support-filter disclosure and specimen
direction into one wrapping toolbar. The script switch labels identify its
purpose without a separate “Бичиг” caption. Support filtering uses a 20px
funnel (`--filter-icon-size`) in a fixed 44px circular button, with a custom
hover/focus hint, accessible name and expanded state. Applied filters show
an orange button and a small count; the panel still has labeled choices.
Public utility actions may use clear icons instead of redundant visible
words; preserve accessible names, hints, keyboard access and touch targets.
Admin actions retain text labels. Filters open with `filters=on`; the
checkbox panel retains its Unicode details and verification note. When the
panel is closed, applied filters stay visible as removable rounded actions.
The comparison shortlist uses the smaller existing spacing tokens.

Tester and comparison controls keep direction visible. OpenType, language,
special sample actions and their explanations open with `settings=on`.
Closing the panel preserves all choices and displays a short summary of
nondefault settings. Expansion survives refresh and navigation through URL
state. All controls retain the existing minimum 44px touch target.

The new `--library-search-width: 260px` token is the search field's flex basis;
it can grow or wrap without creating a fixed page column. Remaining layout,
padding, type and borders use existing tokens. No smaller text is introduced.

## Rounded shapes throughout

Every button, input, checkbox marker and bounded surface uses rounded
corners. Controls use `--pill`; panels, images, textareas and filled sections
use `--radius: 24px`. Filter option cards inset by `--s2` use
`--radius-inset: calc(var(--radius) - var(--s2))` for concentric corners.
The fieldset clips its interior to the outer rounded boundary.

Filters remain distinct through native checkbox semantics, circular checked
markers, labels and grouped panels. Direction and language choices use
rounded selected fills and borders. Compact toolbars, disclosure behavior,
44px touch targets and current-page navigation states are preserved.

## Interaction sounds

Title sound uses a short, quiet type-like tick only when the pointer directly
hits a title letter and moves onto another letter. The wider 240px boldening
range is visual only: nearby blank space, title gaps and other elements stay
silent, and an idle pointer emits no repeated ticks. The halftone footer adds
sparse low plucks near moving dots and a deeper falling spring tone on
ripple clicks or taps. Sounds are
synthesized with Web Audio; there are no downloaded samples or ambient loops.

One rounded speaker icon sits in the footer's rule row, opposite back-to-top, with an accessible mute/unmute
label and pressed state. It remembers the visitor's device preference and stops active
voices immediately when muted. Sound starts only after a trusted click, tap
or key gesture; initial page rendering and pointer movement cannot unlock it.
Hidden tabs suspend audio; static reduced-motion title/footer effects do not
emit animation cues. Enabling sound explicitly plays one short confirmation.

Cue envelopes last 55–320ms with a low master level. Per-effect and shared
rate limits prevent bursts; ripple clicks take priority over pointer sounds.
Finished voices disconnect, and the root provider closes audio on cleanup.
The identity row and sound controls use existing rounded shape, spacing,
control-height and typography tokens, including on phones.

## Concise content and single actions

The public header contains three primary links: library, tester and comparison.
License and font submission links live once in a compact wrapping
footer row, using existing spacing, `--t-small` type and 44px link targets.
Both navigation areas retain URL context and mark their current page.
The logo returns home; the administration link remains admin-only.
The single sound control stays in the footer rule row, with no visible on/off
sentence. Contact information, back-to-top, halftone wordmark and established
footer height/reserve tokens remain.

Home has no brand/category eyebrow, repeated generic library/test buttons,
or repeated license/contribution promotions. Project searches and category
links retain distinct filtered destinations. Font preview names link directly
to their references without a second generic “view” action.

Within a font row, the name opens details once. Testing and shortlist actions
remain specific to that font. The header comparison link owns entry into the
shortlist comparison; pages do not repeat it. Comparison selection uses a
stable 44px circular icon button in the library,
tester and reference sheet, with 20px artwork (`--compare-icon-size`). Two
panels and a plus become a check on orange when selected. The same button
adds or removes in place, retains keyboard focus and exposes a font-specific
accessible name, pressed state and custom hover/focus hint. The library's
removable shortlist follows the catalogue so its first appearance does not
shift the font rows. The header retains the comparison entry and count.
Essential input labels, support information, unavailable states and
glyph/fallback explanations remain.

## Soft cursor blob and clearer footer audio

Over animated editorial title text only, the I-beam is replaced by a 112px
white circle with full-opacity difference blending. It tracks the pointer
position directly, with a small entry/press scale response. It remains a
circle rather than stretching or trailing. Other text, links, buttons,
footer areas and inputs use their native cursors; no small follower is shown.
The cursor hides on title exit, keyboard Tab navigation, blur and hidden tabs.
Touch/coarse pointers, reduced-motion and forced-colors modes keep native
cursors throughout. The overlay never intercepts clicks or text selection.

Cursor tokens: `--cursor-size` 112px, `--cursor-fill` white,
`--cursor-opacity` 1, `--cursor-layer` 50, `--cursor-response` .2 and
`--cursor-press-scale` .9. Native cursor suppression is scoped to animated
title text while the replacement is active, and is removed on cleanup.

Footer cues now use triangle waves in a more audible 240–420Hz starting
range, with 110ms hover plucks and 320ms falling ripple tones. Title ticks
remain unchanged. Direct footer taps also unlock audio within that gesture,
while the existing speaker preference, rate limits and background suspension
continue to apply.

The speaker icon reflects actual audio readiness rather than only the saved
preference: it offers enable while audio is locked or suspended. Pressing it
first unlocks audio and plays a distinct 180ms rising confirmation tone;
pressing again while audio is running mutes it. The global gesture-unlock
listener skips this button so it cannot unlock and immediately mute on the
same click. The saved preference still controls automatic reactivation on
other trusted gestures. Confirmation waits briefly for slower device startup.

## Administration

`/admin` is an authenticated workspace with submission and catalogue sections.
Its grey surfaces, orange focus, pill controls, rounded form panels and type
follow the public design. Record rows share aligned name, status and action
tracks using `--admin-status-width: 112px` and `--admin-action-width: 88px`.
Actions use short text labels. The editor sits beside the list on wide
screens and precedes it on smaller screens. Search, section, status,
visibility and selected record remain in the URL; unsaved form values stay
in the editor. An admin-only header link provides entry.

Review notes stay private. A submission creates one linked draft; publishing
updates its review status. Drafts do not appear on public pages. Published
font references display optional designer credits, introduction, license
terms and license link. Uploaded font files provide real previews and are
inspected for weights and support; an external Google Fonts source can use
its listed family and weights. Other source links require an uploaded
preview before publication. Publishing and unpublishing use the editor's
single save action. Revision checks prevent stale edits from overwriting
another editor's changes.

Contact information lives only in the footer: city and street address in the
left column, phone links and opening hours in the right. There is no separate
contact page or navigation link. Old `/contact` bookmarks redirect to the
home footer (`#holboo`) with public URL context preserved. Address styling
uses existing footer type, muted ink and `--s3` spacing; the established
footer height and wordmark reserve tokens remain.

## Browser identity

The favicon repeats the existing six-spoke orange ink mark on the neutral
grey brand background, with rounded corners. `public/favicon.svg` uses the
same paths and stroke as editorial headings, `--accent`, `--bg` and the
existing 8px spacing for its corner radius. ICO and 180px Apple touch-icon
variants are raster exports of that SVG; no new palette or logo is added.
The default/home browser title is “Дармал (Darmal) — Монгол фонтын сан”.
Section tabs retain their page names; font references display the actual
family name and sign-in has its own title. Icons are declared once in the
root metadata and shared across routes.

## Shared-link previews

Shared links use one 1200×630 PNG card: neutral grey, large black Дармал
lettering, the orange ink mark, a short library label and real Ө/Ү, ₮, №,
« » glyphs. `public/share-card.svg` is the self-contained outlined source;
`public/share-card.png` is the social-compatible export. Lettering uses
Onest, with verified Noto Sans glyphs for the symbol row. Colors match
`--bg`, `--ink` and `--accent`; the card contains no preview-specific domain,
invented counts or third-party logos.

Public pages provide Open Graph and large-image Twitter cards with absolute
image URLs, image dimensions and alt text. Section descriptions reflect their
purpose; published font pages use the real family, public description,
designer credit and license. Canonical/share URLs retain supported library,
editor and comparison parameters so shared selections still work. Private,
missing and unpublished locations are not promoted or indexed.

## Real-world tester specimens

The tester retains its fitted short-word view and adds headline, paragraph,
poster and number layouts. One compact five-icon selector uses existing
44px view controls, orange selection and custom hints. Specimens use neutral
ink on the existing surface with a rounded border. The poster is a type
composition, without invented events, dates or commercial claims.

New type tokens: `--t-sample-headline` clamp(44px, 6.5vw, 112px),
`--t-sample-poster` clamp(48px, 12vw, 216px), `--t-sample-numbers`
clamp(24px, 4.5vw, 64px), `--t-sample-body` 20px. Paragraph measure is
`--sample-body-measure` 66ch with `--sample-body-leading` 1.75. Sheet minimum
height is `--sample-sheet-height` 360px; poster minimum is
`--sample-poster-height` 480px. Spacing, borders and radii reuse existing tokens.

Layout (`sample`) and separate `headline`, `body`, `poster`, `numbers` and
traditional-script `mongol` text live in public URL state. Switching layouts
preserves the original short word and other drafts. Paragraphs use the real
available face closest to 400; uploaded single-weight fonts retain their
actual weight. Selected Google families load that reading face explicitly.
Text stays in native whole runs with OpenType settings. Traditional layouts
use vertical writing with internal scrolling, independent script copy and
the existing verified-unsupported state. Footer spacing remains unchanged.

## Metaball loading animation

Loading states use the owner-supplied Metaball Loader by Louis Studios
(https://studios.lou15.com/?ref=21st-code), with credit retained in the source.
Eight ink beads travel the tilted elliptical track, merging and separating
over the original seamless 12-second loop. Color uses the existing orange
`--accent`; the background remains the site's grey. No loading percentages,
sound or artificial minimum waiting time are added.

`--loader-size` is 160px for the initial page fallback;
`--loader-size-inline` is 96px for catalogue, tester, reference, comparison,
sign-in and admin loading regions. `--loader-fallback-duration` is 4s for
the simple SVG rotation when WebGL is unavailable. Layout spacing reuses
existing tokens. Labels remain available to screen readers without adding
visible loading captions.

The initial shell includes a static SVG pose before JavaScript. Reduced
motion and forced colors retain that static pose. Live preference changes
are respected; off-screen and hidden-tab animation pauses. WebGL setup or
context loss falls back to SVG, and canvas/shader resources are released
when the loader unmounts. The component retains size, color, speed and
accessible-label props for later customization.
