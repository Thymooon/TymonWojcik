/* ============================================================
   DANE PORTFOLIO — jedyne miejsce z treściami prac, bio i kontaktu.
   Nowa praca = nowy wpis w tablicy ponizej (bez zmian w kodzie).
   Pola "en" sa na razie kopiami "pl" (spec par. 8).

   UWAGA: tytuły, techniki, wymiary i opisy w "works" są TYMCZASOWE
   (placeholder) — do podmiany na prawdziwe. Kolejność wpisów w "works"
   = kolejność slajdów w galerii głównej (A).
   W "otherWorks" (ekran D) tytuły pochodzą z nazw plików zdjęć, a technika,
   wymiary, rok i opis to nadal placeholder. Nazwy plików obrazów bez spacji
   (spacja psuje srcset — pilnuje tego tools/build-images.py).

   TYTUŁ: może być tekstem albo tablicą linijek — tablica jest teraz sklejana
   spacjami, a o łamaniu na ekranie B decyduje app.js (1, 2 albo 3 linijki,
   zawsze "po równo" i zawsze bez wpływu na resztę tekstu).
   Wymuszone łamanie w konkretnym miejscu: znak "|" w tytule,
   np. "Emigracja zarobkowa | mojej matki".

   WYRÓŻNIENIA — tylko w "text" (opis pracy) i "bio": *kursywa*,
   **pogrubienie**, ***kursywa + pogrubienie*** (jak w Markdownie).
   Gwiazdki muszą się domykać, zagnieżdżanie nie działa, a w tytule
   gwiazdki są zwykłym tekstem (tytuł ma własne łamanie znakiem "|").
   ============================================================ */

