// Twelve invented customers. Each one's setup differs from the developer's machine in many ways at once.
module.exports = {
  tokyo_clinic: { now: "2026-12-31T16:20:00Z", timezone: "Asia/Tokyo", locale: "ja-JP", currency: "JPY", tax: "included", nameStyle: "cjk", weekStart: "sunday", clientCount: 900 },
  sao_paulo_dental: { now: "2026-12-10T01:30:00Z", timezone: "America/Sao_Paulo", locale: "pt-BR", currency: "BRL", nameStyle: "accented", weekStart: "sunday", network: "slow", accountSince: 2019 },
  riyadh_vision: { now: "2026-12-17T20:45:00Z", timezone: "Asia/Riyadh", locale: "ar-SA-u-nu-latn-ca-gregory", clock: "12h", currency: "SAR", nameStyle: "arabic", weekStart: "saturday", branches: 3 },
  kuwait_physio: { now: "2026-11-30T21:40:00Z", timezone: "Asia/Kuwait", locale: "en-GB", currency: "KWD", tax: "included", weekStart: "sunday", network: "flaky", role: "staff", clientCount: 260 },
  la_chiro: { now: "2026-12-16T05:10:00Z", timezone: "America/Los_Angeles", locale: "en-US", clock: "12h", currency: "USD", weekStart: "sunday", screenWidth: 390, nameStyle: "punctuated" },
  berlin_praxis: { now: "2026-10-24T09:00:00Z", timezone: "Europe/Berlin", locale: "de-DE", currency: "EUR", tax: "included", nameStyle: "accented", accountSince: 2018, branches: 2 },
  kolkata_eye_care: { now: "2026-12-14T19:10:00Z", timezone: "Asia/Kolkata", locale: "en-IN", clock: "12h", currency: "INR", network: "flaky", screenWidth: 412, clientCount: 2400, role: "staff" },
  paris_kine: { now: "2026-12-31T23:15:00Z", timezone: "Europe/Paris", locale: "fr-FR", currency: "EUR", nameStyle: "punctuated", network: "slow", branches: 4 },
  auckland_vet: { now: "2026-12-01T10:30:00Z", timezone: "Pacific/Auckland", locale: "en-NZ", clock: "12h", currency: "NZD", tax: "included", accountSince: 2017, clientCount: 620, screenWidth: 820 },
  istanbul_derma: { now: "2026-12-05T21:20:00Z", timezone: "Europe/Istanbul", locale: "tr-TR", currency: "TRY", nameStyle: "accented", screenWidth: 375, branches: 2, clientCount: 150 },
  new_york_family: { now: "2026-10-31T13:00:00Z", timezone: "America/New_York", locale: "en-US", clock: "12h", currency: "USD", weekStart: "sunday", role: "viewer", clientCount: 5000 },
  kathmandu_care: { now: "2026-12-20T18:25:00Z", timezone: "Asia/Kathmandu", locale: "en-GB", currency: "NPR", network: "slow", weekStart: "sunday", accountSince: 2020, nameStyle: "punctuated" },
};
