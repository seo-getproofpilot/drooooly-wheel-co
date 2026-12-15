/* Where each film's frames live, and how many there are.

   The frames are AVIF. That is not a flourish: the full 300-frame set is
   15.3 MB as AVIF, and the same frames as JPEG at half the count came to
   10.8 MB — a phone would have downloaded more than a laptop, which is the
   exact fault the build notes warn about. As AVIF the phone set is 6.5 MB
   against the laptop's 15.3 MB, which is the right way round.

   Laptops get the full set, tablets every second frame of it, phones their
   own smaller set, and an upright phone a tall centre crop — a 16:9 frame
   on a 9:16 screen only ever shows its middle, so sending the sides is
   waste. */
const pad = (i) => String(i).padStart(4, "0");

export const FILM = {
  hero: {
    first: "/film/hero/first.jpg",
    full:      { count: 300, src: (i) => `/film/hero/full/${pad(i)}.avif` },
    tablet:    { count: 150, src: (i) => `/film/hero/full/${pad(i * 2)}.avif` },
    phone:     { count: 150, src: (i) => `/film/hero/phone/${pad(i)}.avif` },
    phoneTall: { count: 150, src: (i) => `/film/hero/tall/${pad(i)}.avif` },
  },
};