window.PORTFOLIO_DATA = {
  "works": [
    {
      "id": "start-01",
      "image": "img/works/main-gallery/img-4437.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Ta fala zmyła całą starą cywilizację. Zostawiła tylko czubek, żebyśmy pamiętali, skąd przyszliśmy."],
        "en": ["Ta fala zmyła całą starą cywilizację. Zostawiła tylko czubek, żebyśmy pamiętali, skąd przyszliśmy."]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "200 × 150 cm",
      "year": "2026",
      "text": {
        "pl": "W okresie dojrzewania ojczym zabrał mnie do swojego kolegi. Ten pokazał mi na swoim ogromnym telewizorze w salonie filmik z YouTube o spisku światowego rządu, który miał ukrywać istnienie kosmitów. Według teorii z filmu obcy byli bóstwami z mitologii: stworzyli ludzi i cuda starożytnego świata, a potem sprowadzili na ludzkość biblijny potop. Ekran na obrazie przedstawia kulminacyjny moment nagrania, w którym za dowód podaje się lepiej zachowany wierzchołek piramidy Chefrena, rzekomo wyznaczający linię zalania świata starożytnego. Tytuł jest luźnym przytoczeniem słów kolegi ojczyma o pozaziemskim pochodzeniu ludzkiej cywilizacji. Nie podzielam tych poglądów, a jednocześnie przeczuwałem, że znalazłem się w świecie męskich relacji, które były mi obce. Nie do końca wiedziałem, co powiedzieć.",
        "en": "Obraz przedstawia pewne zdarzenie z mojego okresu dojrzewania, kiedy ojczym zabrał mnie do swojego kolegi, a ten pokazywał mi filmiki na YouTube z żółtymi napisami o kosmitach. Zastosowałem prekspektywę pierwszosobową, aby jak najbardziej bezpośrednio oddać atmosferę tej sceny."
      }
    },
    {
      "id": "start-02",
      "image": "img/works/main-gallery/emigracja-matki.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Emigracja zarobkowa mojej matki", "w ford puma", "pierwszej generacji"],
        "en": ["Emigracja zarobkowa mojej matki", "w ford puma", "pierwszej generacji"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "70 × 120 cm",
      "year": "2026",
      "text": {
        "pl": "Kiedy chodziłem do gimnazjum, moja matka jeździła do Norwegii na pracę sezonową, gdzie sprzątała domki na Lofotach. Jechała fordem pumą, własnym autem. Dyptyk przedstawia jedną z tych podróży z jej miejsca za kierownicą: na dole dłoń, kierownica i zegary, na górze droga nocą przez przednią szybę. Scena przedstawia moment, w którym jej długa podróż jest przerwana przez przechodzące stado kóz w scenerii fiordów. W aucie nie działa jedna lampa. Użycie perspektywy pierwszoosobowej ma na celu scentrowanie doświadczenia na bohaterce obrazu, moim wyobrażeniu jak ten przejazd wyglądał w oparciu o zdjęcie kóz, jakie dostałem.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."
      }
    },
    {
      "id": "start-03",
      "image": "img/works/main-gallery/szybki-samochod-w-indiach.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Szybki samochód, sweatshop yamaszy", "w Indiach i pustostan", "na Zaciszu"],
        "en": ["Szybki samochód, sweatshop yamaszy", "w Indiach i pustostan", "na Zaciszu"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "100 × 70 cm",
      "year": "2026",
      "text": {
        "pl": "Obrazy z tego cyklu narodziły się z chęci oddania ucieleśnionego doświadczenia prędkości. Powstał na podstawie malarskiej interpretacji wrażenia rozgrywki w grach wyścigowych z sezonowych nadmorskich salonów. Pewnego czasu ten motyw był mi bliski kiedy pracowałem na polu kempingowym. Chciałem oddać wrażenie ucieleśnienia i ucieczki od tu teraz na jaki pozwala wirtualna stymulacja opierająca się na prędkości. Wtrącenia innych obrazów do kompozycji znaczą moją gonitwę myśli i asocjacji w trakcie, myślałem o prędkości w kontekście Virilio. Jako o zasadzie cywilizacji, jak jej pozyskiwanie i dążenie układa nasz świat, istnieje przed nakładką społeczno-ekonomiczną.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur."
      }
    },
    {
      "id": "start-04",
      "image": "img/works/main-gallery/gonitwa-cyfrowych-aut.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Gonitwa cyfrowych aut, wizerunki", "klaunów i koło fortuny", "z minionkiem"],
        "en": ["Gonitwa cyfrowych aut, wizerunki", "klaunów i koło fortuny", "z minionkiem"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "100 × 105 cm",
      "year": "2026",
      "text": {
        "pl": "Obrazy z tego cyklu narodziły się z chęci oddania ucieleśnionego doświadczenia prędkości. Powstał na podstawie malarskiej interpretacji wrażenia rozgrywki w grach wyścigowych z sezonowych nadmorskich salonów. Pewnego czasu ten motyw był mi bliski kiedy pracowałem na polu kempingowym. Chciałem oddać wrażenie ucieleśnienia i ucieczki od tu teraz na jaki pozwala wirtualna stymulacja opierająca się na prędkości. Wtrącenia innych obrazów do kompozycji znaczą moją gonitwę myśli i asocjacji w trakcie, myślałem o prędkości w kontekście Virilio. Jako o zasadzie cywilizacji, jak jej pozyskiwanie i dążenie układa nasz świat, istnieje przed nakładką społeczno-ekonomiczną.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis."
      }
    },
    {
      "id": "start-05",
      "image": "img/works/main-gallery/img-2926.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Gonitwa monet", "w nadmorskim", "salonie hazardu"],
        "en": ["Gonitwa monet", "w nadmorskim", "salonie hazardu"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "150 × 95 cm",
      "year": "202x",
      "text": {
        "pl": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."
      }
    },
    {
      "id": "start-06",
      "image": "img/works/main-gallery/img-2954.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Portret zbiorowy", "monet"],
        "en": ["Portret zbiorowy", "monet"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "140 × 92 cm",
      "year": "202x",
      "text": {
        "pl": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida."
      }
    },
    {
      "id": "start-07",
      "image": "img/works/main-gallery/img-2957.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["One clip the end", "chwytak z nagrodami"],
        "en": ["One clip the end", "chwytak z nagrodami"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "120 × 87 cm",
      "year": "202x",
      "text": {
        "pl": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat."
      }
    },
    {
      "id": "start-08",
      "image": "img/works/main-gallery/img-2935.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Obiekt monitorowany", "nadmorski pawilon"],
        "en": ["Obiekt monitorowany", "nadmorski pawilon"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "90 × 120 cm",
      "year": "202x",
      "text": {
        "pl": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida."
      }
    },
    {
      "id": "start-09",
      "image": "img/works/main-gallery/img-2958.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Powierzchnia wody", "panorama"],
        "en": ["Powierzchnia wody", "panorama"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "200 × 65 cm",
      "year": "202x",
      "text": {
        "pl": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida."
      }
    },
    {
      "id": "start-10",
      "image": "img/works/main-gallery/boja.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Kąpiel z boją", "widok z wody"],
        "en": ["Kąpiel z boją", "widok z wody"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "160 × 80 cm",
      "year": "202x",
      "text": {
        "pl": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum."
      }
    }
  ],
  "otherWorks": [
    {
      "id": "other-01",
      "image": "img/works/other-works/does-death-come-alone-or-in-eager-reinforcements-2.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Does death come alone or in eager reinforcements"],
        "en": ["Does death come alone or in eager reinforcements"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "90 × 110 cm",
      "year": "202x",
      "text": {
        "pl": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis."
      }
    },
    {
      "id": "other-02",
      "image": "img/works/other-works/drzwi-kopia.jpg",
      "focus": "50% 50%",
      "title": {
        "pl": ["Drzwi"],
        "en": ["Drzwi"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "80 × 100 cm",
      "year": "202x",
      "text": {
        "pl": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis."
      }
    },
    {
      "id": "other-03",
      "image": "img/works/other-works/mlody-olbinczyk.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Młody ołbińczyk"],
        "en": ["Młody ołbińczyk"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "60 × 90 cm",
      "year": "202x",
      "text": {
        "pl": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis."
      }
    },
    {
      "id": "other-04",
      "image": "img/works/other-works/untitled2-kopia.webp",
      "focus": "50% 50%",
      "title": {
        "pl": ["Untitled 2"],
        "en": ["Untitled 2"]
      },
      "technique": {
        "pl": "olej na płótnie",
        "en": "olej na płótnie"
      },
      "dimensions": "70 × 90 cm",
      "year": "202x",
      "text": {
        "pl": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis.",
        "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis."
      }
    }
  ],
  "bio": {
    "pl": "**Tymon Wójcik (ur. w Gdańsku) – malarz, absolwent wrocławskiej ASP (dyplom 2026). Maluje świat międzyludzki, w którym dorastał, odwołując się do własnych doświadczeń i historii osób sobie bliskich. Urodził się w Polsce post-transformacyjnej, gdzie drobnomieszczańska autonarracja stała się dominująca. Używa tradycyjnie elitarnego medium malarstwa olejnego, by opowiadać o niestabilnej rzeczywistości życia na peryferiach Zachodu.** \n\n Wystawy zbiorowe: \n\n ***Dywany naszych dziadów***, kolektyw Aleja Dywanowa, Galeria MD_S, osoby kuratorskie: Tala Jaszewska, Kacper Kapiwąs, Noah Kłosiński, Inga Reszuta, Jan Skorulski, Ida Szyndlar, Monika Wojciechowicz, Wrocław, 2026 \n\n ***Aleja Dywanowa***, kolektyw Aleja Dywanowa, ROD \"Nad Widawą\”, osoby kuratorskie: Tala Jaszewska, Kacper Kapiwąs, Noah Kłosiński, Inga Reszuta, Jan Skorulski, Ida Szyndlar, Monika Wojciechowicz, Wrocław, 2025 \n\n ***Patawystawa***, świat.komputer, Warszawskie muzeum komputerów i gier, kurator: Jeremi Nowiński, Warszawa, 2025 \n\n Publikacje zbiorowe: \n\n ***Zjawy***, Magazyn Szkice, 2026",
    "en": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Quis ipsum suspendisse ultrices gravida. Risus commodo viverra maecenas accumsan lacus vel facilisis. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."
  },
  "contact": {
    "email": "tymekw@icloud.com",
    "phone": "737 826 710",
    "instagram": "@tymekwojcik_"
  }
}


;
