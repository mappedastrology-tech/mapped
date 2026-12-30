// Chrome still says America/Buenos_Aires for America/Argentina/Buenos_Aires, so
// both spellings are here. Zones on or just by the equator are left out.
const SOUTHERN_ZONE = new RegExp("^(" + [
  "Australia/", "Antarctica/", "America/Argentina/",
  "America/(Buenos_Aires|Catamarca|Cordoba|Jujuy|Mendoza|Rosario|Sao_Paulo|Bahia|Campo_Grande|Cuiaba|Recife|Maceio|Araguaina|Porto_Velho|Rio_Branco|Porto_Acre|Santiago|Punta_Arenas|Coyhaique|Montevideo|Asuncion|Lima|La_Paz)$",
  "Atlantic/(Stanley|South_Georgia|St_Helena)$",
  "Africa/(Johannesburg|Maseru|Mbabane|Maputo|Harare|Windhoek|Lusaka|Gaborone|Blantyre|Lubumbashi|Luanda)$",
  "Indian/(Mauritius|Reunion|Antananarivo|Mayotte|Comoro)$",
  "Pacific/(Auckland|Chatham|Fiji|Tongatapu|Noumea|Efate|Norfolk|Rarotonga|Niue|Tahiti|Apia|Pago_Pago|Pitcairn|Easter)$",
].join("|") + ")");

/** True where the seasons are flipped, judged from the device's time zone. */
export function isSouthern(timeZone?: string): boolean {
  let tz = timeZone;
  if (!tz) { try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { tz = ""; } }
  return SOUTHERN_ZONE.test(tz || "");
}
