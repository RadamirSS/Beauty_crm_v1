// Explicit seven-language copy; no fallback to another locale for new UI.
const rows={
  "load": [
    "Occupazione agenda",
    "Calendar occupancy",
    "Загрузка календаря",
    "Завантаженість календаря",
    "Occupation de l’agenda",
    "Kalenderauslastung",
    "Ocupación de agenda"
  ],
  "free": [
    "Tempo libero in agenda",
    "Unreserved calendar time",
    "Свободное время в календаре",
    "Вільний час у календарі",
    "Temps libre dans l’agenda",
    "Freie Kalenderzeit",
    "Tiempo libre en agenda"
  ],
  "freeHint": [
    "Stima su turni, pause, blocchi e appuntamenti; non sono orari prenotabili garantiti.",
    "Estimate from shifts, breaks, blocks and appointments; not guaranteed bookable slots.",
    "Расчёт по сменам, перерывам, блокировкам и записям; не гарантия доступных слотов.",
    "Розрахунок за змінами, перервами, блокуваннями й записами; не гарантія доступних слотів.",
    "Estimation selon horaires, pauses, blocages et rendez-vous ; créneaux non garantis.",
    "Schätzung aus Schichten, Pausen, Sperren und Terminen; keine garantierten Buchungszeiten.",
    "Estimación según turnos, descansos, bloqueos y citas; no garantiza horas reservables."
  ],
  "attention": [
    "Da gestire",
    "Needs attention",
    "Требует внимания",
    "Потребує уваги",
    "À traiter",
    "Handlungsbedarf",
    "Por atender"
  ],
  "arrival": [
    "Arrivi da verificare",
    "Arrivals to confirm",
    "Проверить прибытие",
    "Перевірити прибуття",
    "Arrivées à confirmer",
    "Ankünfte bestätigen",
    "Llegadas por confirmar"
  ],
  "checkout": [
    "Visite da chiudere",
    "Visits to close",
    "Завершить визиты",
    "Завершити візити",
    "Visites à clôturer",
    "Besuche abschließen",
    "Visitas por cerrar"
  ],
  "unpaid": [
    "Pagamenti in sospeso",
    "Outstanding payments",
    "Неоплаченные визиты",
    "Неоплачені візити",
    "Paiements en attente",
    "Offene Zahlungen",
    "Pagos pendientes"
  ],
  "working": [
    "In turno oggi",
    "On shift today",
    "На смене сегодня",
    "На зміні сьогодні",
    "En service aujourd’hui",
    "Heute im Dienst",
    "De turno hoy"
  ],
  "sortName": [
    "Nome (A–Z)",
    "Name (A–Z)",
    "По имени (А–Я)",
    "За іменем (А–Я)",
    "Nom (A–Z)",
    "Name (A–Z)",
    "Nombre (A–Z)"
  ],
  "sortRecent": [
    "Ultimo appuntamento",
    "Latest appointment",
    "Последняя запись",
    "Останній запис",
    "Dernier rendez-vous",
    "Letzter Termin",
    "Última cita"
  ],
  "noShow": [
    "Visite non effettuate",
    "Missed visits",
    "Несостоявшиеся визиты",
    "Нездійснені візити",
    "Rendez-vous manqués",
    "Versäumte Termine",
    "Citas no realizadas"
  ],
  "booked": [
    "Tempo occupato",
    "Reserved time",
    "Занятое время",
    "Зайнятий час",
    "Temps réservé",
    "Belegte Zeit",
    "Tiempo reservado"
  ]
};
export const stage2Text=(key,lang)=>rows[key]?.[['it','en','ru','uk','fr','de','es'].indexOf(lang)]??rows[key]?.[1]??key;
